import type { Connect, Plugin } from "vite";
import { ALL_DOCS_PAGES } from "../../src/shell/nav.ts";
import { buildLlmsTxt, buildMarkdownForRoute } from "../markdown/index.ts";

const AGENT_CONTENT_SIGNAL = "ai-train=yes, search=yes, ai-input=yes";

function searchIndex(emit?: (fileName: string, source: string) => void): string {
  const bodies: Record<string, string> = {};
  for (const { href } of ALL_DOCS_PAGES) {
    const md = buildMarkdownForRoute(href);
    if (md === undefined) continue;
    emit?.(`${href.slice(1)}.md`, md);
    bodies[href] = md.replace(/^---\n[\s\S]*?\n---\n/, "").toLowerCase();
  }
  return JSON.stringify(bodies);
}

const markdownMiddleware: Connect.NextHandleFunction = (req, res, next) => {
  const rawUrl = (req.url ?? "").split("?")[0] ?? "";
  if (rawUrl === "/search.json") {
    res.setHeader("content-type", "application/json; charset=utf-8");
    res.end(searchIndex());
    return;
  }
  if (rawUrl === "/llms.txt") {
    res.setHeader("content-type", "text/markdown; charset=utf-8");
    res.setHeader("vary", "Accept");
    res.setHeader("content-signal", AGENT_CONTENT_SIGNAL);
    res.end(buildLlmsTxt());
    return;
  }

  const accept = req.headers["accept"] ?? "";
  const isMdSuffix = rawUrl.endsWith(".md") && rawUrl.startsWith("/docs/");
  const wantsMarkdown =
    isMdSuffix ||
    (rawUrl.startsWith("/docs/") && accept.includes("text/markdown"));
  if (!wantsMarkdown) return next();

  const routePath = isMdSuffix
    ? rawUrl.slice(0, -".md".length)
    : rawUrl.replace(/\/$/, "");
  const md = buildMarkdownForRoute(routePath);
  if (md === undefined) return next();

  res.setHeader("content-type", "text/markdown; charset=utf-8");
  res.setHeader("vary", "Accept");
  res.setHeader("content-signal", AGENT_CONTENT_SIGNAL);
  res.end(md);
};

export function markdownForAgents(): Plugin {
  return {
    name: "spin:markdown-for-agents",
    configureServer(server) {
      server.middlewares.use(markdownMiddleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(markdownMiddleware);
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "llms.txt",
        source: buildLlmsTxt(),
      });
      const source = searchIndex((fileName, source) => this.emitFile({ type: "asset", fileName, source }));
      this.emitFile({ type: "asset", fileName: "search.json", source });
    },
  };
}
