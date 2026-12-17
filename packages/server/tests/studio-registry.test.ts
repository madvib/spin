import assert from "node:assert/strict";
import { chmod, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { afterEach, test } from "bun:test";
import {
  STUDIO_SESSION_PROTOCOL,
  listStudioSessionRecords,
  probeStudioSession,
  registerStudioSession,
  removeStudioSession,
  studioIdentityUrl,
  studioRegistryDir,
} from "@spinjs/server";
import { writeTheme } from "@spinjs/server/project";

let previousXdg: string | undefined;
const cleanupDirs: string[] = [];

async function isolate(): Promise<{ xdg: string; project: string }> {
  previousXdg = process.env["XDG_RUNTIME_DIR"];
  const xdg = await mkdtemp(join(tmpdir(), "spin-studio-xdg-"));
  const project = await mkdtemp(join(tmpdir(), "spin-studio-project-"));
  cleanupDirs.push(xdg, project);
  process.env["XDG_RUNTIME_DIR"] = xdg;
  return { xdg, project };
}

afterEach(async () => {
  if (previousXdg === undefined) delete process.env["XDG_RUNTIME_DIR"];
  else process.env["XDG_RUNTIME_DIR"] = previousXdg;
  previousXdg = undefined;
  while (cleanupDirs.length > 0) {
    await rm(cleanupDirs.pop()!, { recursive: true, force: true });
  }
});

test("registry publishes an owner-only loopback session record outside the project", async () => {
  const { xdg, project } = await isolate();
  const registration = await registerStudioSession({
    sessionId: "session-a",
    projectRoot: project,
    rpcUrl: "http://127.0.0.1:7463/rpc",
    pid: 1234,
    startedAt: 100,
  });
  assert.equal(registration.published, true);
  const registry = studioRegistryDir();
  assert.equal(await stat(registry).then((entry) => entry.isDirectory()), true);
  assert.equal(relative(xdg, registry), "spin-studio");
  assert.equal((await stat(registry)).mode & 0o777, 0o700);
  const files = await import("node:fs/promises").then((fs) => fs.readdir(registry));
  assert.deepEqual(files, ["session-a.json"]);
  assert.equal((await stat(join(registry, "session-a.json"))).mode & 0o777, 0o600);
  const listed = await listStudioSessionRecords();
  assert.deepEqual(listed, [
    {
      protocol: STUDIO_SESSION_PROTOCOL,
      sessionId: "session-a",
      projectRoot: resolve(project),
      rpcUrl: "http://127.0.0.1:7463/rpc",
      pid: 1234,
      startedAt: 100,
    },
  ]);
  await registration.remove();
  assert.deepEqual(await listStudioSessionRecords(), []);
});

test("registry refuses non-loopback and HTTPS endpoints with a diagnostic", async () => {
  const { project } = await isolate();
  const remote = await registerStudioSession({
    sessionId: "remote",
    projectRoot: project,
    rpcUrl: "http://192.168.1.20:7463/rpc",
  });
  assert.equal(remote.published, false);
  assert.match(remote.reason ?? "", /not a loopback address/);
  const secure = await registerStudioSession({
    sessionId: "secure",
    projectRoot: project,
    rpcUrl: "https://127.0.0.1:7463/rpc",
  });
  assert.equal(secure.published, false);
  assert.match(secure.reason ?? "", /HTTPS endpoints are not published/);
  assert.deepEqual(await listStudioSessionRecords(), []);
});

test("removing one session compares its ID and never deletes a newer occupant", async () => {
  const { project } = await isolate();
  await registerStudioSession({
    sessionId: "old-session",
    projectRoot: project,
    rpcUrl: "http://127.0.0.1:7463/rpc",
  });
  const path = join(studioRegistryDir(), "old-session.json");
  await writeFile(
    path,
    JSON.stringify({
      protocol: STUDIO_SESSION_PROTOCOL,
      sessionId: "new-session",
      projectRoot: resolve(project),
      rpcUrl: "http://127.0.0.1:7464/rpc",
      pid: 9999,
      startedAt: 200,
    }),
  );
  await removeStudioSession("old-session");
  const record = JSON.parse(await readFile(path, "utf8")) as { sessionId: string };
  assert.equal(record.sessionId, "new-session");
});

test("identity URL sits beside the RPC base including custom mounts", () => {
  assert.equal(studioIdentityUrl("http://127.0.0.1:7463/rpc"), "http://127.0.0.1:7463/session");
  assert.equal(
    studioIdentityUrl("http://127.0.0.1:5173/__spin/rpc"),
    "http://127.0.0.1:5173/__spin/session",
  );
  assert.equal(
    studioIdentityUrl("http://localhost:5173/custom/rpc"),
    "http://localhost:5173/custom/session",
  );
});

test("probing an unreachable record reports the transport failure", async () => {
  const { project } = await isolate();
  const registration = await registerStudioSession({
    sessionId: "probe-session",
    projectRoot: project,
    rpcUrl: "http://127.0.0.1:1/rpc",
  });
  assert.equal(registration.published, true);
  const [record] = await listStudioSessionRecords();
  const result = await probeStudioSession(record!);
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.reason, "Studio identity endpoint is unreachable");
});

test("an unwritable registry reports a non-fatal reason and file-backed tools stay usable", async () => {
  const { xdg, project } = await isolate();
  await chmod(xdg, 0o500);
  try {
    const registration = await registerStudioSession({
      sessionId: "unwritable",
      projectRoot: project,
      rpcUrl: "http://127.0.0.1:7463/rpc",
    });
    assert.equal(registration.published, false);
    assert.match(registration.reason ?? "", /could not publish Studio session/);
    assert.match(registration.reason ?? "", /spin-studio/);
    await registration.remove();
    assert.deepEqual(await listStudioSessionRecords(), []);
    const written = await writeTheme(project, "acme", '{"color":{}}');
    assert.equal(written.error, null);
    assert.equal(
      JSON.parse(await readFile(join(project, "spin", "acme", "tokens.json"), "utf8"))["color"] !== undefined,
      true,
    );
  } finally {
    await chmod(xdg, 0o700);
  }
});
