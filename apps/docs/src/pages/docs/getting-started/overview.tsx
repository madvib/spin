import type { JSX } from "solid-js";
import { ui } from "@spinjs/spinnaret/runtime";
import { PageHeader } from "@docs/ui/page-header.tsx";
import { Markdown } from "../../../markdown/markdown.tsx";
import { WHY_SPIN } from "../../../shell/nav.ts";
import startMd from "../../../content/start.md?raw";

export default function GettingStartedOverview(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader title={WHY_SPIN.title} lede={WHY_SPIN.summary} />
      <Markdown text={startMd} />
    </main>
  );
}
