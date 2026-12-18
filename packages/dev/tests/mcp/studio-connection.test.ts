import assert, { deepStrictEqual } from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "bun:test";
import type { ThemeDocument } from "@spinjs/theme";
import { designLanguages } from "@spinjs/theme";
import {
  createSpinApp,
  createSpinClient,
  type SpinClient,
} from "../../src/api/index.ts";
import { startDaemon, type Daemon } from "@spinjs/server/daemon";
import { clearOverlay } from "@spinjs/server/project";
import {
  canonicalProjectRoot,
  clearStudioPresence,
  listStudioSessionRecords,
  probeStudioSession,
  registerStudioSession,
  removeStudioSession,
  studioIdentityUrl,
  type StudioSessionRecord,
  STUDIO_SESSION_PROTOCOL,
} from "@spinjs/server";
import { chooseStudioCandidate, resolveMcpClient } from "../../src/mcp/resolve.ts";

const priorXdg = process.env["XDG_RUNTIME_DIR"];
const roots: string[] = [];
const daemons: Daemon[] = [];
const readers: Array<ReadableStreamDefaultReader<Uint8Array>> = [];

afterEach(async () => {
  clearOverlay();
  clearStudioPresence();
  for (const reader of readers.splice(0)) await reader.cancel().catch(() => {});
  for (const daemon of daemons.splice(0)) daemon.close();
  for (const record of await listStudioSessionRecords()) {
    await removeStudioSession(record.sessionId);
  }
  for (const root of roots.splice(0)) await rm(root, { recursive: true, force: true });
  if (priorXdg === undefined) delete process.env["XDG_RUNTIME_DIR"];
  else process.env["XDG_RUNTIME_DIR"] = priorXdg;
});

async function isolate(): Promise<string> {
  const xdg = await mkdtemp(join(tmpdir(), "spin-connect-xdg-"));
  roots.push(xdg);
  process.env["XDG_RUNTIME_DIR"] = xdg;
  return xdg;
}

async function projectRoot(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "spin-connect-project-"));
  roots.push(root);
  await mkdir(join(root, "spin", "sample"), { recursive: true });
  const doc = structuredClone(designLanguages.minimal) as unknown as Record<string, unknown>;
  await writeFile(
    join(root, "spin", "sample", "tokens.json"),
    JSON.stringify(doc, null, 2),
  );
  return root;
}

async function start(
  root: string,
  sessionId: string,
): Promise<{ daemon: Daemon; rpc: SpinClient; origin: string }> {
  const daemon = await startDaemon({
    root,
    app: createSpinApp({ root, base: "/rpc", sessionId }),
    port: 0,
  });
  daemons.push(daemon);
  return { daemon, rpc: createSpinClient(daemon.url), origin: new URL(daemon.url).origin };
}

async function openPresence(origin: string): Promise<ReadableStreamDefaultReader<Uint8Array>> {
  const response = await fetch(origin + "/presence");
  assert.equal(response.status, 200);
  const reader = response.body!.getReader();
  readers.push(reader);
  const first = await reader.read();
  assert(new TextDecoder().decode(first.value).includes("event: ready"));
  return reader;
}

test("identity proves the session and SSE presence gates overlay mutations", async () => {
  await isolate();
  const root = await projectRoot();
  const sessionId = "identity-session";
  const server = await start(root, sessionId);
  const registration = await registerStudioSession({
    sessionId,
    projectRoot: root,
    rpcUrl: server.daemon.url,
  });
  assert.equal(registration.published, true);
  const [record] = await listStudioSessionRecords();
  assert(record !== undefined);
  const probed = await probeStudioSession(record);
  assert.equal(probed.ok, true);
  if (probed.ok) {
    deepStrictEqual(probed.identity, {
      protocol: STUDIO_SESSION_PROTOCOL,
      sessionId,
      projectRoot: canonicalProjectRoot(root),
    });
  }
  const identity = (await (
    await fetch(studioIdentityUrl(server.daemon.url))
  ).json()) as { sessionId: string; projectRoot: string };
  deepStrictEqual(identity.sessionId, sessionId);
  deepStrictEqual(identity.projectRoot, canonicalProjectRoot(root));

  const before = await server.rpc.overlay.status({});
  deepStrictEqual(before.studioActive, false);
  await assert.rejects(() =>
    server.rpc.overlay.set({ themes: { sample: { color: "#112233" } as unknown as ThemeDocument } }),
  );

  const reader = await openPresence(server.origin);
  const active = await server.rpc.overlay.status({});
  deepStrictEqual(active.studioActive, true);
  const staged = await server.rpc.overlay.set({
    themes: { sample: { color: "#112233" } as unknown as ThemeDocument },
  });
  deepStrictEqual(staged.open, true);
  assert(reader !== undefined);

  await reader.cancel();
  readers.splice(readers.indexOf(reader), 1);
  await new Promise((done) => setTimeout(done, 50));
  const after = await server.rpc.overlay.status({});
  deepStrictEqual(after.studioActive, false);
  await assert.rejects(() => server.rpc.overlay.set({ themes: {} }));
});

test("resolveMcpClient finds a later Studio, prefers active sessions, and never crosses roots", async () => {
  await isolate();
  const projectA = await projectRoot();
  const projectB = await projectRoot();

  const initial = await resolveMcpClient({ root: projectA });
  const initialProject = await initial.client.project.current({});
  deepStrictEqual(initialProject.root, projectA);
  deepStrictEqual((await initial.client.overlay.status({})).studioActive, false);

  const serverA = await start(projectA, "session-a");
  await registerStudioSession({
    sessionId: "session-a",
    projectRoot: projectA,
    rpcUrl: serverA.daemon.url,
  });
  const presenceA = await openPresence(serverA.origin);
  assert(presenceA !== undefined);
  const discoveredA = await resolveMcpClient({ root: projectA });
  deepStrictEqual((await discoveredA.client.overlay.status({})).studioActive, true);
  deepStrictEqual((await discoveredA.client.project.current({})).root, canonicalProjectRoot(projectA));

  const serverB = await start(projectB, "session-b");
  await registerStudioSession({
    sessionId: "session-b",
    projectRoot: projectB,
    rpcUrl: serverB.daemon.url,
  });
  const presenceB = await openPresence(serverB.origin);
  assert(presenceB !== undefined);
  const discoveredB = await resolveMcpClient({ root: projectB });
  deepStrictEqual((await discoveredB.client.overlay.status({})).studioActive, true);
  deepStrictEqual((await discoveredB.client.project.current({})).root, canonicalProjectRoot(projectB));
});

test("selection prefers active pages, then newest start, then session ID", () => {
  const record = (
    sessionId: string,
    startedAt: number,
  ): { readonly record: StudioSessionRecord; readonly active: boolean } => ({
    record: {
      protocol: STUDIO_SESSION_PROTOCOL,
      sessionId,
      projectRoot: "/p",
      rpcUrl: "http://127.0.0.1:1/rpc",
      pid: 1,
      startedAt,
    },
    active: false,
  });
  const oldActive = { ...record("z-active", 1), active: true };
  const newInactive = record("a-new", 10);
  deepStrictEqual(chooseStudioCandidate([newInactive, oldActive])?.record.sessionId, "z-active");
  const older = record("b-old", 5);
  const newer = record("c-new", 9);
  deepStrictEqual(chooseStudioCandidate([older, newer])?.record.sessionId, "c-new");
  deepStrictEqual(
    chooseStudioCandidate([record("b", 5), record("a", 5)])?.record.sessionId,
    "a",
  );
});

test("explicit URL is pinned and does not fall back to in-process", async () => {
  await isolate();
  const root = await projectRoot();
  const unreachable = "http://127.0.0.1:1/rpc";
  const resolved = await resolveMcpClient({ root, url: unreachable });
  await assert.rejects(() => resolved.client.project.current({}));
});

test("environment URL override pins the endpoint without discovery", async () => {
  await isolate();
  const root = await projectRoot();
  const prior = process.env["SPIN_URL"];
  process.env["SPIN_URL"] = "http://127.0.0.1:1/rpc";
  try {
    const resolved = await resolveMcpClient({ root });
    await assert.rejects(() => resolved.client.project.current({}));
  } finally {
    if (prior === undefined) delete process.env["SPIN_URL"];
    else process.env["SPIN_URL"] = prior;
  }
});

test("a stale record whose port now serves another project is ignored", async () => {
  await isolate();
  const projectA = await projectRoot();
  const projectB = await projectRoot();
  const serverB = await start(projectB, "session-b");
  await registerStudioSession({
    sessionId: "stale-a",
    projectRoot: projectA,
    rpcUrl: serverB.daemon.url,
  });
  await registerStudioSession({
    sessionId: "session-b",
    projectRoot: projectB,
    rpcUrl: serverB.daemon.url,
  });
  const resolved = await resolveMcpClient({ root: projectA });
  const current = await resolved.client.project.current({});
  assert.equal(current.root, projectA);
  assert.equal((await resolved.client.overlay.status({})).studioActive, false);
});
