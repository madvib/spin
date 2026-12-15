/** @spinjs/api — transport only: mounts module-owned routers, builds clients. */

import { RPCLink } from "@orpc/client/fetch";
import { createORPCClient } from "@orpc/client";
import { RPCHandler } from "@orpc/server/fetch";
import { Hono } from "hono";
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
import { OVERLAY_SCRIPT } from "@spinjs/server";
import { themeRouter } from "@spinjs/theme";
import { installNativeOxcParser } from "@spinjs/spinnaret/node-parser";
import { presetRouter } from "./preset-contract.ts";
import { previewRouter } from "./preview-procedures.ts";
import { findingsRouter } from "./findings-procedures.ts";
import { componentsRouter } from "./components-procedures.ts";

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
}

/** Mount on a dev server (`mountSpinApp(root)`); same origin, so no CORS. */
export function mountSpinApp(
  root: string,
  options?: { studioDir?: string; base?: `/${string}` },
): (host: { server: unknown; root: string }) => void {
  const resolveRoot = (fallback: string): string => root || fallback;
  return ({ server, root: fallback }) => {
    const base = options?.base ?? DEFAULT_BASE;
    const sideRoot = base.replace(/\/rpc$/, "");
    const app = createSpinApp({
      root: resolveRoot(fallback),
      base,
      ...(options?.studioDir === undefined ? {} : { studioDir: options.studioDir }),
    });
    const middlewares = (server as MiddlewareHost).middlewares;
    middlewares.use((req, res, next) => {
      const url = req.url ?? "/";
      const pathname = new URL(url, "http://localhost").pathname;
      if (pathname !== sideRoot && !pathname.startsWith(`${sideRoot}/`)) return next();
      void (async () => {
        const parts: BlobPart[] = [];
        for await (const chunk of req) parts.push(chunk as BlobPart);
        const request = new Request(new URL(url, "http://localhost"), {
          method: req.method ?? "GET",
          headers: req.headers as unknown as HeadersInit,
          ...(req.method !== "GET" && req.method !== "HEAD" && parts.length > 0
            ? { body: new Blob(parts) }
            : {}),
        });
        const response = await app.fetch(request);
        res.statusCode = response.status;
        response.headers.forEach((value: string, name: string) => res.setHeader(name, value));
        res.end(new Uint8Array(await response.arrayBuffer()));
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
};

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
    });
    return matched ? response : c.notFound();
  });
  // Everything beside the procedures lives on the outer app, because
  // `basePath` prefixes every route of the inner one: the badge and the
  // studio bundle sit next to the RPC mount, not under it.
  const outer = new Hono();
  outer.route(base, app);
  const sideRoot = base.replace(/\/rpc$/, "");
  outer.get(`${sideRoot}/overlay.js`, (c) =>
    c.body(OVERLAY_SCRIPT, 200, { "content-type": "text/javascript" }),
  );
  const studioDir = options.studioDir ?? defaultStudioDir();
  if (studioDir !== undefined) {
    const dir = studioDir;
    const prefix = `${sideRoot}/studio`;
    // Relative assets in the bundle resolve against the index URL. Without
    // the trailing slash they resolve one level too high.
    outer.get(prefix, (c) => c.redirect(`${prefix}/`));
    outer.use(`${prefix}/*`, async (c, next) => {
      // Workaround: hono's serveStatic hangs on directories/misses; read
      // directly and fall through to the index fallback instead.
      const tail = c.req.path.split("/").pop() ?? "";
      if (tail === "" || !tail.includes(".")) return next();
      // Lazy node imports: static ones would pull builtins into every bundle of this entry.
      const { readFile, stat } = await import("node:fs/promises");
      const { join } = await import("node:path");
      const rel = c.req.path.replace(prefix, "");
      try {
        const probe = await stat(join(dir, rel));
        if (!probe.isFile()) return next();
        const body = await readFile(join(dir, rel));
        const mime = STUDIO_MIME[rel.slice(rel.lastIndexOf("."))] ?? "application/octet-stream";
        return c.body(body, 200, {
          "content-type": mime,
          ...EMBEDDABLE_STUDIO_HEADERS,
        });
      } catch {
        return next();
      }
    });
    // Workaround: the middleware form never finalizes; read directly.
    // Invariant: relative `./assets/` refs must become mount-absolute or
    // nested routes resolve them against themselves.
    outer.get(`${prefix}/*`, async (c) => {
      const { readFile } = await import("node:fs/promises");
      const { join } = await import("node:path");
      try {
        const html = await readFile(join(dir, "index.html"), "utf8");
        return c.html(
          html.replaceAll("./assets/", `${prefix}/assets/`),
          200,
          EMBEDDABLE_STUDIO_HEADERS,
        );
      } catch {
        return c.notFound();
      }
    });
  }
  return outer;
}
