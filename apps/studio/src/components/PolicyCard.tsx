import { For, Show } from "solid-js";
import { activeName, projectRole, projectTopology } from "../lib/store.ts";
import { Frame } from "./Concern.tsx";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { badge } from "studio-ui/primitives";

const MUTED_CAPTION = ui({ textStyle: "caption", color: tokens.color.text_muted });
const CODE_TEXT = ui({ textStyle: "code" });
export function PolicyCard(props: { compact?: boolean }) {
  const topology = () => projectTopology();
  const consumer = () => projectRole() === "consumer";
  const upstream = () => topology()?.designSystem?.name ?? activeName();
  const source = () => topology()?.integrationFile ?? "spin/";
  const roleLabel = () => (consumer() ? "Consumer App (Read-only upstream)" : "Design System");
  const roleClass = () =>
    cx(badge({ tone: consumer() ? "neutral" : "primary" }), ui({ flexShrink: 0 }));
  const utilities = () => {
    const value = topology()?.policy.utilities;
    return value === "*" || value === undefined ? "all (*)" : value.join(", ");
  };
  const scope = () => {
    const include = topology()?.policy.include;
    return include?.length ? include.join(", ") : "all files";
  };
  const rows = () => [
    { label: "Brand", value: topology()?.policy.brand ?? activeName() },
    { label: "Utilities", value: utilities() },
    { label: "Strictness", value: topology()?.policy.strictness ?? "balanced" },
    { label: "Scope", value: scope() },
  ];

  return (
    <div data-studio-chrome="" data-testid="policy-card">
      <Frame
        class={
          props.compact
            ? ui({ padding: tokens.spacing[3] })
            : ui({
                display: "flex",
                flexDirection: "column",
                gap: tokens.spacing[2],
                padding: tokens.spacing[4],
              })
        }
      >
        <Show
          when={props.compact}
          fallback={
            <>
              <div
                class={ui({
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "between",
                  gap: tokens.spacing[4],
                  flexWrap: "wrap",
                })}
              >
                <div
                  class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}
                >
                  <div
                    class={ui({
                      display: "flex",
                      alignItems: "center",
                      gap: tokens.spacing[2],
                      flexWrap: "wrap",
                    })}
                  >
                    <span
                      class={ui({
                        textStyle: "overline",
                        textTransform: "uppercase",
                        color: tokens.color.text_muted,
                      })}
                    >
                      Policy
                    </span>
                    <badge class={roleClass()}>{roleLabel()}</badge>
                  </div>
                  <p class={ui({ color: tokens.color.text_muted })}>
                    {consumer() ? "Upstream design system" : "Design system"}{" "}
                    <span class={ui({ textStyle: "body-emphasized" })}>{upstream()}</span> ·{" "}
                    <code class={CODE_TEXT}>{source()}</code>
                  </p>
                </div>
                <Show when={consumer()}>
                  <span
                    class={ui({
                      maxWidth: tokens.breakpoint.sm,
                      textStyle: "caption",
                      color: tokens.color.text_muted,
                    })}
                  >
                    Brands and tokens are inspectable only. Change them in the design system
                    project.
                  </span>
                </Show>
              </div>
              <div
                class={ui({
                  display: "grid",
                  gap: tokens.spacing[2],
                  gridTemplateColumns: { sm: 2 },
                })}
              >
                <For each={rows()}>
                  {(row) => (
                    <div
                      class={ui({
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        justifyContent: "between",
                        gap: tokens.spacing[2],
                        borderRadius: tokens.radius.md,
                        borderWidth: tokens.border.width,
                        borderStyle: "solid",
                        borderColor: tokens.color.border,
                        backgroundColor: tokens.color.surface,
                        paddingInline: tokens.spacing[3],
                        paddingBlock: tokens.spacing[2],
                      })}
                    >
                      <span class={MUTED_CAPTION}>{row.label}</span>
                      <span class={CODE_TEXT}>{row.value}</span>
                    </div>
                  )}
                </For>
              </div>
            </>
          }
        >
          <div
            class={ui({
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: tokens.spacing[3],
            })}
          >
            <badge class={roleClass()}>{roleLabel()}</badge>
            <span class={ui({ textStyle: "caption" })}>
              <span class={ui({ color: tokens.color.text_muted })}>
                {consumer() ? "App →" : "DS"}
              </span>{" "}
              <span class={ui({ textStyle: "body-emphasized" })}>{upstream()}</span>
            </span>
            <span class={MUTED_CAPTION}>
              <code class={CODE_TEXT}>{source()}</code>
            </span>
            <For each={rows()}>
              {(row) => (
                <span class={MUTED_CAPTION}>
                  {row.label}: <span class={CODE_TEXT}>{row.value}</span>
                </span>
              )}
            </For>
          </div>
        </Show>
      </Frame>
    </div>
  );
}

export default PolicyCard;
