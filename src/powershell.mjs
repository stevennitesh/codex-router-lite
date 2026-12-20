import { spawnSync } from "node:child_process";
import { lstatSync, realpathSync } from "node:fs";
import { homedir, userInfo } from "node:os";
import path from "node:path";

function regularExecutable(file) {
  return lstatSync(file, { throwIfNoEntry: false })?.isFile() &&
    realpathSync.native(file).toLowerCase() === file.toLowerCase();
}

// Derive the native Program Files path from the loaded OS, independent of
// PATH, the working directory, WOW64 and caller-supplied ProgramFiles values.
function resolvePowerShell() {
  if (process.platform !== "win32") return "pwsh.exe";
  const kernel = process.report.getReport().sharedObjects.find(file => /\\kernel32\.dll$/i.test(file));
  if (!kernel) throw new Error("Cannot locate the Windows system directory for PowerShell 7.");
  const system = path.join(path.parse(kernel).root, "Program Files", "PowerShell", "7", "pwsh.exe");
  if (regularExecutable(system)) return system;

  // Only a non-elevated token may launch a user-writable installation.
  // Integrity SIDs are locale-independent. Fail closed on an unknown token.
  const groups = spawnSync(path.join(path.dirname(kernel), "whoami.exe"), ["/groups", "/fo", "csv", "/nh"], {
    windowsHide: true, encoding: "utf8", timeout: 5000,
  });
  if (groups.status === 0 && /"S-1-16-(?:4096|8192|8448)"/.test(groups.stdout)) {
    // Sandboxed Windows clients can project the interactive user's profile
    // while running as a separate, restricted local account.
    for (const home of new Set([userInfo().homedir, homedir()])) {
      if (!/^[a-z]:\\/i.test(home) || path.normalize(home) !== home) continue;
      const user = path.join(home, ".dotnet", "tools", "pwsh.exe");
      if (regularExecutable(user)) return user;
    }
    throw new Error("Install a self-contained PowerShell 7 at " + system + " or %USERPROFILE%\\.dotnet\\tools\\pwsh.exe");
  }
  throw new Error("A system-wide PowerShell 7 installation is required at " + system);
}

// Importing a module must never start a child before startup validation.
let executable;
export function pwsh() {
  return executable ??= resolvePowerShell();
}
