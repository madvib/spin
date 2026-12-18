import type { JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader } from "@docs/ui/page-header.tsx";
import mcpMd from "../../../content/mcp.md?raw";
import { ui } from "@spinjs/spinnaret/runtime";

export default function Mcp(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Working with agents"
        lede="Show your agent where an interaction breaks and let it look up the controls, tokens, and examples in your design system."
      />
      <Markdown text={mcpMd} />
    </main>
  );
}
