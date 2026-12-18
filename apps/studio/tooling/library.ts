import { build } from "esbuild";
import { spin } from "@spinjs/dev/plugin";
import { workbenchAssets } from "./workbench.ts";
import {
  WORKBENCH_ISSUE_LIMIT,
  WORKBENCH_ISSUE_PATH,
  workbenchIssue,
} from "../../../packages/server/src/project/workbench-issue.ts";

const assets = await workbenchAssets(process.cwd());
const { outputFiles } = await build({
  entryPoints: { project: "/__spin/preview-entry.ts" },
  plugins: [
    spin.esbuild({
      inspection: assets.inspection,
      content: { filesystem: assets.inspection.module ? [assets.inspection.module] : [] },
    }),
  ],
  format: "esm",
  bundle: true,
  write: false,
  outdir: "dist",
});
for (const file of outputFiles) {
  const name = file.path.slice(file.path.lastIndexOf("/"));
  assets.files.set(name, {
    type: name.endsWith(".css") ? "text/css" : "text/javascript",
    body: file.text,
  });
}
const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  maxRequestBodySize: WORKBENCH_ISSUE_LIMIT,
  fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (path === WORKBENCH_ISSUE_PATH) return workbenchIssue(process.cwd(), request);
    const asset = assets.get(url);
    if (asset)
      return new Response(asset.body, {
        headers: { "content-type": asset.type, "cache-control": "no-store" },
      });
    if (path !== "/" && path !== "/__spin/preview/") return new Response(null, { status: 404 });
    const preview = path !== "/";
    const script = preview ? "/project.js" : "/__spin/workbench/workbench.js?library";
    return new Response(
      `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Spin · Project library</title>
  ${preview ? '<link rel="stylesheet" href="/project.css">' : ""}
</head>
<body><main id="stage"></main><script type="module" src="${script}"></script></body>
</html>`,
      { headers: { "content-type": "text/html" } },
    );
  },
});
console.log(server.url.href);
