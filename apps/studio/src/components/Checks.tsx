/** Checks shield and dialog for the document being edited. */

import { icon } from "studio-ui/icons";
import { A } from "@solidjs/router";
import { createMemo, createSignal, For, Show } from "solid-js";
import { themeText } from "../lib/store.ts";
import { checks, remedyText } from "../lib/floors.ts";
import type { Check, Remedy } from "../lib/floors.ts";
import { editToken } from "../lib/editing.ts";
import { editorRouteFor } from "../lib/tokens.ts";
import { hostPath } from "../lib/client.ts";

import { cx, neg, ui, vw } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { badge, button, panel } from "studio-ui/primitives";
type Severity = "error" | "warning";

/** The badge primitive's tone, by severity. */
const TONE: Record<Severity, "danger" | "warning"> = {
  error: "danger",
  warning: "warning",
};

/** Shield ink by severity; the badge carries the fill. */
const INK: Record<Severity, string> = {
  error: ui({ color: tokens.color.semantic.error }),
  warning: ui({ color: tokens.color.semantic.warning }),
};

/** Fixable findings are warnings, unfixable ones errors; the worst wins. */
function severityOf(found: readonly Check[]): Severity | undefined {
  if (found.length === 0) return undefined;
  return found.some((finding) => finding.remedy === undefined) ? "error" : "warning";
}

/** Shield button: the rail row's shape. */
const BUTTON = cx(
  button({ tone: "bare" }),
  ui({
    position: "relative",
    display: "inline-flex",
    height: tokens.spacing[8],
    alignItems: "center",
    justifyContent: "center",
    borderStartEndRadius: tokens.radius.full,
    borderEndEndRadius: tokens.radius.full,
    paddingInline: tokens.spacing[2],
    backgroundColor: "transparent",
    color: tokens.color.text_muted,
    transitionProperty: "colors",
    states: { hover: { backgroundColor: tokens.color.surface_sunken } },
  }),
);

/** The shield glyph, by whether there is anything to say. Literal calls so the compiler sees them. */
const GLYPH = {
  ok: icon("shield-check"),
  alert: icon("shield-alert"),
} as const;

const MUTED = ui({ color: tokens.color.text_muted });
const COLUMN = ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] });

export default function Checks() {
  /** Checks on the edited document, from the same analysis the daemon runs. */
  const findings = createMemo(() => checks(themeText()));

  /** How bad the findings are, if there are any. */
  const severity = createMemo(() => severityOf(findings()));

  const [checksOpen, setChecksOpen] = createSignal(false);

  const severityInk = (): string => {
    const current = severity();
    return current === undefined ? "" : INK[current];
  };

  /** Write the remedy into its token, in the mode it was measured in; the studio gate may refuse the edit. */
  function apply(remedy: Remedy): void {
    // Into the slot the finding was measured in: a dark restatement's fix
    // written into the base would leave the dark value exactly as it was.
    editToken(
      remedy.path.split("."),
      remedy.value,
      remedy.mode === "dark" ? "dark" : remedy.mode === "light" ? "light" : "base",
    );
  }

  return (
    <>
      <button
        type="button"
        data-testid="checks"
        class={cx(BUTTON, severityInk())}
        aria-expanded={checksOpen()}
        aria-haspopup="dialog"
        aria-label={
          findings().length === 0
            ? "No issues"
            : `${findings().length} ${findings().length === 1 ? "issue" : "issues"}`
        }
        onClick={() => setChecksOpen(true)}
      >
        <span
          class={cx(
            GLYPH[findings().length > 0 ? "alert" : "ok"],
            ui({
              display: "inline-block",
              flexShrink: 0,
              fontSize: tokens.icon.md,
            }),
          )}
          aria-hidden="true"
        />
        <Show when={severity()}>
          {(current) => (
            <badge
              class={cx(
                badge({ tone: TONE[current()], size: "sm" }),
                ui({
                  position: "absolute",
                  insetInlineEnd: tokens.spacing[1],
                  top: tokens.spacing[1],
                }),
              )}
            >
              {findings().length}
            </badge>
          )}
        </Show>
      </button>
      <Show when={checksOpen()}>
        <dialog
          aria-label="Checks"
          class={cx(
            panel({}).root,
            ui({
              display: "flex",
              flexDirection: "column",
              gap: tokens.spacing[4],
              maxWidth: vw(90),
              overflowX: "hidden",
              overflowY: "auto",
            }),
          )}
          ref={(el: HTMLDialogElement) => {
            requestAnimationFrame(() => {
              if (el.isConnected && !el.open) el.showModal();
            });
          }}
          onClose={() => setChecksOpen(false)}
        >
          <h2 class={ui({ textStyle: "title" })}>Checks</h2>
          <Show
            when={findings().length > 0}
            fallback={
              <p class={MUTED}>
                Nothing to report: the document parses, and every value it declares clears the
                floors.
              </p>
            }
          >
            <ul class={COLUMN}>
              <For each={findings()}>
                {(finding) => (
                  <li class={COLUMN}>
                    <A
                      href={hostPath(editorRouteFor(finding.path))}
                      class={ui({ states: { hover: { textDecorationLine: "underline" } } })}
                    >
                      <code class={ui({ textStyle: "code" })}>
                        {finding.path === "" ? "(document)" : finding.path}
                      </code>
                    </A>
                    <p class={MUTED}>{finding.message}</p>
                    <Show when={finding.remedy}>
                      {(remedy) => (
                        <div
                          class={ui({
                            display: "flex",
                            alignItems: "center",
                            gap: tokens.spacing[2],
                            flexWrap: "wrap",
                          })}
                        >
                          <span class={MUTED}>{remedyText(remedy())}</span>
                          <button
                            type="button"
                            class={cx(
                              button({ tone: "bare", size: "sm" }),
                              ui({
                                display: "flex",
                                minHeight: 0,
                                flexShrink: 0,
                                alignItems: "center",
                                justifyContent: "start",
                                gap: tokens.spacing[2],
                                textAlign: "left",
                                states: { hover: { backgroundColor: tokens.color.surface_sunken } },
                              }),
                            )}
                            title={`Write ${remedy().value} into ${remedy().path}`}
                            onClick={() => apply(remedy())}
                          >
                            Use {remedy().value}
                          </button>
                        </div>
                      )}
                    </Show>
                  </li>
                )}
              </For>
            </ul>
          </Show>
          <footer
            class={ui({
              display: "flex",
              alignItems: "center",
              gap: tokens.spacing[2],
              marginInline: neg(tokens.spacing[2]),
              marginBottom: neg(tokens.spacing[2]),
              justifyContent: "end",
            })}
          >
            <button type="button" class={button({})} onClick={() => setChecksOpen(false)}>
              Close
            </button>
          </footer>
        </dialog>
      </Show>
    </>
  );
}
