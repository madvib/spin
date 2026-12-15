/** Playground embed: compact preview on docs pages, full embed elsewhere. */
import { A } from "@solidjs/router";
import { createSignal, Show } from "solid-js";
import type { JSX } from "solid-js";
import { CodeFrame } from "./code-frame.tsx";
import { ExamplePreview } from "../playground/example-preview.tsx";
import {
  SpinEmbed,
  subjectFilePath,
  subjectSource,
  type PlaygroundFramework,
} from "../playground/jibe-playground.tsx";
import type { Subject } from "../../examples/subjects.ts";
import { cx, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";

export interface PlaygroundRecipe {
  readonly id: string;
  readonly title: string;
  readonly subject: Subject;
}

const ROOT_CLASS = ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] });
const COMPACT_HEADER_CLASS = ui({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "between",
  gap: tokens.spacing[2],
});
const TITLE_CLASS = ui({ textStyle: "caption", color: tokens.color.text_muted });
const ACTIONS_CLASS = ui({ display: "flex", alignItems: "center", gap: tokens.spacing[3] });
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
const EMBED_HEIGHT_CLASS = ui({ height: rem(26) });
const PREVIEW_HEIGHT_CLASS = ui({ height: rem(22) });

const DEFAULT_RECIPE: PlaygroundRecipe = {
  id: "elements-form",
  title: "Primitives: Invite Form",
  subject: "fieldset",
};

export const PLAYGROUND_RECIPES: readonly PlaygroundRecipe[] = [
  DEFAULT_RECIPE,
  {
    id: "utilities-layout",
    title: "Brand Tokens",
    subject: "tokens",
  },
  {
    id: "themes-dual-mode",
    title: "Dialog & Interaction",
    subject: "dialog",
  },
];

export function PlaygroundEmbed(props: {
  readonly exampleId?: string;
  readonly title?: string;
  readonly compact?: boolean;
  readonly framework?: PlaygroundFramework;
  readonly height?: string;
}): JSX.Element {
  const [showCode, setShowCode] = createSignal(false);
  const recipe = () => PLAYGROUND_RECIPES.find((r) => r.id === props.exampleId) ?? DEFAULT_RECIPE;

  return (
    <div class={ROOT_CLASS}>
      <Show
        when={props.compact}
        fallback={
          <SpinEmbed
            files={{}}
            framework={props.framework ?? "solid"}
            subject={recipe().subject}
            activeFile={subjectFilePath(props.framework ?? "solid", recipe().subject)}
            chrome="studio"
            view="split"
            height={props.height ?? EMBED_HEIGHT_CLASS}
          />
        }
      >
        <div class={COMPACT_HEADER_CLASS}>
          <span class={TITLE_CLASS}>{props.title ?? recipe().title}</span>
          <div class={ACTIONS_CLASS}>
            <button
              type="button"
              onClick={() => setShowCode((v) => !v)}
              class={TOGGLE_CLASS}
            >
              {showCode() ? "Hide source" : "Show source"}
            </button>
            <A href="/playground" class={PLAYGROUND_LINK_CLASS}>
              Open in Playground →
            </A>
          </div>
        </div>
        <ExamplePreview
          kind="module"
          url={`/examples/${props.framework ?? "solid"}/index.js`}
          subject={recipe().subject}
          height={props.height ?? PREVIEW_HEIGHT_CLASS}
        />
        <Show when={showCode()}>
          <CodeFrame
            code={subjectSource(props.framework ?? "solid", recipe().subject)}
            lang={props.framework === "vue" ? "vue" : props.framework === "svelte" ? "svelte" : props.framework === "vanilla" ? "ts" : "tsx"}
            title="Source"
          />
        </Show>
      </Show>
    </div>
  );
}
