/**
 * The spin daemon: the standalone entry for consumers without a bundler.
 * Invariant: loopback by default — the daemon writes to disk, so a public
 * bind is an explicit decision, never the default. No CORS/discovery/port
 * negotiation: the client dials a relative `/__spin/rpc`.
 */

import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

/** A daemon pointed at a project: its root, which it never leaves. */
export interface DaemonOptions {
  /** The project root. All theme reads and writes resolve under it. */
  readonly root: string;
  /** Address to bind; defaults to loopback (see file invariant). */
  readonly hostname?: string;
}

/** A started daemon: its app, its address, and how to stop it. */
export interface Daemon {
  /** The RPC URL, including the port that was actually bound. */
  readonly url: string;
  /** Stop serving. */
  close(): void;
}

/** Bun's serve handle, when the daemon runs under Bun. */
interface BunServer {
  readonly port: number;
  stop(): void;
}

/** The Node request body, collected before the fetch-style app sees it. */
async function bodyOf(request: IncomingMessage): Promise<Buffer | undefined> {
  const parts: Buffer[] = [];
  for await (const part of request) parts.push(Buffer.from(part as Uint8Array));
  return parts.length === 0 ? undefined : Buffer.concat(parts);
}

/** Serve one Node request through the fetch-style app: collect body, call `fetch`, write back. */
async function serveNode(
  app: { fetch(request: Request): Response | Promise<Response> },
  bind: { port: number },
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  const abort = new AbortController();
  response.on("close", () => {
    if (!response.writableEnded) abort.abort();
  });
  try {
    const host = request.headers.host ?? `localhost:${bind.port}`;
    const body = await bodyOf(request);
    const headers: [string, string][] = [];
    for (const [name, value] of Object.entries(request.headers)) {
      if (value === undefined) continue;
      headers.push([name, Array.isArray(value) ? value.join(", ") : value]);
    }
    const bytes = body === undefined ? undefined : new Uint8Array(body);
    const outgoing = new Request(new URL(request.url ?? "/", `http://${host}`), {
      method: request.method ?? "GET",
      headers,
      signal: abort.signal,
      ...(bytes === undefined ? {} : { body: bytes }),
    });
    const result = await app.fetch(outgoing);
    if (response.destroyed) return;
    response.statusCode = result.status;
    result.headers.forEach((value, name) => response.setHeader(name, value));
    if (result.body === null) {
      response.end();
      return;
    }
    const reader = result.body.getReader();
    let closed = false;
    response.on("close", () => {
      if (closed) return;
      closed = true;
      abort.abort();
      void reader.cancel().catch(() => {});
    });
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done || closed || response.destroyed) break;
        if (value !== undefined && !response.write(Buffer.from(value))) {
          // Backpressure: wait for the socket to drain.
          await new Promise<void>((resolve) => response.once("drain", resolve));
        }
      }
    } finally {
      closed = true;
      if (!response.writableEnded && !response.destroyed) response.end();
    }
  } catch (error: unknown) {
    if (response.destroyed || response.writableEnded) return;
    if (response.headersSent) {
      response.destroy();
      return;
    }
    response.statusCode = 500;
    response.end(error instanceof Error ? error.message : String(error));
  }
}

/** The app the daemon serves: anything with a fetch entry. */
export interface ServableApp {
  fetch(request: Request): Response | Promise<Response>;
}

/** Loopback by default: the daemon writes to disk (see file invariant). */
const DEFAULT_DAEMON_HOSTNAME = "127.0.0.1";
/** Single source for the default port; `serve.ts` defers to it. */
const DEFAULT_DAEMON_PORT = 7463;

/**
 * Start the daemon. Invariant: bind before advertising — with `port: 0` the
 * OS picks the port, and the advertised number must be the bound one.
 */
export async function startDaemon(
  options: DaemonOptions & { readonly port?: number; readonly app: ServableApp },
): Promise<Daemon> {
  const app = options.app;
  const hostname = options.hostname ?? DEFAULT_DAEMON_HOSTNAME;
  const port = options.port ?? DEFAULT_DAEMON_PORT;
  const bun = (globalThis as { Bun?: { serve?: (options: {
    hostname: string;
    port: number;
    fetch: (request: Request) => Response | Promise<Response>;
  }) => BunServer } }).Bun;
  if (bun?.serve !== undefined) {
    const server = bun.serve({
      hostname,
      port,
      fetch: (request) => app.fetch(request),
    });
    let bunClosed = false;
    return {
      url: `http://localhost:${server.port}/rpc`,
      close() {
        if (bunClosed) return;
        bunClosed = true;
        server.stop();
      },
    };
  }
  const server = createServer((request, response) => {
    void serveNode(app, { port }, request, response);
  });
  await new Promise<void>((resolve, reject) => {
    const onError = (error: Error) => reject(error);
    server.once("error", onError);
    server.listen(port, hostname, () => {
      server.removeListener("error", onError);
      resolve();
    });
  });
  const address = server.address();
  const bound = typeof address === "object" && address !== null
    ? address.port
    : port;
  let nodeClosed = false;
  return {
    url: `http://localhost:${bound}/rpc`,
    close() {
      if (nodeClosed) return;
      nodeClosed = true;
      server.closeAllConnections();
      server.close();
    },
  };
}
