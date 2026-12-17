import { For, Show, type JSX } from "solid-js";
import { theme } from "@spinjs/kit";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { colorGuide } from "./color-guide.ts";

function SuccessPairs(): JSX.Element {
  return (
    <div
      class={ui({
        display: "grid",
        gridTemplateColumns: { sm: 2 },
        gap: tokens.spacing[3],
        marginBlock: tokens.spacing[4],
      })}
    >
      <For each={["light", "dark"]}>
        {(mode) => (
          <figure
            aria-label={`Success in ${mode} mode`}
            data-theme={theme()}
            data-mode={mode}
            class={ui({
              display: "grid",
              gap: tokens.spacing[4],
              padding: tokens.spacing[4],
              borderRadius: tokens.radius.lg,
              borderWidth: tokens.border.width,
              borderStyle: "solid",
              borderColor: tokens.color.border,
              backgroundColor: tokens.color.surface,
              color: tokens.color.text,
            })}
          >
            <figcaption class={ui({ textStyle: "overline" })}>
              {mode === "light" ? "Light mode" : "Dark mode"}
            </figcaption>
            <span class={ui({ color: tokens.color.semantic.success, textStyle: "body-emphasized" })}>
              Reservation confirmed
            </span>
            <span
              class={ui({
                backgroundColor: tokens.color.semantic.success,
                color: tokens.color.on_semantic_success,
                textStyle: "body-emphasized",
                padding: tokens.spacing[3],
                borderRadius: tokens.radius.md,
              })}
            >
              Reservation confirmed
            </span>
          </figure>
        )}
      </For>
    </div>
  );
}

export default function ThemesPalettes(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Colors"
        lede="Choose color roles and check that text stays readable as the palette changes."
      />
      <For each={colorGuide}>
        {(section) => (
          <Section id={section.id} title={section.title}>
            <Markdown text={section.text} />
            <Show when={section.id === "pairs"}>
              <SuccessPairs />
            </Show>
          </Section>
        )}
      </For>
    </main>
  );
}
