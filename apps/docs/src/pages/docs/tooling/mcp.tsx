/**
 * MCP & coding agents: connect agents to the project's real contracts.
 */
import type { JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader, PropList, Section, type PropEntry } from "../../../ui/index.ts";
import mcpMd from "../../../content/mcp.md?raw";

const TOOL_ITEMS: readonly PropEntry[] = [
  {
    name: "component",
    badge: "list · contract · examples · copy · diff · update",
    description:
      "List primitives and machines, read their contracts and examples, copy into the project, and maintain copied CSS primitives.",
  },
  {
    name: "utility",
    badge: "catalog",
    description:
      "List the utility classes the selected theme can produce, grouped by reader intent.",
  },
  {
    name: "icon",
    badge: "search · body",
    description:
      "Search the installed icon collections and fetch a glyph's inline SVG body.",
  },
  {
    name: "findings",
    badge: "list · fix · corpus · order · shortcut",
    description:
      "List and fix lint findings, inspect repeated classes, order class lists, and declare project shortcuts.",
  },
  {
    name: "issues",
    badge: "list · create · resolve · reopen",
    description:
      "Work through annotated UI issues stored in .spin/issues.json.",
  },
  {
    name: "brand_draft",
    badge: "Studio only",
    description:
      "Stage token, palette, or typography changes in Studio's in-memory overlay for human review and save.",
  },
];

const RESOURCES: readonly PropEntry[] = [
  {
    name: "spin://project",
    badge: "read",
    description: "The project summary, integration, and wiring.",
  },
  {
    name: "spin://themes/{name}",
    badge: "read",
    description: "One theme as DTCG JSON.",
  },
  {
    name: "spin://findings",
    badge: "read",
    description: "The current project findings.",
  },
  {
    name: "spin://issues",
    badge: "read",
    description: "The annotated UI issue inbox.",
  },
];

export default function Mcp(): JSX.Element {
  return (
    <main class="flex flex-col">
      <PageHeader
        title="MCP & coding agents"
        lede="Connect coding agents to the project's real contracts."
      />
      <Markdown text={mcpMd} />
      <Section id="tools" title="Tools">
        <PropList items={TOOL_ITEMS} />
      </Section>
      <Section id="resources" title="Resources">
        <PropList items={RESOURCES} />
      </Section>
    </main>
  );
}
