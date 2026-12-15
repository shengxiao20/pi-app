// @vitest-environment node

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import type {
  ExtensionAPI,
  ExtensionCommandContext,
} from "@earendil-works/pi-coding-agent";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getPackageDir: vi.fn(),
  spawn: vi.fn(),
  execFileSync: vi.fn(),
}));

vi.mock("@earendil-works/pi-coding-agent", () => ({
  getPackageDir: mocks.getPackageDir,
}));
vi.mock("node:child_process", () => ({
  spawn: mocks.spawn,
  execFileSync: mocks.execFileSync,
}));

import registerAppCommand from "../../extensions/app.ts";

describe("app command host SDK launch", () => {
  let root: string;
  let entryPath: string;
  const fetchMock = vi.fn<typeof fetch>();
  const registerCommand = vi.fn<ExtensionAPI["registerCommand"]>();
  const waitForIdle = vi.fn();
  const notify = vi.fn();
  const ctx = {
    cwd: "/workspace",
    waitForIdle,
    ui: { notify },
  } as unknown as ExtensionCommandContext;

  beforeEach(() => {
    vi.clearAllMocks();
    fetchMock.mockReset();
    root = mkdtempSync(join(tmpdir(), "pi-app-launch-"));
    const packageDir = join(root, "host Pi #1% 中文");
    entryPath = join(packageDir, "sdk", "index.js");
    mkdirSync(join(packageDir, "sdk"), { recursive: true });
    writeFileSync(
      join(packageDir, "package.json"),
      JSON.stringify({ exports: { ".": { import: "./sdk/index.js" } } }),
    );
    writeFileSync(entryPath, "export {};");
    mocks.getPackageDir.mockReturnValue(packageDir);
    mocks.spawn.mockReturnValue({ unref: vi.fn() });
    vi.stubGlobal("fetch", fetchMock);
    registerAppCommand({ registerCommand } as unknown as ExtensionAPI);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    rmSync(root, { recursive: true, force: true });
  });

  it("stops a verified local server and reports completion", async () => {
    const serverPath = fileURLToPath(new URL("./index.ts", import.meta.url));
    const kill = vi.spyOn(process, "kill").mockReturnValue(true);
    fetchMock
      .mockResolvedValueOnce(Response.json({ service: "pi-app" }))
      .mockRejectedValueOnce(new Error("connection refused"));
    mocks.execFileSync
      .mockReturnValueOnce("12345\n")
      .mockReturnValueOnce(
        `${process.execPath} --experimental-strip-types ${serverPath}\n`,
      );

    expect(registerCommand.mock.calls[1][0]).toBe("app-stop");
    await registerCommand.mock.calls[1][1].handler("", ctx);

    expect(kill).toHaveBeenCalledWith(12345, "SIGTERM");
    expect(notify).toHaveBeenCalledWith("Pi App server stopped.", "info");
  });

  it("refuses to stop a listener with a different command", async () => {
    const kill = vi.spyOn(process, "kill").mockReturnValue(true);
    fetchMock.mockResolvedValueOnce(Response.json({ service: "pi-app" }));
    mocks.execFileSync
      .mockReturnValueOnce("12345\n")
      .mockReturnValueOnce(`${process.execPath} /tmp/other-server.js`);

    await registerCommand.mock.calls[1][1].handler("", ctx);

    expect(kill).not.toHaveBeenCalled();
    expect(notify).toHaveBeenCalledWith(
      expect.stringContaining("refusing to stop"),
      "error",
    );
  });

  it("does not stop anything when Pi App is not responding", async () => {
    const kill = vi.spyOn(process, "kill").mockReturnValue(true);
    fetchMock.mockRejectedValueOnce(new Error("connection refused"));
    await registerCommand.mock.calls[1][1].handler("", ctx);
    expect(kill).not.toHaveBeenCalled();
    expect(mocks.execFileSync).not.toHaveBeenCalled();
    expect(notify).toHaveBeenCalledWith(
      "Pi App is not running or did not respond.",
      "info",
    );
  });

  it("refuses to stop multiple listeners", async () => {
    const kill = vi.spyOn(process, "kill").mockReturnValue(true);
    fetchMock.mockResolvedValueOnce(Response.json({ service: "pi-app" }));
    mocks.execFileSync.mockReturnValueOnce("12345\n12346\n");
    await registerCommand.mock.calls[1][1].handler("", ctx);
    expect(kill).not.toHaveBeenCalled();
    expect(notify).toHaveBeenCalledWith(
      expect.stringContaining("exactly one listening process"),
      "error",
    );
  });

  it("does not stop a different service on the port", async () => {
    const kill = vi.spyOn(process, "kill").mockReturnValue(true);
    fetchMock.mockResolvedValueOnce(Response.json({ service: "other" }));
    await registerCommand.mock.calls[1][1].handler("", ctx);
    expect(kill).not.toHaveBeenCalled();
    expect(mocks.execFileSync).not.toHaveBeenCalled();
  });

  it("reports inspection failures without terminating a process", async () => {
    const kill = vi.spyOn(process, "kill").mockReturnValue(true);
    fetchMock.mockResolvedValueOnce(Response.json({ service: "pi-app" }));
    mocks.execFileSync.mockImplementationOnce(() => {
      throw new Error("lsof unavailable");
    });
    await registerCommand.mock.calls[1][1].handler("", ctx);
    expect(kill).not.toHaveBeenCalled();
    expect(notify).toHaveBeenCalledWith(
      expect.stringContaining("lsof unavailable"),
      "error",
    );
  });

  it("passes the injected host SDK URL to the server process", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ service: "pi-app" }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }));

    await registerCommand.mock.calls[0][1].handler("", ctx);

    expect(waitForIdle).toHaveBeenCalledOnce();
    expect(mocks.getPackageDir).toHaveBeenCalledOnce();
    expect(mocks.spawn).toHaveBeenNthCalledWith(
      1,
      process.execPath,
      expect.arrayContaining(["--experimental-strip-types"]),
      expect.objectContaining({
        detached: true,
        stdio: "ignore",
        env: expect.objectContaining({
          NODE_ENV: "production",
          PI_APP_PI_SDK_URL: pathToFileURL(entryPath).href,
          PI_APP_WORKSPACE: ctx.cwd,
          PORT: "1420",
        }),
      }),
    );
    expect(mocks.spawn).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenLastCalledWith(
      "http://127.0.0.1:1420/api/workspace",
      expect.objectContaining({ body: JSON.stringify({ path: ctx.cwd }) }),
    );
    expect(notify).toHaveBeenCalledWith(
      "Pi App opened at http://127.0.0.1:1420",
      "info",
    );
  });

  it("waits up to ten seconds with half-second polling", async () => {
    vi.useFakeTimers();
    const timeout = vi.spyOn(AbortSignal, "timeout");
    fetchMock.mockResolvedValue(new Response(null, { status: 503 }));

    const result = registerCommand.mock.calls[0][1].handler("", ctx);
    const failure = expect(result).rejects.toThrow(
      "Pi App server did not start within ten seconds.",
    );
    await vi.advanceTimersByTimeAsync(9999);
    // One pre-launch check and 20 startup checks at 0, 500, ..., 9500 ms.
    expect(fetchMock).toHaveBeenCalledTimes(21);
    expect(timeout).toHaveBeenLastCalledWith(500);
    expect(notify).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await failure;
    expect(fetchMock).toHaveBeenCalledTimes(21);
  });

  it("opens as soon as a server starts after the former five-second limit", async () => {
    vi.useFakeTimers();
    const start = performance.now();
    fetchMock.mockImplementation(async (url) => {
      if (String(url).endsWith("/api/workspace")) {
        return new Response(null, { status: 200 });
      }
      return performance.now() - start >= 6500
        ? Response.json({ service: "pi-app" })
        : new Response(null, { status: 503 });
    });

    const result = registerCommand.mock.calls[0][1].handler("", ctx);
    await vi.advanceTimersByTimeAsync(6499);
    expect(notify).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await result;
    expect(notify).toHaveBeenCalledWith(
      "Pi App opened at http://127.0.0.1:1420",
      "info",
    );
    expect(mocks.spawn).toHaveBeenCalledTimes(2);
  });

  it("reports a missing SDK entry before spawning a server", async () => {
    rmSync(entryPath);
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));

    await expect(
      registerCommand.mock.calls[0][1].handler("", ctx),
    ).rejects.toThrow("ENOENT");

    expect(mocks.spawn).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("reuses a healthy server without resolving the host SDK", async () => {
    rmSync(entryPath);
    fetchMock
      .mockResolvedValueOnce(Response.json({ service: "pi-app" }))
      .mockResolvedValueOnce(Response.json({ service: "pi-app" }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }));

    await registerCommand.mock.calls[0][1].handler("", ctx);

    expect(mocks.getPackageDir).not.toHaveBeenCalled();
    expect(mocks.spawn).toHaveBeenCalledOnce();
    expect(mocks.spawn.mock.calls[0][0]).not.toBe(process.execPath);
    expect(notify).toHaveBeenCalledOnce();
  });
});
