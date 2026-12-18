import { randomUUID } from "node:crypto";
import { existsSync, statSync } from "node:fs";
import { chmod, mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir, userInfo } from "node:os";
import { join } from "node:path";
import { canonicalProjectRoot } from "./project/sync.ts";

export const STUDIO_SESSION_PROTOCOL = "spin-studio-session/1";

export interface StudioSessionRecord {
  readonly protocol: typeof STUDIO_SESSION_PROTOCOL;
  readonly sessionId: string;
  readonly projectRoot: string;
  readonly rpcUrl: string;
  readonly pid: number;
  readonly startedAt: number;
}

export interface StudioSessionIdentity {
  readonly protocol: typeof STUDIO_SESSION_PROTOCOL;
  readonly sessionId: string;
  readonly projectRoot: string;
}

export type StudioSessionProbe =
  | { readonly ok: true; readonly record: StudioSessionRecord; readonly identity: StudioSessionIdentity }
  | { readonly ok: false; readonly reason: string };

export interface StudioSessionRegistration {
  readonly sessionId: string;
  readonly published: boolean;
  readonly reason?: string;
  readonly record?: StudioSessionRecord;
  remove(): Promise<void>;
}

const SAFE_SESSION_ID = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/** Runtime registry directory: XDG runtime when present, else a private temp dir. */
export function studioRegistryDir(): string {
  const xdg = process.env["XDG_RUNTIME_DIR"];
  if (typeof xdg === "string" && xdg !== "" && existsSync(xdg) && statSync(xdg).isDirectory()) {
    return join(xdg, "spin-studio");
  }
  const uid =
    typeof process.getuid === "function"
      ? `u${process.getuid()}`
      : userInfo().username.replace(/[^A-Za-z0-9_-]/g, "_");
  return join(tmpdir(), `spin-studio-${uid}`);
}

export function isLoopbackHost(host: string): boolean {
  const normalized = host.trim().toLowerCase().replace(/^\[|\]$/g, "");
  return normalized === "localhost" || normalized === "127.0.0.1" || normalized === "::1";
}

export function loopbackRpcProblem(rpcUrl: string): string | undefined {
  let parsed: URL;
  try {
    parsed = new URL(rpcUrl);
  } catch {
    return `RPC URL ${JSON.stringify(rpcUrl)} is not a valid URL`;
  }
  if (parsed.protocol !== "http:") {
    return "HTTPS endpoints are not published for Studio discovery";
  }
  if (!isLoopbackHost(parsed.hostname)) {
    return `RPC URL ${rpcUrl} is not a loopback address`;
  }
  if (parsed.username !== "" || parsed.password !== "") {
    return "RPC URLs with credentials are not published for Studio discovery";
  }
  return undefined;
}

export function studioIdentityUrl(rpcUrl: string): string {
  const url = new URL(rpcUrl);
  const base = url.pathname.replace(/\/rpc$/, "");
  url.pathname = `${base}/session`;
  url.search = "";
  url.hash = "";
  return url.toString();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseRecord(value: unknown): StudioSessionRecord | null {
  if (!isRecord(value)) return null;
  if (value["protocol"] !== STUDIO_SESSION_PROTOCOL) return null;
  const sessionId = value["sessionId"];
  const projectRoot = value["projectRoot"];
  const rpcUrl = value["rpcUrl"];
  const pid = value["pid"];
  const startedAt = value["startedAt"];
  if (typeof sessionId !== "string" || !SAFE_SESSION_ID.test(sessionId)) return null;
  if (typeof projectRoot !== "string" || projectRoot === "") return null;
  if (typeof rpcUrl !== "string" || loopbackRpcProblem(rpcUrl) !== undefined) return null;
  if (typeof pid !== "number" || !Number.isInteger(pid)) return null;
  if (typeof startedAt !== "number" || !Number.isFinite(startedAt)) return null;
  return {
    protocol: STUDIO_SESSION_PROTOCOL,
    sessionId,
    projectRoot,
    rpcUrl,
    pid,
    startedAt,
  };
}

function sessionFile(sessionId: string): string {
  return join(studioRegistryDir(), `${sessionId}.json`);
}

export async function registerStudioSession(input: {
  readonly sessionId?: string;
  readonly projectRoot: string;
  readonly rpcUrl: string;
  readonly pid?: number;
  readonly startedAt?: number;
}): Promise<StudioSessionRegistration> {
  const sessionId = input.sessionId ?? randomUUID();
  const remove = (): Promise<void> => removeStudioSession(sessionId);
  if (!SAFE_SESSION_ID.test(sessionId)) {
    return { sessionId, published: false, reason: "session ID is not a safe filename", remove };
  }
  const problem = loopbackRpcProblem(input.rpcUrl);
  if (problem !== undefined) {
    return { sessionId, published: false, reason: problem, remove };
  }
  const dir = studioRegistryDir();
  const destination = sessionFile(sessionId);
  const temporary = join(dir, `.${sessionId}.${randomUUID()}.tmp`);
  let record: StudioSessionRecord;
  try {
    await mkdir(dir, { recursive: true, mode: 0o700 });
    await chmod(dir, 0o700);
    const url = new URL(input.rpcUrl);
    record = {
      protocol: STUDIO_SESSION_PROTOCOL,
      sessionId,
      projectRoot: canonicalProjectRoot(input.projectRoot),
      rpcUrl: url.toString(),
      pid: input.pid ?? process.pid,
      startedAt: input.startedAt ?? Date.now(),
    };
    await writeFile(temporary, `${JSON.stringify(record, null, 2)}\n`, { mode: 0o600 });
    await chmod(temporary, 0o600);
    await rename(temporary, destination);
    await chmod(destination, 0o600);
  } catch (error) {
    await rm(temporary, { force: true }).catch(() => undefined);
    await rm(destination, { force: true }).catch(() => undefined);
    const message = error instanceof Error ? error.message : String(error);
    return {
      sessionId,
      published: false,
      reason: `could not publish Studio session in ${dir}: ${message}`,
      remove,
    };
  }
  return { sessionId, published: true, record, remove };
}

export async function removeStudioSession(sessionId: string): Promise<void> {
  if (!SAFE_SESSION_ID.test(sessionId)) return;
  const path = sessionFile(sessionId);
  let record: StudioSessionRecord | null = null;
  try {
    record = parseRecord(JSON.parse(await readFile(path, "utf8")));
  } catch {
    return;
  }
  if (record === null || record.sessionId !== sessionId) return;
  await rm(path, { force: true }).catch(() => undefined);
}

export async function listStudioSessionRecords(): Promise<StudioSessionRecord[]> {
  const dir = studioRegistryDir();
  let names: string[];
  try {
    names = await readdir(dir);
  } catch {
    return [];
  }
  const records: StudioSessionRecord[] = [];
  for (const name of names) {
    if (!name.endsWith(".json") || name.startsWith(".")) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(await readFile(join(dir, name), "utf8"));
    } catch {
      continue;
    }
    const record = parseRecord(parsed);
    if (record !== null && name === `${record.sessionId}.json`) records.push(record);
  }
  records.sort((left, right) => {
    if (left.startedAt !== right.startedAt) return right.startedAt - left.startedAt;
    return left.sessionId < right.sessionId ? -1 : left.sessionId > right.sessionId ? 1 : 0;
  });
  return records;
}

export async function probeStudioSession(record: StudioSessionRecord): Promise<StudioSessionProbe> {
  const problem = loopbackRpcProblem(record.rpcUrl);
  if (problem !== undefined) return { ok: false, reason: problem };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1500);
  timer.unref?.();
  let response: Response;
  try {
    response = await fetch(studioIdentityUrl(record.rpcUrl), {
      signal: controller.signal,
      headers: { accept: "application/json", "cache-control": "no-cache" },
    });
  } catch {
    return { ok: false, reason: "Studio identity endpoint is unreachable" };
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    return { ok: false, reason: `Studio identity endpoint answered HTTP ${response.status}` };
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return { ok: false, reason: "Studio identity endpoint did not return JSON" };
  }
  if (!isRecord(body) || body["protocol"] !== STUDIO_SESSION_PROTOCOL) {
    return { ok: false, reason: "Studio identity protocol mismatch" };
  }
  if (body["sessionId"] !== record.sessionId) {
    return { ok: false, reason: "Studio session ID mismatch" };
  }
  const projectRoot = body["projectRoot"];
  if (
    typeof projectRoot !== "string" ||
    canonicalProjectRoot(projectRoot) !== canonicalProjectRoot(record.projectRoot)
  ) {
    return { ok: false, reason: "Studio project root mismatch" };
  }
  return {
    ok: true,
    record,
    identity: {
      protocol: STUDIO_SESSION_PROTOCOL,
      sessionId: record.sessionId,
      projectRoot: canonicalProjectRoot(projectRoot),
    },
  };
}
