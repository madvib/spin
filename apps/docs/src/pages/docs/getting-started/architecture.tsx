import type { JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader } from "@docs/ui/page-header.tsx";
import architecture from "../../../content/architecture.md?raw";
import { ui } from "@spinjs/spinnaret/runtime";

export default function Architecture(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader title="How Spin Works" lede="Follow a button from the theme you edit to the page your customer sees." />
      <Markdown text={architecture} />
    </main>
  );
}
