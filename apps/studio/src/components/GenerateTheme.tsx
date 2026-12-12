import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import { themeModes, toHex } from "@spinjs/theme";
import { registry, refetchThemes, note } from "../lib/store.ts";
import { refetchProjectThemes } from "../components/Settings.tsx";
import { createFacet, problemText } from "../lib/themes.ts";
import { ThemePreview } from "./ThemePreview.tsx";
import { seedTokens } from "../lib/overview.ts";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { button } from "spin/primitives";

const TITLES = ["Source", "Palette", "Name"];

function defaultSource(): string {
  const all = registry() ?? [];
  for (const theme of all) {
    try {
      if (themeModes(JSON.parse(theme.text)).length > 1) return theme.name;
    } catch {
      continue;
    }
  }
  return all[0]?.name ?? "";
}

export function GenerateTheme(props: { onDone: () => void; onCancel: () => void }) {
  const [step, setStep] = createSignal(0);
  const [sourceName, setSourceName] = createSignal<string>(defaultSource());

  const sourceText = createMemo<string>(() => {
    const found = (registry() ?? []).find((t) => t.name === sourceName());
    return found?.text ?? "";
  });

  const seeds = createMemo(() => seedTokens(sourceText()));

  const [primary, setPrimary] = createSignal<string>(seeds().primary);
  const [secondary, setSecondary] = createSignal<string>(seeds().secondary);
  const [accent, setAccent] = createSignal<string>(seeds().accent);

  createEffect(() => {
    setPrimary(seeds().primary);
    setSecondary(seeds().secondary);
    setAccent(seeds().accent);
  });
  const [name, setName] = createSignal<string>("");
  const [problem, setProblem] = createSignal<string | null>(null);

  const previewName = createMemo(() => (name().trim() === "" ? "Untitled" : name().trim()));

  async function create(): Promise<void> {
    const next = name().trim();
    if (next === "" || sourceName() === "") return;
    setProblem(null);
    try {
      const tokens: Record<string, unknown> = {
        color: {
          $type: "color",
          primary: { $value: primary() },
          secondary: { $value: secondary() },
          accent: { $value: accent() },
        },
      };
      const created = await createFacet(sourceName(), next, "palette", tokens);
      if (created.error !== null) {
        setProblem(created.error);
        return;
      }
      refetchThemes();
      refetchProjectThemes();
      props.onDone();
      note(`${next}.palette created.`);
    } catch (err) {
      setProblem(problemText(err));
    }
  }

  type Role = "primary" | "secondary" | "accent";
  const [role, setRole] = createSignal<Role>("primary");
  const roleValue = (r: Role): string =>
    r === "primary" ? primary() : r === "secondary" ? secondary() : accent();
  const setRoleValue = (r: Role, v: string): void => {
    if (r === "primary") setPrimary(v);
    else if (r === "secondary") setSecondary(v);
    else setAccent(v);
  };

  function PaletteStep() {
    const shown = createMemo(() => roleValue(role()));
    const seed = createMemo(() => toHex(shown()) ?? shown());
    const roles: readonly Role[] = ["primary", "secondary", "accent"];
    const labelOf = (r: Role): string =>
      r === "primary" ? "Primary" : r === "secondary" ? "Secondary" : "Accent";
    return (
      <div
        class={ui({
          display: "flex",
          flexDirection: "column",
          gap: tokens.spacing[4],
          paddingTop: tokens.spacing[2],
        })}
      >
        <div
          class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}
          role="group"
          aria-label="Roles"
        >
          <For each={roles}>
            {(r) => (
              <button
                type="button"
                class={cx(
                  button({ tone: "bare" }),
                  ui({
                    display: "flex",
                    minWidth: 0,
                    flex: 1,
                    alignItems: "center",
                    gap: tokens.spacing[2],
                    borderRadius: tokens.radius.md,
                    borderWidth: tokens.border.width,
                    borderStyle: "solid",
                    borderColor: tokens.color.border,
                    padding: tokens.spacing[2],
                    textAlign: "left",
                  }),
                  role() === r
                    ? ui({ borderColor: tokens.color.primary, borderWidth: tokens.border.width_2 })
                    : undefined,
                )}
                aria-pressed={role() === r}
                onClick={() => setRole(r)}
              >
                <span
                  class={ui({
                    height: tokens.spacing[8],
                    width: tokens.spacing[8],
                    flexShrink: 0,
                    borderRadius: tokens.radius.md,
                    borderWidth: tokens.border.width,
                    borderStyle: "solid",
                    borderColor: tokens.color.border,
                  })}
                  style={{ background: toHex(shownFor(r)) ?? shownFor(r) }}
                />
                <span class={ui({ minWidth: 0 })}>
                  <span
                    class={ui({
                      display: "block",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      textStyle: "label",
                    })}
                  >
                    {labelOf(r)}
                  </span>
                </span>
              </button>
            )}
          </For>
        </div>
        <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
          <studio-color-picker-inline
            prop:value={seed()}
            prop:format="hex"
            prop:inline={true}
            on:value-change-end={(e: CustomEvent<{ value: string }>) =>
              setRoleValue(role(), e.detail.value)
            }
          >
            <span slot="label">{labelOf(role())}</span>
          </studio-color-picker-inline>
        </div>
      </div>
    );
  }

  function shownFor(r: "primary" | "secondary" | "accent"): string {
    return roleValue(r);
  }

  return (
    <div
      class={ui({
        display: "grid",
        gridTemplateColumns: { base: 1, md: 2 },
        gap: tokens.spacing[6],
      })}
    >
      <div
        class={ui({
          display: "flex",
          flexDirection: "column",
          gap: tokens.spacing[6],
          minWidth: 0,
        })}
      >
        <ol
          class={ui({
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: tokens.spacing[2],
          })}
          aria-label="New palette steps"
        >
          <For each={TITLES}>
            {(title, index) => (
              <li
                class={ui({
                  display: "flex",
                  flex: "none",
                  alignItems: "center",
                  gap: tokens.spacing[2],
                })}
              >
                <span
                  class={cx(
                    ui({
                      display: "grid",
                      height: tokens.spacing[8],
                      width: tokens.spacing[8],
                      flexShrink: 0,
                      placeItems: "center",
                      borderRadius: tokens.radius.full,
                      borderWidth: tokens.border.width_2,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                      textStyle: "body-emphasized",
                    }),
                    index() <= step()
                      ? ui({
                          borderColor: tokens.color.primary,
                          backgroundColor: tokens.color.primary,
                          color: tokens.color.on_primary,
                        })
                      : ui({
                          backgroundColor: tokens.color.surface_raised,
                          color: tokens.color.text_muted,
                        }),
                  )}
                  aria-current={index() === step() ? "step" : undefined}
                >
                  {index() + 1}
                </span>
                <span class={ui({ whiteSpace: "nowrap", textStyle: "caption-emphasized" })}>
                  {title}
                </span>
              </li>
            )}
          </For>
        </ol>

        <div class={ui({ minWidth: 0 })}>
          <Show when={step() === 0}>
            <div
              class={ui({
                display: "grid",
                minWidth: 0,
                gridTemplateColumns: 2,
                gap: tokens.spacing[2],
              })}
              role="group"
              aria-label="Source"
            >
              <For each={registry() ?? []}>
                {(theme) => (
                  <button
                    type="button"
                    class={cx(
                      button({ tone: "bare" }),
                      ui({
                        minWidth: 0,
                        overflow: "hidden",
                        borderRadius: tokens.radius.md,
                        borderWidth: tokens.border.width,
                        borderStyle: "solid",
                        borderColor: tokens.color.border,
                        padding: tokens.spacing[1],
                        textAlign: "left",
                      }),
                      sourceName() === theme.name
                        ? ui({
                            borderColor: tokens.color.primary,
                            borderWidth: tokens.border.width_2,
                          })
                        : undefined,
                    )}
                    aria-pressed={sourceName() === theme.name}
                    onClick={() => setSourceName(theme.name)}
                  >
                    <ThemePreview text={theme.text} name={theme.name} static />
                  </button>
                )}
              </For>
              <Show when={(registry() ?? []).length === 0}>
                <span class={ui({ display: "block", textStyle: "caption" })}>
                  No themes yet — save one first, then start from it.
                </span>
              </Show>
            </div>
          </Show>

          <Show when={step() === 1}>
            <PaletteStep />
          </Show>

          <Show when={step() === 2}>
            <div
              class={ui({
                display: "flex",
                flexDirection: "column",
                gap: tokens.spacing[4],
                paddingTop: tokens.spacing[2],
              })}
            >
              <input
                type="text"
                placeholder="Name"
                value={name()}
                onInput={(e) => setName(e.currentTarget.value)}
              />
              <Show when={problem() !== null}>
                <p class={ui({ color: tokens.color.semantic.error })} role="alert">
                  {problem()}
                </p>
              </Show>
            </div>
          </Show>
        </div>

        <div
          class={ui({
            display: "flex",
            alignItems: "center",
            justifyContent: "between",
            gap: tokens.spacing[4],
            borderTopWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            paddingTop: tokens.spacing[4],
          })}
        >
          <button
            type="button"
            class={cx(
              button({ tone: "secondary" }),
              ui({ states: { disabled: { opacity: 0.5 } } }),
            )}
            disabled={step() === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
          >
            Back
          </button>
          <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
            <Show when={step() < 2}>
              <button
                type="button"
                class={ui({ states: { disabled: { opacity: 0.5 } } })}
                onClick={() => setStep((s) => Math.min(2, s + 1))}
              >
                Next
              </button>
            </Show>
            <Show when={step() === 2}>
              <button type="button" class={button({})} onClick={create}>
                Create
              </button>
            </Show>
            <button type="button" class={button({ tone: "secondary" })} onClick={props.onCancel}>
              Cancel
            </button>
          </div>
        </div>
      </div>

      <div class={ui({ position: "sticky", top: 0, minWidth: 0 })}>
        <ThemePreview text={sourceText()} name={previewName()} />
      </div>
    </div>
  );
}

export default GenerateTheme;
