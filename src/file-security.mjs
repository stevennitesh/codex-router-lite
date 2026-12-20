import { pwsh } from "./powershell.mjs";
import { execFileSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
  closeSync,
  existsSync,
  fstatSync,
  lstatSync,
  mkdirSync,
  openSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

const WINDOWS_PRIVATE_ASYNC_TIMEOUT_MS = 30_000;
const WINDOWS_PRIVATE_ASYNC_OUTPUT_LIMIT = 64 * 1024;

// Windows private-file hardening is one bounded PowerShell operation per
// atomic write. Keeping the async path one-shot is deliberate: Windows
// PowerShell does not provide a stable line-oriented stdin protocol when it is
// launched from a redirected Node child, and a hung helper otherwise strands
// every request behind a thirty-second ACL timeout. The synchronous path below
// already uses this exact script; the async wrapper only changes how we wait.
//
// Keeping it a single process is the point: `main` memoized the current SID
// and then ran `icacls` per file, and icacls is what this module exists to
// replace. `icacls /inheritance:r` left every explicit foreign ACE in place,
// `/grant:r:` could throw "system error 1332" over a non-canonical DACL, and
// its NTAccount translation throws IdentityNotMappedException for an orphaned
// SID or an unreachable DC. So the per-write cost is one cold-start of
// pwsh.exe where main paid one icacls.exe — noticeably slower per write,
// but it is the price of a hardening path that cannot silently skip repairing
// the exact drift it is meant to repair.
//
// Internal callers that harden several paths at once go through
// protectPrivateFilesWin32 so that cost is paid once for the batch.
function powershellPrivateScript() {
  return [
    // A hardening failure must surface as a non-zero exit that Node can turn
    // into a thrown error. Without this PowerShell only rolls an unhandled
    // method-invocation exception into a statement that its caller may exit 0
    // on, which would let a credential write report success while the DACL
    // was never applied.
    "$ErrorActionPreference = 'Stop'",
    "try {",
    "  $paths = @(ConvertFrom-Json -InputObject $env:CODEX_ROUTER_PRIVATE_FILES)",
    // Build each ACL from a fresh, empty FileSecurity rather than asking
    // GetAccessControl about the file's existing (possibly non-canonical)
    // DACL. SetAccessRuleProtection on a bare object never canonicalizes a
    // broken inherited/permission mix, so a file whose DACL is already
    // corrupt, which the installer must be able to repair, cannot make this
    // throw. The pre-existing DACL is replaced
    // outright instead of being edited toward compliance.
    // Only the DACL is persisted, not owner or group: persisting those
    // sections demands WRITE_OWNER, which Windows grants to nobody but the
    // owner raised it to even for the current identity. `icacls /inheritance:r`
    // needed only WRITE_DAC, so in exactly the non-canonical-DACL scenario
    // this repair exists for, a SetOwner/SetGroup would throw
    // UnauthorizedAccessException where the DACL fix would have succeeded.
    "  $sid = [Security.Principal.WindowsIdentity]::GetCurrent().User",
    "  $fullControl = [System.Security.AccessControl.FileSystemRights]::FullControl",
    "  $none = [System.Security.AccessControl.InheritanceFlags]::None",
    "  $propagationNone = [System.Security.AccessControl.PropagationFlags]::None",
    "  $allow = [System.Security.AccessControl.AccessControlType]::Allow",
    "  foreach ($p in $paths) {",
    "    $acl = [System.Security.AccessControl.FileSecurity]::new()",
    "    [void]$acl.SetAccessRuleProtection($true, $false)",
    "    $rule = [System.Security.AccessControl.FileSystemAccessRule]::new($sid, $fullControl, $none, $propagationNone, $allow)",
    "    [void]$acl.AddAccessRule($rule)",
    "    [IO.FileSystemAclExtensions]::SetAccessControl([IO.FileInfo]::new($p), $acl)",
    "  }",
    "} catch {",
    "  [Console]::Error.WriteLine($_.Exception.Message)",
    "  exit 1",
    "}",
  ].join("\n");
}

function windowsPowerShellRuntimeEnvironment(extra = {}) {
  // ACL helpers need the Windows runtime and their task-specific values only.
  // Do not copy provider keys or other caller secrets into PowerShell.
  const allowed = new Set(
    [
      "SystemRoot",
      "WINDIR",
      "ComSpec",
      "PATH",
      "PATHEXT",
      "TEMP",
      "TMP",
      "PSModulePath",
      "SystemDrive",
      "ProgramData",
      "ProgramFiles",
      "ProgramFiles(x86)",
      "ProgramW6432",
      "USERPROFILE",
      // PowerShell module discovery caches belong to the selected profile.
      "APPDATA",
      "LOCALAPPDATA",
    ]
      .map((name) => name.toLowerCase()),
  );
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([name, value]) => allowed.has(name.toLowerCase()) && typeof value === "string",
    ),
  );
  return { ...env, ...extra };
}

function windowsPowerShellEnvironment(paths) {
  return windowsPowerShellRuntimeEnvironment({
    CODEX_ROUTER_PRIVATE_FILES: JSON.stringify(paths),
  });
}

function powershellPrivateArgs() {
  // PowerShell's `-Command` argument is parsed again by the Windows process
  // launcher.  That is observable with a spawned child (and especially when
  // the command contains a block and newlines), so send the UTF-16LE script
  // through the encoding PowerShell documents for application callers.
  const encoded = Buffer.from(powershellPrivateScript(), "utf16le").toString("base64");
  return ["-NoLogo", "-NoProfile", "-NonInteractive", "-EncodedCommand", encoded];
}

function powershellPrivateCommandArgs() {
  // `execFileSync` already hands Node's argument vector directly to
  // CreateProcess.  Keep the synchronous setup/control path on the proven
  // `-Command` form; PowerShell's encoded-command decoder is much slower on
  // the hosted Windows image and turns every private write into a timeout-
  // shaped delay.  The async request path still uses powershellPrivateArgs()
  // because its one-shot child is launched through spawn and must not depend
  // on nested command-line quoting.
  return ["-NoLogo", "-NoProfile", "-NonInteractive", "-Command", powershellPrivateScript()];
}

function terminateWindowsChild(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  // `ChildProcess.kill()` is not consistently tree-aware on Windows.  A
  // PowerShell process can leave a native child behind while it is inside an
  // ACL call, keeping the router process alive after our bounded operation has
  // already failed.  Kill the process tree as a fallback; the PID is supplied
  // by Node rather than user input and taskkill's output is discarded.
  child.kill();
  if (Number.isInteger(child.pid) && child.pid > 0) {
    // Do not wait synchronously for taskkill: Windows can hold it while a
    // descendant is inside the same ACL call, which would turn our bounded
    // timeout into an unbounded event-loop stall.  The original child has
    // already received kill(); taskkill is only best-effort tree cleanup.
    let treeKiller;
    try {
      treeKiller = spawn(
        "taskkill.exe",
        ["/PID", String(child.pid), "/T", "/F"],
        { stdio: "ignore", windowsHide: true },
      );
    } catch {
      return;
    }
    treeKiller.on("error", () => {});
    treeKiller.unref?.();
    const timer = setTimeout(() => treeKiller.kill(), 5_000);
    timer.unref?.();
    treeKiller.on("close", () => clearTimeout(timer));
  }
}

// Protect one or more paths in a single PowerShell process. Each file ends up
// with exactly one current-identity FullControl Allow rule and no inheritance —
// the same strictness privateFileIsProtected verifies. Owner/group are left
// untouched: persisting them costs WRITE_OWNER, which can fail where the DACL
// fix would succeed, so they are not part of the hardening assertion.
function protectPrivateFilesWin32(paths) {
  const list = [...paths];
  try {
    execFileSync(
      pwsh(),
      powershellPrivateCommandArgs(),
      {
        env: windowsPowerShellEnvironment(list),
        stdio: ["ignore", "ignore", "pipe"],
        timeout: 15_000,
        // A console child of the Windows app gets its own window unless this
        // is set. The helper must stay invisible during routine state writes.
        // The script is non-interactive and its stdio is
        // already redirected, so nothing is hidden from the operator.
        windowsHide: true,
      },
    );
  } catch (error) {
    // The hardening script writes its diagnosis to stderr before exiting 1. A
    // non-zero exit is swallowed by execFileSync's throw, so fold the message
    // in here instead of discarding it: a `doctor` report needs it.
    const detail = String(error?.stderr?.trim?.() || error?.message || "").trim();
    throw new Error(detail ? `Failed to protect private file ACL: ${detail}` : `Failed to protect private file ACL.`);
  }
  return list;
}

// The request-path writer is asynchronous, but it must use the same bounded
// one-shot operation as setup/control writes. A persistent PowerShell child
// cannot reliably consume redirected stdin on Windows; it can stay alive
// without applying an ACL and strand every caller until the timeout. Keep the
// credentials out of the helper environment and cap diagnostic output.
function protectPrivateFilesWin32Async(paths) {
  const list = [...paths];
  return new Promise((resolve, reject) => {
    let settled = false;
    let timer;
    let stderr = "";
    const child = spawn(
      pwsh(),
      powershellPrivateArgs(),
      {
        env: windowsPowerShellEnvironment(list),
        stdio: ["ignore", "ignore", "pipe"],
        windowsHide: true,
      },
    );
    const settle = (error) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      if (error) reject(error);
      else resolve(list);
    };
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk) => {
      stderr = `${stderr}${chunk}`.slice(-WINDOWS_PRIVATE_ASYNC_OUTPUT_LIMIT);
      if (stderr.length >= WINDOWS_PRIVATE_ASYNC_OUTPUT_LIMIT) {
        terminateWindowsChild(child);
        settle(new Error("Windows private-file protection output exceeded its bound."));
      }
    });
    child.on("error", (cause) => {
      settle(new Error("Windows private-file protection could not start.", { cause }));
    });
    child.on("close", (code, signal) => {
      if (code === 0) {
        settle();
        return;
      }
      const detail = stderr.trim();
      settle(new Error(
        detail
          ? `Failed to protect private file ACL: ${detail}`
          : `Failed to protect private file ACL (${signal || code || "unknown"}).`,
      ));
    });
    timer = setTimeout(() => {
      terminateWindowsChild(child);
      settle(new Error("Timed out protecting a private file ACL."));
    }, WINDOWS_PRIVATE_ASYNC_TIMEOUT_MS);
  });
}

export function protectPrivateFile(target) {
  protectPrivateFilesWin32([target]);
  return target;
}

// Cleanup is authorized by the original descriptor's identity, not by a path
// that may now lead to another file or through a replaced parent directory.
function cleanupOwnedPrivateFile(target, identity, error) {
  try {
    const metadata = lstatSync(target, { bigint: true });
    if (!identity || !metadata.isFile() || metadata.isSymbolicLink()
      || metadata.dev !== identity.dev || metadata.ino !== identity.ino) {
      throw Object.assign(new Error("The private temporary changed before cleanup; preserving it."), { code: "ESTALE" });
    }
    unlinkSync(target);
  } catch (cleanupError) {
    try {
      if (cleanupError?.code === "ENOENT") return;
      const code = typeof cleanupError?.code === "string" && /^[A-Z][A-Z0-9_]{0,63}$/u.test(cleanupError.code)
        ? cleanupError.code : "ERR_PRIVATE_FILE_CLEANUP";
      // Keep the operation's original failure. Filesystem messages can contain
      // private paths or arbitrary injected text; retain a bounded diagnosis.
      error.cleanupError = { code, message: code === "ESTALE"
        ? "The private temporary changed before cleanup; preserving it."
        : "The private temporary could not be safely removed." };
    } catch {}
  }
}

// The inherited ACL can be permissive until the helper finishes. Keep the file
// empty during that interval, then write through its original descriptor.
// Exclusive creation also prevents failure cleanup from deleting an older file.
function createPrivateContents(target, contents, protect) {
  let descriptor = openSync(target, "wx", 0o600);
  let identity;
  try {
    // Windows file IDs can exceed Number's exact integer range.
    identity = fstatSync(descriptor, { bigint: true });
    protect(target);
    writeFileSync(descriptor, contents, { encoding: "utf8" });
    closeSync(descriptor);
    descriptor = undefined;
  } catch (error) {
    if (descriptor !== undefined) {
      try { closeSync(descriptor); } catch {}
    }
    cleanupOwnedPrivateFile(target, identity, error);
    throw error;
  }
  return identity;
}

export function createPrivateFile(target, contents, { protect = protectPrivateFile } = {}) {
  createPrivateContents(target, contents, protect);
  return target;
}

// All private JSON state uses the same temp-file, owner-only, atomic replace.
// Keeping it here prevents one state writer from drifting away from the rest.
export function writePrivateFile(target, contents) {
  const directory = path.dirname(target);
  mkdirSync(directory, { recursive: true });
  const temporary = `${target}.tmp.${process.pid}.${randomBytes(8).toString("hex")}`;
  const identity = createPrivateContents(temporary, contents, protectPrivateFile);
  try {
    // Moving the protected staging file carries its DACL over the old target.
    renameSync(temporary, target);
  } catch (error) {
    cleanupOwnedPrivateFile(temporary, identity, error);
    throw error;
  }
  return target;
}

// The API-key router updates bounded health/session metadata on every attempt.
// This async form retains the exact same temporary-file/DACL/rename boundary
// without blocking the event loop; each operation is independently bounded and
// cannot strand later requests behind a persistent helper.
async function writePrivateFileAsync(target, contents) {
  const directory = path.dirname(target);
  mkdirSync(directory, { recursive: true });
  const temporary = `${target}.tmp.${process.pid}.${randomBytes(8).toString("hex")}`;
  let descriptor = openSync(temporary, "wx", 0o600);
  let identity;
  try {
    identity = fstatSync(descriptor, { bigint: true });
    await protectPrivateFilesWin32Async([temporary]);
    writeFileSync(descriptor, contents, { encoding: "utf8" });
    closeSync(descriptor);
    descriptor = undefined;
    renameSync(temporary, target);
  } catch (error) {
    if (descriptor !== undefined) {
      try { closeSync(descriptor); } catch {}
    }
    cleanupOwnedPrivateFile(temporary, identity, error);
    throw error;
  }
  return target;
}

export function writePrivateJson(target, value, { space = 2 } = {}) {
  writePrivateFile(target, `${JSON.stringify(value, null, space)}\n`);
  return value;
}

export async function writePrivateJsonAsync(target, value, { space = 2 } = {}) {
  await writePrivateFileAsync(target, `${JSON.stringify(value, null, space)}\n`);
  return value;
}

// A scheduled task registered at Limited integrity must be able to traverse
// the program tree. An elevated installer can create that tree with an ACL the
// Limited task cannot read, which Windows reports to Node as MODULE_NOT_FOUND
// even though src/start.mjs exists. Grant BUILTIN\Users read and execute on the
// program tree only. Credentials and mutable state live elsewhere and retain
// their owner-only ACLs.
export function ensureProgramTreeReadable(programRoot) {
  if (process.platform !== "win32") return;
  const script = [
    "$ErrorActionPreference = 'Stop'",
    "try {",
    "  $path = $env:CODEX_ROUTER_PROGRAM_ROOT",
    "  $users = [Security.Principal.SecurityIdentifier]::new('S-1-5-32-545')",
    "  $rights = [System.Security.AccessControl.FileSystemRights]::ReadAndExecute",
    "  $inheritance = [System.Security.AccessControl.InheritanceFlags]::ContainerInherit -bor [System.Security.AccessControl.InheritanceFlags]::ObjectInherit",
    "  $propagation = [System.Security.AccessControl.PropagationFlags]::None",
    "  $allow = [System.Security.AccessControl.AccessControlType]::Allow",
    "  $acl = [IO.FileSystemAclExtensions]::GetAccessControl([IO.DirectoryInfo]::new($path))",
    "  $rule = [System.Security.AccessControl.FileSystemAccessRule]::new($users, $rights, $inheritance, $propagation, $allow)",
    "  [void]$acl.AddAccessRule($rule)",
    "  [IO.FileSystemAclExtensions]::SetAccessControl([IO.DirectoryInfo]::new($path), $acl)",
    "} catch {",
    "  [Console]::Error.WriteLine($_.Exception.Message)",
    "  exit 1",
    "}",
  ].join("\n");
  const encoded = Buffer.from(script, "utf16le").toString("base64");
  try {
    execFileSync(
      pwsh(),
      ["-NoLogo", "-NoProfile", "-NonInteractive", "-EncodedCommand", encoded],
      {
        env: windowsPowerShellRuntimeEnvironment({
          CODEX_ROUTER_PROGRAM_ROOT: programRoot,
        }),
        stdio: ["ignore", "ignore", "pipe"],
        timeout: 15_000,
        windowsHide: true,
      },
    );
  } catch (error) {
    const detail = String(error?.stderr?.trim?.() || error?.message || "").trim();
    console.warn(
      `Warning: Could not grant Users read access to the Router program tree${detail ? `: ${detail}` : "."}`,
    );
  }
}

export function privateFileIsProtected(target) {
  if (!existsSync(target)) return false;
  const script = [
    // Get-Acl lazy-loads Microsoft.PowerShell.Security, which can fail under
    // concurrent Windows processes. The .NET API returns the same FileSecurity
    // object without importing a PowerShell module.
    "$acl = [IO.FileSystemAclExtensions]::GetAccessControl([IO.FileInfo]::new($env:CODEX_ROUTER_PRIVATE_FILE))",
    "$sid = [Security.Principal.WindowsIdentity]::GetCurrent().User.Value",
    "$rules = @($acl.GetAccessRules($true, $true, [Security.Principal.SecurityIdentifier]))",
    "$fullControl = [System.Security.AccessControl.FileSystemRights]::FullControl",
    "$hasFullControl = $false",
    "$hasForeignAllow = $false",
    "$hasInheritedRule = $false",
    "foreach ($rule in $rules) { if ($rule.IsInherited) { $hasInheritedRule = $true }; if ($rule.AccessControlType -eq [System.Security.AccessControl.AccessControlType]::Allow) { if ($rule.IdentityReference.Value -eq $sid) { if (($rule.FileSystemRights -band $fullControl) -eq $fullControl) { $hasFullControl = $true } } else { $hasForeignAllow = $true } } }",
    "[Console]::Out.Write(($acl.AreAccessRulesProtected -and -not $hasInheritedRule -and $hasFullControl -and -not $hasForeignAllow).ToString())",
  ].join("; ");
  try {
    return execFileSync(
      pwsh(),
      ["-NoLogo", "-NoProfile", "-NonInteractive", "-Command", script],
      {
        encoding: "utf8",
        env: windowsPowerShellRuntimeEnvironment({ CODEX_ROUTER_PRIVATE_FILE: target }),
        stdio: ["ignore", "pipe", "ignore"],
        timeout: 15_000,
        // Verification runs from the same GUI-parented paths as the write
        // above, so it must also hide its console window.
        windowsHide: true,
      },
    ).trim().toLowerCase() === "true";
  } catch {
    return false;
  }
}
