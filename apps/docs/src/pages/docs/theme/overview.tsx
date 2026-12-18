import { createMemo, createSignal, For, Show, type JSX } from "solid-js";
import { setTheme, theme } from "@spinjs/kit";
import { resolveTheme } from "@spinjs/theme";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { Markdown } from "../../../markdown/markdown.tsx";
import { languageDocument, themeSummaries } from "../../../markdown/theme-docs.ts";
import { themeOverview } from "./theme-overview.ts";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";

const SWATCH_ROLES: readonly {
  readonly label: string;
  readonly bgClass: string;
  readonly path: string;
}[] = [
  { label: "surface", bgClass: ui({ backgroundColor: tokens.color.surface }), path: "color.surface" },
  {
    label: "raised",
    bgClass: ui({ backgroundColor: tokens.color.surface_raised }),
    path: "color.surface-raised",
  },
  { label: "text", bgClass: ui({ backgroundColor: tokens.color.text }), path: "color.text" },
  { label: "primary", bgClass: ui({ backgroundColor: tokens.color.primary }), path: "color.primary" },
  {
    label: "secondary",
    bgClass: ui({ backgroundColor: tokens.color.secondary }),
    path: "color.secondary",
  },
  { label: "accent", bgClass: ui({ backgroundColor: tokens.color.accent }), path: "color.accent" },
];

function LanguagePreview(): JSX.Element {
  const languages = themeSummaries();
  const [selectedName, setSelectedName] = createSignal<string>(languages[0]?.name ?? "minimal");
  const selected = createMemo(() => languages.find((item) => item.name === selectedName())!);
  const [preferredMode, setPreferredMode] = createSignal("light");
  const previewMode = () => selected().modes.includes(preferredMode()) ? preferredMode() : selected().modes[0]!;
  const values = createMemo(() => resolveTheme(languageDocument(selectedName())!, previewMode()).values);

  return (
    <>
      <p class={ui({ maxWidth: tokens.prose.measure })}>
        Select a language and switch between light and dark. Compare the primary color in both modes.
        To try the language across the documentation, apply it to this site.
      </p>
      <div
          class={ui({
            marginBlock: tokens.spacing[4],
            display: "flex",
            flexDirection: "column",
            gap: tokens.spacing[4],
            borderRadius: tokens.radius.lg,
            borderWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            backgroundColor: tokens.color.surface_raised,
            padding: tokens.spacing[4],
          })}
        >
          <div
            class={ui({
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "between",
              gap: tokens.spacing[2],
              borderBottomWidth: tokens.border.width,
              borderStyle: "solid",
              borderColor: tokens.color.border,
              paddingBottom: tokens.spacing[3],
            })}
          >
            <div
              class={ui({
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: tokens.spacing[1],
              })}
            >
              <For each={languages}>
                {(item) => {
                  const isSelected = () => selected().name === item.name;
                  return (
                    <button
                      type="button"
                      aria-pressed={isSelected()}
                      onClick={() => setSelectedName(item.name)}
                      class={cx(
                        button({ tone: "bare" }),
                        ui({
                          borderRadius: tokens.radius.md,
                          borderWidth: tokens.border.width,
                          borderStyle: "solid",
                          paddingInline: tokens.spacing[3],
                          paddingBlock: tokens.spacing[1],
                          transitionProperty: "colors",
                          transitionDuration: tokens.motion.duration.fast,
                        }),
                        isSelected()
                          ? ui({
                              borderColor: tokens.color.primary,
                              backgroundColor: tokens.color.primary,
                              color: tokens.color.on_primary,
                              textStyle: "body-emphasized",
                            })
                          : ui({
                              borderColor: tokens.color.border,
                              backgroundColor: tokens.color.surface,
                              color: tokens.color.text_muted,
                              textStyle: "code",
                              states: { hover: { borderColor: tokens.color.border_strong } },
                            }),
                      )}
                    >
                      {item.name}
                    </button>
                  );
                }}
              </For>
            </div>
            <button
              type="button"
              class={button({ tone: "secondary" })}
              onClick={() => setTheme(selected().name)}
            >
              {theme() === selected().name
                ? `Active on site (${selected().name})`
                : `Apply ${selected().name} to site`}
            </button>
          </div>

          <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3] })}>
            <div
              class={ui({
                display: "flex",
                flexWrap: "wrap",
                alignItems: "baseline",
                justifyContent: "between",
                gap: tokens.spacing[2],
              })}
            >
              <span class={ui({ textStyle: "body-emphasized" })}>{selected().name}</span>
              <div
                role="group"
                aria-label="Preview mode"
                class={ui({
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: tokens.spacing[1],
                })}
              >
                <For each={selected().modes}>
                  {(item) => (
                    <button
                      type="button"
                      aria-pressed={previewMode() === item}
                      onClick={() => setPreferredMode(item)}
                      class={previewMode() === item ? button({ tone: "primary" }) : button({ tone: "bare" })}
                    >
                      {item}
                    </button>
                  )}
                </For>
              </div>
            </div>
            <Show when={selected().thesis}>
              <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
                {selected().thesis}
              </p>
            </Show>
            <div
              data-theme={selected().name}
              data-mode={previewMode()}
              class={ui({
                display: "grid",
                gridTemplateColumns: { base: 2, sm: 3, md: 6 },
                gap: tokens.spacing[2],
                borderRadius: tokens.radius.md,
                borderWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: tokens.color.border,
                backgroundColor: tokens.color.surface,
                padding: tokens.spacing[3],
              })}
            >
              <For each={SWATCH_ROLES}>
                {(role) => (
                    <div
                      role="figure"
                      aria-label={role.path}
                      class={ui({
                        display: "flex",
                        flexDirection: "column",
                        gap: tokens.spacing[1],
                      })}
                    >
                      <div
                        aria-hidden="true"
                        class={cx(
                          ui({
                            height: tokens.spacing[8],
                            width: "full",
                            borderRadius: tokens.radius.sm,
                            borderWidth: tokens.border.width,
                            borderStyle: "solid",
                            borderColor: tokens.color.border,
                          }),
                          role.bgClass,
                        )}
                      />
                      <span class={ui({ textStyle: "caption-emphasized" })}>{role.label}</span>
                      <span
                        class={ui({
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          textStyle: "code",
                          color: tokens.color.text_muted,
                        })}
                      >
                        {String(values()[role.path])}
                      </span>
                    </div>
                )}
              </For>
            </div>
            <div
              class={ui({
                display: "grid",
                gridTemplateColumns: { base: 2, sm: 4 },
                gap: tokens.spacing[2],
              })}
            >
              <For each={selected().signature}>
                {(entry) => (
                  <div
                    class={ui({
                      display: "flex",
                      flexDirection: "column",
                      gap: tokens.spacing[1],
                      borderRadius: tokens.radius.sm,
                      borderWidth: tokens.border.width,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                      backgroundColor: tokens.color.surface,
                      padding: tokens.spacing[2],
                    })}
                  >
                    <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
                      {entry.path}
                    </span>
                    <span
                      class={ui({
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        textStyle: "caption-emphasized",
                      })}
                    >
                      {entry.value}
                    </span>
                  </div>
                )}
              </For>
            </div>
          </div>
      </div>
    </>
  );
}

export default function ThemesOverview(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Themes & Tokens"
        lede="How brands, palettes, and modes determine the values of your tokens."
      />
      <For each={themeOverview}>
        {(section) => (
          <Section id={section.id} title={section.title}>
            <Markdown text={section.text} />
            <Show when={section.id === "languages"}>
              <LanguagePreview />
            </Show>
          </Section>
        )}
      </For>
    </main>
  );
}
