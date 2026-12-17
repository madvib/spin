import type { JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader } from "@docs/ui/page-header.tsx";
import designSystemsMd from "../../../content/design-systems.md?raw";
import { ui } from "@spinjs/spinnaret/runtime";

export default function DesignSystems(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Your design system"
        lede="Your design system defines the tokens, icons, and components available to your apps and coding agents."
      />
      <Markdown text={designSystemsMd} />
    </main>
  );
}
