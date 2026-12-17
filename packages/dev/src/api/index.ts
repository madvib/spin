/** @spinjs/api — transport only: mounts module-owned routers, builds clients. */

import { randomUUID } from "node:crypto";
import { RPCLink } from "@orpc/client/fetch";
import { createORPCClient } from "@orpc/client";
import { RPCHandler } from "@orpc/server/fetch";
import { Hono, type Context } from "hono";
import { createSpinClient, type SpinClient } from "./client.ts";
import {
  fontsRouter,
  hoverRouter,
  iconsRouter,
  issuesRouter,
  overlayRouter,
  projectRouter,
  setProjectRoot,
} from "@spinjs/server/procedures";
import { OVERLAY_SCRIPT, STUDIO_SESSION_PROTOCOL, canonicalProjectRoot } from "@spinjs/server";
import { themeRouter } from "@spinjs/theme";
import { installNativeOxcParser } from "@spinjs/spinnaret/node-parser";
import { presetRouter } from "./preset-contract.ts";
import { previewRouter } from "./preview-procedures.ts";
import { findingsRouter } from "./findings-procedures.ts";
import { componentsRouter } from "./components-procedures.ts";
import { readIssues, resolveProjectComponents, workbenchIssue } from "@spinjs/server/project";
import { compileProjectSnapshot } from "../workbench/compile.ts";
import { workbenchHost } from "../workbench/host.ts";
import {
  createWorkbenchSnapshotStore,
  type WorkbenchSnapshotStore,
} from "../workbench/snapshot.ts";

installNativeOxcParser();

/** Standalone RPC mount; the dev mount (`/__spin/rpc`) sits beside dev assets. */
const RPC_PATH = "/rpc";
const DEFAULT_BASE = "/__spin/rpc";

export { themeRouter } from "@spinjs/theme";
export { projectRouter, setProjectRoot } from "@spinjs/server/procedures";
export { previewRouter } from "./preview-procedures.ts";
export { previewContract } from "./preview-procedures.ts";
export { projectContract } from "@spinjs/server/procedures";
export { themeContract } from "@spinjs/theme";

export { presetContract, presetRouter } from "./preset-contract.ts";
export { overlayContract, overlayRouter } from "@spinjs/server/procedures";
export { componentsRouter } from "./components-procedures.ts";
export { componentsContract } from "./components-contract.ts";
export { fontsContract, fontsRouter } from "@spinjs/server/procedures";
export { iconsContract, iconsRouter } from "@spinjs/server/procedures";
export { issuesContract, issuesRouter } from "@spinjs/server/procedures";
export { hoverContract, hoverRouter } from "@spinjs/server/procedures";
export { findingsContract, findingsRouter } from "./findings-procedures.ts";
export { createSpinClient, type SpinClient } from "./client.ts";

/** In-process client: the same handler, no daemon or port. */
export function createInProcessSpinClient(root?: string): SpinClient {
  if (root !== undefined) setProjectRoot(root);
  const link = new RPCLink({
    url: `http://localhost${RPC_PATH}`,
    fetch: async (req: Request, init: RequestInit) =>
      (await handleApiRequest(new Request(req, init), { prefix: RPC_PATH })).response,
  });
  return createORPCClient(link);
}

/**
 * The client the CLI dials: a daemon URL when one is named, in-process
 * otherwise. `--url` wins, then `SPIN_URL` / `SPIN_DAEMON_URL`, then the
 * local project root — so a bare command never needs a server.
 */
export function resolveSpinClient(options?: { url?: string; root?: string }): SpinClient {
  const url = options?.url ?? process.env["SPIN_URL"] ?? process.env["SPIN_DAEMON_URL"];
  if (url !== undefined) return createSpinClient(url);
  return createInProcessSpinClient(options?.root ?? process.cwd());
}

/** The daemon's router: every module's procedures, mounted by name. */
export const router = {
  ...themeRouter,
  ...presetRouter,
  ...projectRouter,
  ...componentsRouter,
  ...previewRouter,
  ...overlayRouter,
  ...fontsRouter,
  ...iconsRouter,
  ...issuesRouter,
  ...findingsRouter,
  ...hoverRouter,
};

export const rpcHandler = new RPCHandler(router);

/**
 * Mount the router on a Fetch-API host (Deno.serve, vent, Hono via the fetch
 * adapter). Returns `matched: false` when no procedure claims the request and
 * the host should fall through.
 */
export async function handleApiRequest(
  request: Request,
  options?: { prefix?: `/${string}`; context?: unknown },
): Promise<{ matched: boolean; response: Response }> {
  const { matched, response } = await rpcHandler.handle(request, {
    prefix: options?.prefix ?? RPC_PATH,
    ...(options?.context !== undefined ? { context: options.context as never } : {}),
  });
  if (matched) return { matched: true, response };
  return {
    matched: false,
    response: new Response("Not Found", { status: 404 }),
  };
}

/** The part of a dev server that mounts middleware. */
export interface MiddlewareHost {
  middlewares: {
    use: (handler: { (req: ServerRequest, res: ServerResponse, next: () => void): void }) => void;
  };
}

interface ServerRequest {
  url?: string;
  method?: string;
  headers: Record<string, unknown>;
  [Symbol.asyncIterator](): AsyncIterator<Uint8Array>;
}

interface ServerResponse {
  statusCode: number;
  setHeader: (name: string, value: string) => void;
  end: (chunk?: Uint8Array) => void;
  write?: (chunk: Uint8Array) => void;
  on?: (event: string, listener: () => void) => void;
  destroyed?: boolean;
  writableEnded?: boolean;
}

/** Mount on a dev server (`mountSpinApp(root)`); same origin, so no CORS. */
export function mountSpinApp(
  root: string,
  options?: {
    studioDir?: string;
    base?: `/${string}`;
    sessionId?: string;
    workbench?: WorkbenchSnapshotStore;
  },
): (host: { server: unknown; root: string }) => void {
  const resolveRoot = (fallback: string): string => root || fallback;
  return ({ server, root: fallback }) => {
    const base = options?.base ?? DEFAULT_BASE;
    const sideRoot = base.replace(/\/rpc$/, "");
    const app = createSpinApp({
      root: resolveRoot(fallback),
      base,
      ...(options?.sessionId === undefined ? {} : { sessionId: options.sessionId }),
      ...(options?.studioDir === undefined ? {} : { studioDir: options.studioDir }),
      ...(options?.workbench === undefined ? {} : { workbench: options.workbench }),
    });
    const middlewares = (server as MiddlewareHost).middlewares;
    middlewares.use((req, res, next) => {
      const url = req.url ?? "/";
      const pathname = new URL(url, "http://localhost").pathname;
      if (pathname !== sideRoot && !pathname.startsWith(`${sideRoot}/`)) return next();
      void (async () => {
        const parts: BlobPart[] = [];
        for await (const chunk of req) parts.push(chunk as BlobPart);
        const abort = new AbortController();
        res.on?.("close", () => abort.abort());
        const request = new Request(new URL(url, "http://localhost"), {
          method: req.method ?? "GET",
          headers: req.headers as unknown as HeadersInit,
          signal: abort.signal,
          ...(req.method !== "GET" && req.method !== "HEAD" && parts.length > 0
            ? { body: new Blob(parts) }
            : {}),
        });
        const response = await app.fetch(request);
        res.statusCode = response.status;
        response.headers.forEach((value: string, name: string) => res.setHeader(name, value));
        if (response.body === null || typeof res.write !== "function") {
          res.end(new Uint8Array(await response.arrayBuffer()));
          return;
        }
        const reader = response.body.getReader();
        let closed = false;
        const finish = (): void => {
          if (closed) return;
          closed = true;
          abort.abort();
          void reader.cancel().catch(() => {});
        };
        res.on?.("close", finish);
        try {
          for (;;) {
            const { done, value } = await reader.read();
            if (done || closed) break;
            if (value !== undefined) res.write(value);
          }
        } finally {
          closed = true;
          if (!res.writableEnded && !res.destroyed) res.end();
        }
      })().catch((error: unknown) => {
        // Swallowed errors must still leave a cause in the dev log.
        console.error(`[spin] ${url} failed:`, error instanceof Error ? error.message : error);
        res.statusCode = 500;
        res.end();
      });
    });
  };
}

const STUDIO_MIME: Record<string, string> = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".html": "text/html",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

async function readStudioFile(
  dir: string,
  rel: string,
): Promise<{ body: Uint8Array<ArrayBuffer>; type: string } | undefined> {
  const parts = rel.split("/").filter((part) => part !== "");
  if (parts.length === 0 || parts.some((part) => part === "." || part === "..")) return undefined;
  const { readFile, stat } = process.getBuiltinModule("node:fs/promises");
  const { join } = process.getBuiltinModule("node:path");
  const path = join(dir, ...parts);
  try {
    if (!(await stat(path)).isFile()) return undefined;
    return {
      body: (await readFile(path)) as Uint8Array<ArrayBuffer>,
      type: STUDIO_MIME[path.slice(path.lastIndexOf("."))] ?? "application/octet-stream",
    };
  } catch {
    return undefined;
  }
}

async function readStudioIndex(dir: string, assets: string): Promise<string | undefined> {
  const { readFile } = process.getBuiltinModule("node:fs/promises");
  const { join } = process.getBuiltinModule("node:path");
  try {
    const html = await readFile(join(dir, "index.html"), "utf8");
    return html.replaceAll("./assets/", `${assets}/assets/`);
  } catch {
    return undefined;
  }
}

const EMBEDDABLE_STUDIO_HEADERS = {
  "access-control-allow-origin": "*",
  "cross-origin-opener-policy": "same-origin",
  "cross-origin-embedder-policy": "require-corp",
  "cross-origin-resource-policy": "cross-origin",
} as const;

/** Options for the app the dev server mounts. */
export interface SpinAppOptions {
  /** The project root the filesystem procedures serve. */
  readonly root: string;
  /** Where the procedures live. `/__spin/rpc` in dev, `/rpc` standalone. */
  readonly base?: `/${string}`;
  /** Studio bundle dir; absent bundle skips serving rather than failing. */
  readonly studioDir?: string;
  /** Identity of the serving Studio session, when discovery should expose it. */
  readonly sessionId?: string;
  /** Snapshot store shared with the plugin's inspection publisher. */
  readonly workbench?: WorkbenchSnapshotStore;
}

/** The bundled studio (`dist/studio`, or this checkout's `apps/studio/dist`), when built. */
export function defaultStudioDir(moduleUrl: string = import.meta.url): string | undefined {
  // Sync on purpose: `createSpinApp` builds the Hono app inline.
  const { existsSync } = process.getBuiltinModule("node:fs");
  const { dirname, join } = process.getBuiltinModule("node:path");
  const { fileURLToPath } = process.getBuiltinModule("node:url");
  const { createRequire } = process.getBuiltinModule("node:module");
  const here = dirname(fileURLToPath(moduleUrl));
  // Flat `dist/` chunks and one-level-deeper layouts both occur.
  const candidates: string[] = [join(here, "studio"), join(here, "..", "studio")];
  try {
    let dir = dirname(createRequire(moduleUrl).resolve("@spinjs/dev/package.json"));
    candidates.push(join(dir, "dist", "studio"));
    for (let depth = 0; depth < 6; depth++) {
      candidates.push(join(dir, "apps/studio/dist"));
      const parent = dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  } catch {
    // No workspace root found: the published bundle stands alone.
  }
  for (const candidate of candidates) {
    try {
      if (existsSync(join(candidate, "index.html"))) return candidate;
    } catch {
      // Missing bundle: try the next candidate.
    }
  }
  return undefined;
}

/** One Hono app for every host: procedures under `base`, studio beside it. */
export function createSpinApp(options: SpinAppOptions): Hono {
  // Invariant: `base` is the sole RPC mount string; no `basePath` (the
  // outer app routes at `base`, so composing would prefix twice).
  const base = options.base ?? DEFAULT_BASE;
  const studioSessionId = options.sessionId ?? randomUUID();
  const identityRoot = canonicalProjectRoot(options.root);
  let activeStudioPages = 0;
  setProjectRoot(options.root);
  const app = new Hono();
  // Invariant: cross-origin only from loopback — a wildcard would let any
  // page call disk-writing procedures.
  app.use("/*", async (c, next) => {
    await next();
    const origin = c.req.header("origin") ?? "";
    if (origin === "") return;
    try {
      const { hostname } = new URL(origin);
      if (
        hostname === "localhost" ||
        hostname === "127.0.0.1" ||
        hostname === "::1" ||
        hostname === "[::1]"
      ) {
        c.res.headers.set("access-control-allow-origin", origin);
        c.res.headers.set("access-control-allow-methods", "GET, POST, OPTIONS");
        c.res.headers.set("access-control-allow-headers", "content-type");
      }
    } catch {
      // Not a URL, not our caller.
    }
  });
  app.options("/*", (c) => c.body(null, 204));
  app.all("/*", async (c) => {
    const { matched, response } = await rpcHandler.handle(c.req.raw, {
      prefix: base,
      context: {
        request: c.req.raw,
        studioActive: () => activeStudioPages > 0,
        studioSessionId,
      },
    });
    return matched ? response : c.notFound();
  });
  // Everything beside the procedures lives on the outer app, because
  // `basePath` prefixes every route of the inner one: the badge and the
  // studio bundle sit next to the RPC mount, not under it.
  const outer = new Hono();
  outer.use("/*", async (c, next) => {
    await next();
    const origin = c.req.header("origin") ?? "";
    if (origin === "") return;
    try {
      const { hostname } = new URL(origin);
      if (
        hostname === "localhost" ||
        hostname === "127.0.0.1" ||
        hostname === "::1" ||
        hostname === "[::1]"
      ) {
        c.res.headers.set("access-control-allow-origin", origin);
        c.res.headers.set("access-control-allow-methods", "GET, POST, OPTIONS");
        c.res.headers.set("access-control-allow-headers", "content-type");
      }
    } catch {
      // Not a URL, not our caller.
    }
  });
  outer.route(base, app);
  const sideRoot = base.replace(/\/rpc$/, "");
  outer.get(`${sideRoot}/session`, (c) => {
    c.header("cache-control", "no-store");
    return c.json({
      protocol: STUDIO_SESSION_PROTOCOL,
      sessionId: studioSessionId,
      projectRoot: identityRoot,
    });
  });
  outer.get(`${sideRoot}/presence`, (c) => {
    const encoder = new TextEncoder();
    let cleanup: (() => void) | undefined;
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        activeStudioPages += 1;
        let closed = false;
        let timer: ReturnType<typeof setInterval> | undefined;
        const close = (): void => {
          if (closed) return;
          closed = true;
          if (timer !== undefined) clearInterval(timer);
          activeStudioPages = Math.max(0, activeStudioPages - 1);
          c.req.raw.signal?.removeEventListener("abort", onAbort);
          try {
            controller.close();
          } catch {
            // Already closed by the consumer.
          }
        };
        const onAbort = (): void => close();
        cleanup = close;
        if (c.req.raw.signal?.aborted) {
          close();
          return;
        }
        c.req.raw.signal?.addEventListener("abort", onAbort, { once: true });
        timer = setInterval(() => {
          if (closed) return;
          try {
            controller.enqueue(encoder.encode(": ping\n\n"));
          } catch {
            close();
          }
        }, 10_000);
        timer.unref?.();
        controller.enqueue(encoder.encode("event: ready\ndata: {}\n\n"));
      },
      cancel() {
        cleanup?.();
      },
    });
    return new Response(stream, {
      status: 200,
      headers: {
        "content-type": "text/event-stream; charset=utf-8",
        "cache-control": "no-cache, no-transform",
        connection: "keep-alive",
        "x-accel-buffering": "no",
      },
    });
  });
  outer.get(`${sideRoot}/overlay.js`, (c) =>
    c.body(OVERLAY_SCRIPT, 200, { "content-type": "text/javascript" }),
  );
  const studioDir = options.studioDir ?? defaultStudioDir();
  const workbenchDir = studioDir === undefined ? undefined : `${studioDir}/workbench`;
  const bundledFont = async (file: string): Promise<Uint8Array | undefined> => {
    if (workbenchDir === undefined) return undefined;
    return (await readStudioFile(`${workbenchDir}/spin-fonts`, file))?.body;
  };
  outer.get("/spin-fonts/:file", async (c) => {
    const file = c.req.param("file");
    const { readFontAssetBytes } = await import("@spinjs/server/project");
    const bytes = (await bundledFont(file)) ?? (await readFontAssetBytes(file));
    if (bytes === null || bytes === undefined) return c.notFound();
    return new Response(bytes as unknown as BodyInit, {
      status: 200,
      headers: {
        "content-type": "font/woff2",
        "cache-control": "public, max-age=31536000, immutable",
        "access-control-allow-origin": "*",
      },
    });
  });
  if (sideRoot !== "") {
    outer.get(`${sideRoot}/spin-fonts/:file`, async (c) => {
      const bytes = await bundledFont(c.req.param("file"));
      if (bytes === undefined) return c.notFound();
      return new Response(bytes as unknown as BodyInit, {
        status: 200,
        headers: {
          "content-type": "font/woff2",
          "cache-control": "public, max-age=31536000, immutable",
          "access-control-allow-origin": "*",
        },
      });
    });
  }
  const studioPrefix = `${sideRoot}/studio`;
  const editorPrefix = `${sideRoot}/editor`;
  if (studioDir !== undefined) {
    const dir = studioDir;
    const host = (c: Context) =>
      c.html(
        workbenchHost(`${sideRoot}/workbench/workbench.js${sideRoot === "" ? "?library" : ""}`),
      );
    // Relative assets in the bundle resolve against the index URL. Without
    // the trailing slash they resolve one level too high.
    outer.get(studioPrefix, (c) => c.redirect(`${studioPrefix}/`));
    outer.get(`${studioPrefix}/`, host);
    outer.get(`${studioPrefix}/index.html`, host);
    const init = async (c: Context) => {
      const html = await readStudioIndex(dir, editorPrefix);
      return html === undefined ? c.notFound() : c.html(html, 200, EMBEDDABLE_STUDIO_HEADERS);
    };
    outer.get(`${studioPrefix}/init`, init);
    outer.get(`${studioPrefix}/init/`, init);
    outer.get(`${studioPrefix}/*`, (c) => {
      const tail = c.req.path.slice(studioPrefix.length);
      if (tail === "" || tail === "/") return host(c);
      return c.redirect(`${editorPrefix}${tail}${new URL(c.req.url).search}`, 302);
    });
    outer.get(editorPrefix, (c) => c.redirect(`${editorPrefix}/`));
    outer.use(`${editorPrefix}/*`, async (c, next) => {
      // Workaround: hono's serveStatic hangs on directories/misses; read
      // directly and fall through to the index fallback instead.
      const rel = c.req.path.slice(editorPrefix.length);
      const tail = rel.split("/").pop() ?? "";
      if (tail === "" || tail === "index.html" || !tail.includes(".")) return next();
      const file = await readStudioFile(dir, rel);
      if (file === undefined) return next();
      return c.body(file.body, 200, {
        "content-type": file.type,
        ...EMBEDDABLE_STUDIO_HEADERS,
      });
    });
    // Workaround: the middleware form never finalizes; read directly.
    // Invariant: relative `./assets/` refs must become mount-absolute or
    // nested routes resolve them against themselves.
    outer.get(`${editorPrefix}/*`, async (c) => {
      const html = await readStudioIndex(dir, editorPrefix);
      return html === undefined ? c.notFound() : c.html(html, 200, EMBEDDABLE_STUDIO_HEADERS);
    });
  }
  const workbenchPrefix = `${sideRoot}/workbench`;
  const store = options.workbench ?? createWorkbenchSnapshotStore();
  let compiling: Promise<void> | undefined;
  const ensureSnapshot = async (): Promise<void> => {
    if (!store.empty()) return;
    compiling ??= (async () => {
      store.publish(await compileProjectSnapshot(options.root));
    })().catch((error: unknown) => {
      compiling = undefined;
      throw error;
    });
    return compiling;
  };
  outer.all(`${workbenchPrefix}/issue`, (c) =>
    workbenchIssue(options.root, c.req.raw, `${workbenchPrefix}/issue`),
  );
  // Evidence is addressed by issue id only: the stored path is schema-checked,
  // and containment below keeps a hand-edited record from escaping the folder.
  outer.get(`${workbenchPrefix}/issue-image`, async (c) => {
    const id = c.req.query("id");
    if (!id) return c.notFound();
    const evidence = readIssues(options.root)
      .find((issue) => issue.id === id)
      ?.annotations.find((annotation) => annotation.evidence !== undefined)?.evidence;
    if (!evidence) return c.notFound();
    const { readFile } = process.getBuiltinModule("node:fs/promises");
    const { resolve, sep } = process.getBuiltinModule("node:path");
    const directory = resolve(options.root, ".spin", "evidence");
    const path = resolve(options.root, evidence.path);
    if (!path.startsWith(`${directory}${sep}`)) return c.notFound();
    try {
      return c.body((await readFile(path)) as Uint8Array<ArrayBuffer>, 200, {
        "content-type": "image/png",
        "cache-control": "no-store",
      });
    } catch {
      return c.notFound();
    }
  });
  outer.get(`${workbenchPrefix}/*`, async (c) => {
    const name = c.req.path.slice(workbenchPrefix.length + 1);
    const query = new URL(c.req.url).searchParams;
    if (name === "components.json") {
      const inventory = (await resolveProjectComponents(options.root)).map(({ tag, file }) => ({
        tag,
        file,
      }));
      return c.json(inventory, 200, { "cache-control": "no-store" });
    }
    if (workbenchDir !== undefined) {
      const file = await readStudioFile(workbenchDir, name);
      if (file !== undefined)
        return c.body(file.body, 200, {
          "content-type": file.type,
          "cache-control": "no-store",
        });
    }
    if (name.endsWith(".json") || name === "preview.css") {
      try {
        await ensureSnapshot();
      } catch (error) {
        return c.text(error instanceof Error ? error.message : String(error), 500, {
          "cache-control": "no-store",
        });
      }
    }
    const asset = store.get(name, query);
    if (asset === undefined) return c.notFound();
    return c.body(asset.body, 200, {
      "content-type": asset.type,
      "cache-control": "no-store",
    });
  });
  return outer;
}
