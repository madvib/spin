import { For, Show, type JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { icon } from "minimal-ui/icons";
import { button, card, field, label } from "minimal-ui/primitives";
import { tokens } from "minimal-ui/tokens";
import { usingPrimitivesGuide } from "./using-primitives-guide.ts";

const PREVIEW_FRAME = ui({
  marginBlock: tokens.spacing[4],
  padding: tokens.spacing[4],
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
});
const PREVIEW_FORM = card({ padding: "compact" });
const FIELD_STACK = ui({
  display: "grid",
  gap: tokens.spacing[4],
  maxWidth: tokens.prose.measure,
});
const ERROR_TEXT = ui({
  color: tokens.color.semantic.error,
  textStyle: "caption",
});
const LAYOUT_FRAME = ui({
  display: "grid",
  justifyItems: "start",
  gap: tokens.spacing[2],
  marginBlock: tokens.spacing[4],
  padding: tokens.spacing[4],
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
});
const CAPTION_TEXT = ui({
  textStyle: "caption",
  color: tokens.color.text_muted,
});

function PanelPreview(): JSX.Element {
  return (
    <div role="group" aria-label="Primitive panel preview" class={PREVIEW_FRAME}>
      <form class={PREVIEW_FORM.root}>
        <span class={PREVIEW_FORM.title}>Profile</span>
        <label class={label()}>
          <span>Display name</span>
          <input type="text" class={field()} value="Ada Lovelace" />
        </label>
        <div class={PREVIEW_FORM.footer}>
          <button type="button" class={button({ tone: "primary" })}>
            Save changes
          </button>
          <button type="button" class={button({ tone: "secondary" })}>
            Cancel
          </button>
          <button
            type="button"
            class={button({ tone: "ghost", size: "sm" })}
            aria-label="Refresh"
          >
            <span class={icon("refresh", { size: "sm" })} aria-hidden="true" />
          </button>
        </div>
      </form>
    </div>
  );
}

function FieldStatePreview(): JSX.Element {
  return (
    <div role="group" aria-label="Field state preview" class={PREVIEW_FRAME}>
      <div class={FIELD_STACK}>
        <label class={label()}>
          <span>Email</span>
          <input
            type="email"
            class={field()}
            value="not-an-address"
            aria-invalid="true"
            aria-describedby="email-error"
          />
          <small id="email-error" class={ERROR_TEXT}>
            Enter a complete email address.
          </small>
        </label>
        <label class={label()}>
          <span>Version</span>
          <input type="text" class={field()} value="v4.12.0" disabled />
        </label>
      </div>
    </div>
  );
}

function LayoutPreview(): JSX.Element {
  return (
    <div role="group" aria-label="Primitive layout preview" class={LAYOUT_FRAME}>
      <span class={CAPTION_TEXT}>Form section</span>
      <button
        type="button"
        class={cx(
          button({ tone: "primary" }),
          ui({ marginTop: tokens.spacing[4] }),
        )}
      >
        Save changes
      </button>
    </div>
  );
}

export default function PrimitivesUsing(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Using primitives"
        lede="Write native markup, choose a primitive’s options, and leave states to the element."
      />
      <For each={usingPrimitivesGuide}>
        {(section) => (
          <Section id={section.id} title={section.title}>
            <Markdown text={section.text} />
            <Show when={section.id === "tags"}>
              <PanelPreview />
            </Show>
            <Show when={section.id === "variants"}>
              <FieldStatePreview />
            </Show>
            <Show when={section.id === "layout"}>
              <LayoutPreview />
            </Show>
          </Section>
        )}
      </For>
    </main>
  );
}
