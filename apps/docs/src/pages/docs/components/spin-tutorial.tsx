/**
 * Spin tutorial: one working .spin component, end to end.
 */
import type { JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader } from "@docs/ui/page-header.tsx";
import tutorialMd from "../../../content/spin-tutorial.md?raw";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";

const PREVIEW_FRAME = ui({
  marginBlock: tokens.spacing[5],
  padding: tokens.spacing[6],
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
});
const PREVIEW_CAPTION = ui({
  display: "block",
  marginBottom: tokens.spacing[4],
  textStyle: "overline",
  color: tokens.color.text_muted,
});

export default function SpinTutorial(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Write a .spin component"
        lede="Build a tabbed box-office board, compile it to a custom element, and render it in your app."
      />
      <div
        role="group"
        aria-label="Box office component preview"
        class={PREVIEW_FRAME}
      >
        <span class={PREVIEW_CAPTION}>The finished component</span>
        <docs-box-office />
      </div>
      <Markdown text={tutorialMd} />
    </main>
  );
}
