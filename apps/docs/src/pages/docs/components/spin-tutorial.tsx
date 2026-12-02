/**
 * Spin tutorial: one working .spin component, end to end.
 */
import type { JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader } from "../../../ui/index.ts";
import tutorialMd from "../../../content/spin-tutorial.md?raw";

export default function SpinTutorial(): JSX.Element {
  return (
    <main class="flex flex-col">
      <PageHeader
        title="Write a .spin component"
        lede="Create a tabs component, render it in React, and change its state."
      />
      <Markdown text={tutorialMd} />
    </main>
  );
}
