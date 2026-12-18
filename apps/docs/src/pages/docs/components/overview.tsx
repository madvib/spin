import type { JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader } from "@docs/ui/page-header.tsx";
import componentsMd from "../../../content/components.md?raw";
import { ui } from "@spinjs/spinnaret/runtime";

export default function AuthoringComponents(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Components"
        lede="How interactive components work and what you own when you copy one."
      />
      <Markdown text={componentsMd} />
    </main>
  );
}
