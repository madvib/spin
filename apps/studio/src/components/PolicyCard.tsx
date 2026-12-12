/**
 * The `spin.ts` policy that governs this project, at the point of decision.
 *
 * A consumer app inherits its design system from another project: the reader
 * needs to see the role, the upstream name, and the policy that decides which
 * classes exist BEFORE they try to change a token or read a diagnostic. The
 * compact form sits above the findings, where the same facts explain the
 * report without taking the page over.
 */
import { For, Show } from "solid-js";
import { activeName, projectRole, projectTopology } from "../lib/store.ts";
import { Frame } from "./Concern.tsx";

/** The project's role, upstream name, and active `spin.ts` policy. */
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { badge } from "spin/primitives";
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
                    <code class={ui({ textStyle: "code" })}>{source()}</code>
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
                      <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
                        {row.label}
                      </span>
                      <span class={ui({ textStyle: "code" })}>{row.value}</span>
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
            <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
              <code class={ui({ textStyle: "code" })}>{source()}</code>
            </span>
            <For each={rows()}>
              {(row) => (
                <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
                  {row.label}: <span class={ui({ textStyle: "code" })}>{row.value}</span>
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
