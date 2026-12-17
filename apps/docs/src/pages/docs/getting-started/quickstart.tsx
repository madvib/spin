import type { JSX } from "solid-js";
import { PageHeader } from "@docs/ui/page-header.tsx";
import { Markdown } from "../../../markdown/markdown.tsx";
import quickstartMd from "../../../content/quickstart.md?raw";
import { ui } from "@spinjs/spinnaret/runtime";
import { checkbox, label } from "minimal-ui/primitives";
import { tokens } from "minimal-ui/tokens";

export default function Quickstart(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Quickstart"
        lede="Check “Email me a receipt,” then switch palettes in Appearance settings. The color changes, but your choice stays put. Now build the same setting in your app."
      />
      <div class={ui({ marginBottom: tokens.spacing[6] })}>
        <label class={label()}>
          <input type="checkbox" name="receipt" class={checkbox()} />
          Email me a receipt
        </label>
      </div>
      <Markdown text={quickstartMd} />
    </main>
  );
}
