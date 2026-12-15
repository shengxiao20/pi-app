import { execFileSync, spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  getPackageDir,
  type ExtensionAPI,
} from "@earendil-works/pi-coding-agent";
import {
  browserLaunchCommand,
  hostPiSdkUrl,
  nodeServerArgs,
  serverEntryPath,
} from "../desktop/server/app-runtime.ts";

const HOST = "127.0.0.1";
const PORT = 1420;
const BASE_URL = `http://${HOST}:${PORT}`;
const SERVICE_NAME = "pi-app";
const EXTENSION_PATH = fileURLToPath(import.meta.url);
const SERVER_PATH = serverEntryPath(
  EXTENSION_PATH,
  fileURLToPath(new URL("../desktop/server/index.ts", import.meta.url)),
  fileURLToPath(new URL("../desktop/server-build/index.js", import.meta.url)),
  process.platform,
);

export default function registerAppCommand(pi: ExtensionAPI): void {
  pi.registerCommand("app", {
    description: "Open the Pi App local web client",
    handler: async (_args, ctx) => {
      await ctx.waitForIdle();
      if (!(await isServerReady())) startServer(ctx.cwd);
      await waitForServer();
      await selectWorkspace(ctx.cwd);
      openBrowser(BASE_URL);
      ctx.ui.notify(`Pi App opened at ${BASE_URL}`, "info");
    },
  });

  pi.registerCommand("app-stop", {
    description: "Stop the Pi App local server (interrupts active runs)",
    handler: async (_args, ctx) => {
      try {
        if (!(await isServerReady())) {
          ctx.ui.notify("Pi App is not running or did not respond.", "info");
          return;
        }
        const pid = findOwnedServerProcess();
        process.kill(pid, "SIGTERM");
        for (let attempt = 0; attempt < 50; attempt += 1) {
          if (!(await isServerReady())) {
            ctx.ui.notify("Pi App server stopped.", "info");
            return;
          }
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
        throw new Error("The server did not stop within five seconds.");
      } catch (error) {
        ctx.ui.notify(
          `Could not stop Pi App: ${error instanceof Error ? error.message : String(error)}`,
          "error",
        );
      }
    },
  });
}

function findOwnedServerProcess(): number {
  let pid: number;
  let command: string;
  if (process.platform === "win32") {
    const script = `$connections = @(Get-NetTCPConnection -LocalAddress '127.0.0.1' -LocalPort ${PORT} -State Listen -ErrorAction Stop); if ($connections.Count -ne 1) { throw 'Expected one listening process' }; $p = Get-CimInstance Win32_Process -Filter (\"ProcessId = \" + $connections[0].OwningProcess); @{ pid = $p.ProcessId; command = $p.CommandLine } | ConvertTo-Json -Compress`;
    const result = JSON.parse(
      execFileSync(
        "powershell.exe",
        ["-NoProfile", "-NonInteractive", "-Command", script],
        {
          encoding: "utf8",
          timeout: 5000,
        },
      ),
    ) as { pid?: unknown; command?: unknown };
    pid = Number(result.pid);
    command = typeof result.command === "string" ? result.command : "";
  } else {
    const output = execFileSync(
      "lsof",
      ["-nP", "-t", `-iTCP@${HOST}:${PORT}`, "-sTCP:LISTEN"],
      { encoding: "utf8", timeout: 5000 },
    ).trim();
    const pids = output.split(/\s+/);
    if (pids.length !== 1 || !/^\d+$/.test(pids[0])) {
      throw new Error("Expected exactly one listening process.");
    }
    pid = Number(pids[0]);
    command = execFileSync("ps", ["-p", String(pid), "-o", "command="], {
      encoding: "utf8",
      timeout: 5000,
    }).trim();
  }
  const normalized = command.replaceAll('"', "");
  if (
    !Number.isSafeInteger(pid) ||
    pid <= 1 ||
    !normalized.startsWith(`${process.execPath} `) ||
    !normalized.endsWith(` ${SERVER_PATH}`)
  ) {
    throw new Error(
      "The listener does not match this Pi App server; refusing to stop it.",
    );
  }
  return pid;
}

async function isServerReady(timeoutMs = 2000): Promise<boolean> {
  try {
    const response = await fetch(`${BASE_URL}/api/health`, {
      signal: AbortSignal.timeout(Math.max(1, Math.floor(timeoutMs))),
    });
    if (!response.ok) return false;
    const body = (await response.json()) as { service?: string };
    return body.service === SERVICE_NAME;
  } catch {
    return false;
  }
}

function startServer(cwd: string): void {
  const child = spawn(process.execPath, nodeServerArgs(SERVER_PATH), {
    detached: true,
    env: {
      ...process.env,
      NODE_ENV: "production",
      PI_APP_PI_SDK_URL: hostPiSdkUrl(getPackageDir()),
      PI_APP_WORKSPACE: cwd,
      PORT: String(PORT),
    },
    stdio: "ignore",
  });
  child.unref();
}

async function waitForServer(): Promise<void> {
  const deadline = performance.now() + 10_000;
  while (true) {
    const remaining = deadline - performance.now();
    if (remaining <= 0) break;
    if (
      (await isServerReady(Math.min(2000, remaining))) &&
      performance.now() < deadline
    )
      return;
    const delay = Math.min(500, deadline - performance.now());
    if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
  }
  throw new Error("Pi App server did not start within ten seconds.");
}

async function selectWorkspace(path: string): Promise<void> {
  const response = await fetch(`${BASE_URL}/api/workspace`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path }),
  });
  if (response.ok) return;
  const body = (await response.json()) as { message?: string };
  throw new Error(body.message ?? `Pi App returned HTTP ${response.status}.`);
}

function openBrowser(url: string): void {
  const command = browserLaunchCommand(process.platform, url);
  const child = spawn(command.file, command.args, {
    detached: true,
    stdio: "ignore",
    windowsHide: process.platform === "win32",
  });
  child.unref();
}
