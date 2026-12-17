import type { JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader } from "@docs/ui/page-header.tsx";
import architecture from "../../../content/architecture.md?raw";
import { ui } from "@spinjs/spinnaret/runtime";

export default function Architecture(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader title="How Spin Works" lede="Follow a design decision from the theme through the build to the browser." />
      <Markdown text={architecture} />
    </main>
  );
}
