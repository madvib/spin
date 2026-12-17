import { resolve } from "node:path";
import { Readable } from "node:stream";
import { build, type Plugin, type ViteDevServer } from "vite";
import solid from "vite-plugin-solid";
import { spin } from "@spinjs/dev/plugin";
import { kit } from "@spinjs/kit/design-system";
import { tokenAssets } from "./token-assets.ts";
import { resolveProjectComponents } from "../../../packages/server/src/project/components.ts";
import {
  WORKBENCH_ISSUE_PATH,
  WORKBENCH_ISSUE_LIMIT,
  workbenchIssue,
} from "../../../packages/server/src/project/workbench-issue.ts";

const studio = resolve(import.meta.dirname, "..");
const base = "/__spin/workbench/";
const inspectionModule = resolve(studio, "src/workbench/probe.ts");

export async function workbenchAssets(root: string) {
  const bundle = await build({
    root: studio,
    configFile: false,
    publicDir: false,
    logLevel: "error",
    resolve: { conditions: ["browser", "production", "module"] },
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    plugins: [
      spin.vite({
        studio: false,
        themes: kit().themes,
        content: {
          filesystem: [
            "src/workbench/**/*.{tsx,ts}",
            "spin/components/{inspect-tools,color-picker-inline}.spin",
          ],
        },
      }),
      solid(),
    ],
    build: {
      write: false,
      lib: {
        entry: resolve(studio, "src/workbench/entry.tsx"),
        formats: ["es"],
        fileName: () => "workbench.js",
        cssFileName: "workbench",
      },
    },
  });
  const files = new Map<string, { body: string; type: string }>();
  for (const result of [bundle].flat()) {
    if (!("output" in result)) continue;
    for (const entry of result.output) {
      files.set(
        base + entry.fileName,
        entry.type === "chunk"
          ? { body: entry.code, type: "text/javascript" }
          : {
              body:
                typeof entry.source === "string"
                  ? entry.source
                  : new TextDecoder().decode(entry.source),
              type: "text/css",
            },
      );
    }
  }
  const inventory = (await resolveProjectComponents(root)).map(({ tag, file }) => ({ tag, file }));
  files.set(base + "components.json", {
    body: JSON.stringify(inventory),
    type: "application/json",
  });
  const tokens = tokenAssets(inspectionModule);
  return {
    inspection: tokens.inspection,
    files,
    get(url: URL) {
      const file = files.get(url.pathname);
      if (file || !url.pathname.startsWith(base)) return file;
      return tokens.get(url.pathname.slice(base.length), url.searchParams);
    },
  };
}

export async function workbench(root: string, inbox = root) {
  const assets = await workbenchAssets(root);
  const host: Plugin = {
    name: "studio-workbench",
    transformIndexHtml() {
      return [
        { tag: "script", attrs: { type: "module", src: `${base}workbench.js` }, injectTo: "body" },
      ];
    },
  };
  return {
    inspection: assets.inspection,
    host,
    mount({ server, mountDefault }: { server: unknown; mountDefault(): void }) {
      mountDefault();
      (server as ViteDevServer).middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith(base)) return next();
        if (req.url === WORKBENCH_ISSUE_PATH) {
          if (req.method !== "POST" || !req.headers.host) {
            res.statusCode = 405;
            res.end();
            return;
          }
          if (Number(req.headers["content-length"]) > WORKBENCH_ISSUE_LIMIT) {
            res.statusCode = 413;
            res.end();
            return;
          }
          try {
            const init = {
              method: "POST",
              headers: req.headers as HeadersInit,
              body: Readable.toWeb(req) as unknown as ReadableStream<Uint8Array>,
              duplex: "half",
            } as const;
            const result = await workbenchIssue(
              inbox,
              new Request(`http://${req.headers.host}${WORKBENCH_ISSUE_PATH}`, init),
            );
            res.statusCode = result.status;
            result.headers.forEach((value, key) => res.setHeader(key, value));
            res.end(new Uint8Array(await result.arrayBuffer()));
          } catch (error) {
            next(error);
          }
          return;
        }
        const asset = assets.get(new URL(req.url, "http://localhost"));
        if (!asset) {
          res.statusCode = 404;
          res.end();
          return;
        }
        res.setHeader("Content-Type", asset.type);
        res.setHeader("Cache-Control", "no-store");
        res.end(asset.body);
      });
    },
  };
}
