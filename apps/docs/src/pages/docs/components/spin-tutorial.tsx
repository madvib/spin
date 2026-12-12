/**
 * Spin tutorial: one working .spin component, end to end.
 */
import type { JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader } from "@docs/ui/page-header.tsx";
import tutorialMd from "../../../content/spin-tutorial.md?raw";
import { ui } from "@spinjs/spinnaret/runtime";

export default function SpinTutorial(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Write a .spin component"
        lede="Create a tabs component, render it in React, and change its state."
      />
      <Markdown text={tutorialMd} />
    </main>
  );
}
