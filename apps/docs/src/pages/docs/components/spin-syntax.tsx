/**
 * .spin syntax: the component file format.
 */
import type { JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader } from "@docs/ui/page-header.tsx";
import spinSyntaxMd from "../../../content/spin-syntax.md?raw";
import { ui } from "@spinjs/spinnaret/runtime";

export default function ComponentSpinSyntax(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title=".spin syntax"
        lede="The component file format: setup script and reactive markup."
      />
      <Markdown text={spinSyntaxMd} />
    </main>
  );
}
