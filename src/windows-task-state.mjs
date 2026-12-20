import { pwsh } from "./powershell.mjs";
import { execFile as execFileCallback } from "node:child_process";

export const WINDOWS_TASK_DUPLICATE_IGNORED = 0x800710e0;

export function interpretWindowsTaskState(state) {
  if (!state) return { status: "inconclusive", healthy: undefined, detail: "query unavailable" };
  const running = state.instanceCount > 0 && state.launcherAlive === true;
  const resultHex = `0x${state.lastTaskResult.toString(16).toUpperCase().padStart(8, "0")}`;
  if (running && state.lastTaskResult === WINDOWS_TASK_DUPLICATE_IGNORED) {
    return {
      status: "running",
      healthy: true,
      detail: `running; heartbeat duplicate ignored (${resultHex})`,
    };
  }
  if (running) {
    return { status: "running", healthy: true, detail: `running (${resultHex})` };
  }
  return {
    status: "not-running",
    healthy: false,
    detail: `no live scheduled launcher (${resultHex})`,
  };
}

// Task Scheduler's `State` can remain Running after its only instance has
// gone, and the COM instance enumeration can outlive its process too. The
// launcher process tree is therefore probed directly: the registered task's
// wscript process must still reference its exact generated VBS launcher. A
// manually started `src/start.mjs` is deliberately not enough to prove that
// Task Scheduler is supervising anything. A
// query failure is deliberately inconclusive so a restricted shell cannot
// turn a slow-but-valid startup into a false failure.
export async function windowsScheduledTaskState({
  taskName = "Codex Router",
  execFile = execFileCallback,
  platform = process.platform,
  timeoutMs = 10_000,
  powershellExecutable,
  signal,
  includeEnabled = false,
} = {}) {
  // Task Scheduler queries must not block the event loop that owns the
  // concurrent router-health probe.
  if (platform !== "win32") return Promise.resolve(undefined);

  const script = [
    "try {",
    "  Get-ScheduledTask -TaskName $env:CODEX_ROUTER_TASK -ErrorAction Stop | Out-Null",
    "  $info = Get-ScheduledTaskInfo -TaskName $env:CODEX_ROUTER_TASK -ErrorAction Stop",
    "  $scheduler = New-Object -ComObject Schedule.Service",
    "  $scheduler.Connect()",
    "  $task = $scheduler.GetFolder('\\').GetTask($env:CODEX_ROUTER_TASK)",
    "  $instances = @($task.GetInstances(0) | Where-Object { $null -ne $_ })",
    "  $action = $task.Definition.Actions.Item(1)",
    "  $launcherMatch = [regex]::Match([string]$action.Arguments, '\"([^\"]*start-codex-router-hidden\\.vbs)\"', [Text.RegularExpressions.RegexOptions]::IgnoreCase)",
    "  $launcherPath = if ($launcherMatch.Success) { $launcherMatch.Groups[1].Value } else { $null }",
    "  $launcher = $null",
    "  if ($launcherPath -and [IO.Path]::GetFileName([string]$action.Path) -ieq 'wscript.exe') {",
    "    $launcher = Get-CimInstance Win32_Process -Filter \"Name = 'wscript.exe'\" -ErrorAction Stop |",
    "      Where-Object { $_.ProcessId -ne $PID -and $_.Name -ieq 'wscript.exe' -and $_.CommandLine -and $_.CommandLine.IndexOf($launcherPath, [StringComparison]::OrdinalIgnoreCase) -ge 0 } |",
    "      Select-Object -First 1",
    "  }",
    "  [Console]::Out.Write($instances.Count.ToString() + '|' + $info.LastTaskResult + '|' + $(if ($launcher) { '1' } else { '0' }) + '|' + $(if ($task.Enabled) { '1' } else { '0' }))",
    "} catch { exit 1 }",
  ].join("\n");

  const command = [
    "-NoLogo",
    "-NoProfile",
    "-NonInteractive",
    "-Command",
    script,
  ];
  const options = {
    encoding: "utf8",
    env: { ...process.env, CODEX_ROUTER_TASK: taskName },
    stdio: ["ignore", "pipe", "ignore"],
    timeout: Math.max(1, Math.min(10_000, timeoutMs)),
    ...(signal ? { signal } : {}),
    windowsHide: true,
  };

  let closed = Promise.resolve();
  try {
    const output = String(
      await new Promise((resolve, reject) => {
        const child = execFile(powershellExecutable ?? pwsh(), command, options, (error, stdout) => {
          if (error) reject(error);
          else resolve(stdout);
        });
        if (child?.once) closed = new Promise(resolve => child.once("close", resolve));
      }),
    ).trim();
    const fields = output.split("|");
    if (fields.length < 2) return undefined;
    const instanceCount = Number(fields[0]);
    const lastTaskResult = Number(fields[1]);
    const launcherAlive = fields.length > 2 ? fields[2] === "1" : undefined;
    if (!Number.isSafeInteger(instanceCount) || instanceCount < 0) return undefined;
    if (!Number.isSafeInteger(lastTaskResult) || lastTaskResult < 0) return undefined;
    return { instanceCount, lastTaskResult, launcherAlive,
      ...(includeEnabled ? { enabled: fields.length > 3 && ["0", "1"].includes(fields[3]) ? fields[3] === "1" : undefined } : {}) };
  } catch {
    return undefined;
  } finally {
    // An abort callback can precede actual helper termination. Keep ownership
    // until its close event rather than returning with a query still running.
    await closed;
  }
}
