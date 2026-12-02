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
export function PolicyCard(props: { compact?: boolean }) {
  const topology = () => projectTopology();
  const consumer = () => projectRole() === "consumer";
  const upstream = () => topology()?.designSystem?.name ?? activeName();
  const source = () => topology()?.integrationFile ?? "spin/";
  const roleLabel = () =>
    consumer() ? "Consumer App (Read-only upstream)" : "Design System";
  const roleClass = () =>
    consumer() ? "badge-neutral shrink-0" : "badge-primary shrink-0";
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
      <Frame class={props.compact ? "p-3" : "stack-sm p-4"}>
        <Show
          when={props.compact}
          fallback={
            <>
              <div class="split flex-wrap">
                <div class="stack-xs">
                  <div class="row-sm flex-wrap">
                    <span class="type-overline uppercase text-muted">Policy</span>
                    <badge class={roleClass()}>{roleLabel()}</badge>
                  </div>
                  <p class="text-muted">
                    {consumer() ? "Upstream design system" : "Design system"}{" "}
                    <span class="type-body-emphasized">{upstream()}</span> ·{" "}
                    <code>{source()}</code>
                  </p>
                </div>
                <Show when={consumer()}>
                  <span class="max-w-sm type-caption text-muted">
                    Brands and tokens are inspectable only. Change them in the
                    design system project.
                  </span>
                </Show>
              </div>
              <div class="grid gap-2 sm:grid-cols-2">
                <For each={rows()}>
                  {(row) => (
                    <div class="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-surface px-3 py-2">
                      <span class="type-caption text-muted">{row.label}</span>
                      <span class="type-code">{row.value}</span>
                    </div>
                  )}
                </For>
              </div>
            </>
          }
        >
          <div class="flex flex-wrap items-center gap-3">
            <badge class={roleClass()}>{roleLabel()}</badge>
            <span class="type-caption">
              <span class="text-muted">{consumer() ? "App →" : "DS"}</span>{" "}
              <span class="type-body-emphasized">{upstream()}</span>
            </span>
            <span class="type-caption text-muted">
              <code>{source()}</code>
            </span>
            <For each={rows()}>
              {(row) => (
                <span class="type-caption text-muted">
                  {row.label}: <span class="type-code">{row.value}</span>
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
