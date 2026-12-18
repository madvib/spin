import { A } from "@solidjs/router";
import { createSignal, For, Show, type JSX } from "solid-js";
import { CodeFrame } from "./code-frame.tsx";
import { ExamplePreview } from "../playground/example-preview.tsx";
import { subjectFilePath, subjectSource } from "../playground/jibe-playground.tsx";
import { FRAMEWORKS } from "../../examples/subjects.ts";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button, field } from "minimal-ui/primitives";

const ROOT_CLASS = ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] });
const COMPACT_HEADER_CLASS = ui({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "between",
  gap: tokens.spacing[2],
});
const ACTIONS_CLASS = ui({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: tokens.spacing[3],
});
const TOGGLE_CLASS = cx(
  button({ tone: "bare" }),
  ui({
    borderRadius: tokens.radius.md,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface_raised,
    paddingInline: tokens.spacing[2],
    paddingBlock: tokens.spacing[1],
    textStyle: "code",
    states: { hover: { borderColor: tokens.color.border_strong } },
  }),
);


const PLAYGROUND_LINK_CLASS = ui({
  color: tokens.color.primary,
  textDecorationLine: "none",
  states: { hover: { textDecorationLine: "underline" } },
});

export function PlaygroundEmbed(): JSX.Element {
  const [showCode, setShowCode] = createSignal(false);
  const [framework, setFramework] = createSignal<(typeof FRAMEWORKS)[number]>(FRAMEWORKS[0]);

  return (
    <div class={ROOT_CLASS}>
      <div class={COMPACT_HEADER_CLASS}>
        <select
          aria-label="Example framework"
          class={cx(field({ size: "sm" }), ui({ width: "auto" }))}
          onChange={(event) => setFramework(FRAMEWORKS[event.currentTarget.selectedIndex]!)}
        >
          <For each={FRAMEWORKS}>
            {(item) => <option value={item.id}>{item.label}</option>}
          </For>
        </select>
        <div class={ACTIONS_CLASS}>
          <button
            type="button"
            aria-expanded={showCode()}
            onClick={() => setShowCode((shown) => !shown)}
            class={TOGGLE_CLASS}
          >
            {showCode() ? "Hide source" : "Show source"}
          </button>
          <Show when={import.meta.env?.DEV}>
            <A href={`/playground?framework=${framework().id}`} class={PLAYGROUND_LINK_CLASS}>
              Open in Playground →
            </A>
          </Show>
        </div>
      </div>
      <ExamplePreview kind="module" url={`/examples/${framework().id}/index.js`} />
      <Show when={showCode()}>
        <CodeFrame
          verbatim
          code={subjectSource(framework().id, "styles")}
          lang={framework().lang}
          title={subjectFilePath(framework().id, "styles")}
        />
      </Show>
    </div>
  );
}
