import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ALL_DOCS_PAGES, pageTitle } from "../../src/shell/nav.ts";
import { buildCliMarkdown } from "./cli.ts";
import { buildGettingStartedMarkdown } from "./getting-started.ts";
import { buildLlmsTxt } from "./llms.ts";
import { buildStylingMarkdown } from "./styling.ts";
import { buildThemeMarkdown } from "./themes.ts";

export { buildLlmsTxt };

const DOCS_ROOT = resolve(import.meta.dirname, "../..");

const CONTENT_MD_FOR_ROUTE: Readonly<Record<string, string>> = {
  "/docs/getting-started/overview": "start.md",
  "/docs/getting-started/quickstart": "quickstart.md",
  "/docs/getting-started/design-systems": "design-systems.md",
  "/docs/getting-started/architecture": "architecture.md",
  "/docs/components/overview": "components.md",
  "/docs/components/spin-tutorial": "spin-tutorial.md",
  "/docs/components/spin-syntax": "spin-syntax.md",
  "/docs/components/machines": "machines.md",
  "/docs/components/actions": "actions.md",
  "/docs/components/element-api": "element-api.md",
  "/docs/tooling/lints": "lints.md",
  "/docs/tooling/mcp": "mcp.md",
};

export function buildMarkdownForRoute(routePath: string): string | undefined {
  const page = ALL_DOCS_PAGES.find((p) => p.href === routePath);
  if (!page) return undefined;

  const frontmatter = [
    "---",
    `title: ${JSON.stringify(pageTitle(page.title))}`,
    ...(page.summary ? [`description: ${JSON.stringify(page.summary)}`] : []),
    `url: ${JSON.stringify(page.href)}`,
    "---",
    "",
    `> Documentation Index: Fetch the complete documentation index at \`/llms.txt\`.`,
    "",
    `# ${page.title}`,
    "",
  ];

  const gettingStartedMd = buildGettingStartedMarkdown(routePath);
  if (gettingStartedMd !== undefined) {
    return [...frontmatter, page.summary ?? "", "", gettingStartedMd, ""].join("\n");
  }

  const themeMd = buildThemeMarkdown(routePath);
  if (themeMd !== undefined) {
    return [...frontmatter, page.summary ?? "", "", themeMd, ""].join("\n");
  }

  const stylingMd = buildStylingMarkdown(routePath);
  if (stylingMd !== undefined) {
    return [...frontmatter, page.summary ?? "", "", stylingMd, ""].join("\n");
  }

  if (routePath === "/docs/tooling/cli") {
    return [...frontmatter, page.summary ?? "", "", buildCliMarkdown(), ""].join("\n");
  }

  const mdFile = CONTENT_MD_FOR_ROUTE[routePath];
  if (mdFile) {
    const full = resolve(DOCS_ROOT, "src/content", mdFile);
    if (existsSync(full)) {
      const body = readFileSync(full, "utf8")
        .replace(/<!--[\s\S]*?-->/g, "")
        .trim();
      return [...frontmatter, body, ""].join("\n");
    }
  }

  return [
    ...frontmatter,
    page.summary ?? "",
    "",
    `Category: **${page.groupLabel}**`,
    "",
  ].join("\n");
}
