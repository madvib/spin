/**
 * Inline and full-page Playground embed wrapper:
 * - On `/docs/*` pages (`compact`): renders `<ExamplePreview>` immediately with
 *   an "Edit in Jibe" button that mounts `<SpinEmbed>` (`createJibeEmbed`) in place.
 * - On `/playground`: mounts `<SpinEmbed>` directly.
 */
import { A } from "@solidjs/router";
import { createSignal, Show } from "solid-js";
import type { JSX } from "solid-js";
import { CodeFrame } from "./code-frame.tsx";
import { ExamplePreview } from "../playground/example-preview.tsx";
import {
  activeFileForFramework,
  SpinEmbed,
  type PlaygroundFramework,
} from "../playground/jibe-playground.tsx";
import { SUBJECT_HTML, type Subject } from "../../examples/shared.ts";
import { cx, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { button } from "spin/primitives";

export interface PlaygroundRecipe {
  readonly id: string;
  readonly title: string;
  readonly subject: Subject;
}

export const PLAYGROUND_RECIPES: readonly PlaygroundRecipe[] = [
  {
    id: "elements-form",
    title: "Invite Form",
    subject: "fieldset",
  },
  {
    id: "utilities-layout",
    title: "Theme Token Inspector",
    subject: "tokens",
  },
  {
    id: "themes-dual-mode",
    title: "Dialog & Form Actions",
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
  const recipe = () =>
    PLAYGROUND_RECIPES.find((r) => r.id === props.exampleId) ?? PLAYGROUND_RECIPES[0]!;

  return (
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
      <Show
        when={props.compact}
        fallback={
          <SpinEmbed
            files={{}}
            framework={props.framework ?? "solid"}
            subject={recipe().subject}
            activeFile={activeFileForFramework(props.framework ?? "solid")}
            chrome="studio"
            view="split"
            height={props.height ?? ui({ height: rem(26) })}
          />
        }
      >
        <div
          class={ui({
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "between",
            gap: tokens.spacing[2],
          })}
        >
          <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
            {props.title ?? recipe().title}
          </span>
          <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[3] })}>
            <button
              type="button"
              onClick={() => setShowCode((v) => !v)}
              class={cx(
                button({ tone: "bare" }),
                ui({
                  cursor: "pointer",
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
              )}
            >
              {showCode() ? "Hide markup" : "Show markup"}
            </button>
            <A
              href="/playground"
              class={ui({
                color: tokens.color.primary,
                textDecorationLine: "none",
                states: { hover: { textDecorationLine: "underline" } },
              })}
            >
              Open in Playground →
            </A>
          </div>
        </div>
        <ExamplePreview
          kind="module"
          url={`/examples/${props.framework ?? "solid"}/index.js`}
          subject={recipe().subject}
          height={props.height ?? ui({ height: rem(22) })}
        />
        <Show when={showCode()}>
          <CodeFrame code={SUBJECT_HTML[recipe().subject].trim()} lang="html" title="Markup" />
        </Show>
      </Show>
    </div>
  );
}
