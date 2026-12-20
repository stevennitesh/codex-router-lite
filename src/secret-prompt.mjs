import { pwsh } from "./powershell.mjs";
import { execFileSync } from "node:child_process";

import { secretEntryFeedback, secretEntryProblem } from "./secret-entry.mjs";

const WINDOWS_HIDDEN_PROMPT_SCRIPT = [
  "$secret = Read-Host $env:CODEX_ROUTER_PROMPT_LABEL -AsSecureString",
  "$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)",
  "try { [Console]::Out.Write([Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }",
].join("; ");

// A -Command argument is re-parsed by Windows before PowerShell sees it, so
// carry the script as base64 UTF-16LE. Keep try/finally in one array element:
// joining between them would produce `}; finally`, which PowerShell rejects.
function windowsHiddenPromptArgs(script = WINDOWS_HIDDEN_PROMPT_SCRIPT) {
  return [
    "-NoLogo",
    "-NoProfile",
    "-EncodedCommand",
    Buffer.from(script, "utf16le").toString("base64"),
  ];
}

function runPrompt(label, args, purpose) {
  // Own the visible label here so child diagnostics can be captured and
  // discarded. They can carry partially captured input on a failed prompt.
  process.stdout.write(`${label}: `);
  try {
    return execFileSync(pwsh(), args, {
      encoding: "utf8",
      env: { ...process.env, CODEX_ROUTER_PROMPT_LABEL: label },
      stdio: ["inherit", "pipe", "pipe"],
    });
  } catch (error) {
    // Do not expose stdout, stderr or the original cause on capture failure.
    const status = Number.isInteger(error?.status) ? ` (exit ${error.status})` : "";
    const message = error?.code === "ENOENT"
      ? "PowerShell 7 is required for interactive input."
      : `PowerShell ${purpose} failed${status}.`;
    const failure = new Error(`${message} Nothing was saved.`);
    failure.code = "secret_prompt_failed";
    throw failure;
  }
}

function hiddenPrompt(label) {
  return runPrompt(label, windowsHiddenPromptArgs(), "hidden key input");
}

function visiblePrompt(label) {
  const script = "[Console]::Out.Write((Read-Host $env:CODEX_ROUTER_PROMPT_LABEL))";
  return runPrompt(label, ["-NoLogo", "-NoProfile", "-Command", script], "confirmation input");
}

const MAX_KEY_ATTEMPTS = 3;

export function promptForSecret(label) {
  // Echo stays disabled while the value is entered. Report only its length,
  // and challenge input that resembles the same key pasted twice.
  for (let attempt = 1; attempt <= MAX_KEY_ATTEMPTS; attempt += 1) {
    const value = hiddenPrompt(label);
    process.stdout.write(`${secretEntryFeedback(value)}\n`);
    const problem = secretEntryProblem(value);
    if (!problem) return value;
    let reason;
    if (problem === "empty") {
      reason = "No key was captured.";
    } else {
      const answer = visiblePrompt(
        "The input looks like the same key pasted twice. Save it anyway? [y/N]",
      ).trim();
      if (/^y(es)?$/i.test(answer)) return value;
      reason = "Discarded the doubled input.";
    }
    if (attempt === MAX_KEY_ATTEMPTS) {
      throw new Error(`${reason} Nothing was saved.`);
    }
    process.stdout.write(`${reason} Paste or type the key again.\n`);
  }
  throw new Error("Nothing was saved.");
}
