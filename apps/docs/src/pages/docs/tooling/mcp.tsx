/**
 * MCP & coding agents: `.mcp.json` setup, skill install, tools, and resources.
 */
import type { JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader } from "@docs/ui/page-header.tsx";
import mcpMd from "../../../content/mcp.md?raw";
import { ui } from "@spinjs/spinnaret/runtime";

export default function Mcp(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="MCP & coding agents"
        lede="Setup, skill install, and the tools and resources an agent can call."
      />
      <Markdown text={mcpMd} />
    </main>
  );
}
