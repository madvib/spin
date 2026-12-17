/**
 * Actions: reusable DOM behavior with an element-scoped lifecycle.
 */
import type { JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader } from "@docs/ui/page-header.tsx";
import actionsMd from "../../../content/actions.md?raw";
import { ui } from "@spinjs/spinnaret/runtime";

export default function ComponentActions(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Actions"
        lede="Run code when an element appears, update it as data changes, and clean up when it leaves."
      />
      <Markdown text={actionsMd} />
    </main>
  );
}
