/**
 * The bar along the top of the window: the controls, and the state they act
 * on.
 *
 * The chrome used to be a rail and a bottom bar, and the bottom bar carried
 * everything at once — the state of the file, the checks on it, the pickers
 * and the verbs that change it. A bar that says and does at the same time
 * reads as one thing, and a reader cannot tell which part of it to reach
 * for: the sentence in the middle and the buttons at the ends belong to
 * different jobs, and a job that shares a row with another job is a job
 * nobody can find.
 *
 * So the jobs are split by what they are, and then the state is brought UP.
 * The bar carries the CONTROLS — the theme picker, the mode control, and
 * the three verbs that change the document — and the STATE sits in the
 * middle of it, between the swatch that says what is being edited and the
 * verbs that change it. A control is something the reader presses; a state
 * is something the reader reads, and the reader's hand and eye are already
 * at the top of the window.
 *
 * The state is CENTRED, and not merely left in the middle: it is the bar's
 * subject, and a sentence pinned to one end of a row of buttons reads as a
 * caption on the buttons rather than as what the buttons are for. So the
 * bar is in quarters — the pickers, the state, the verbs — with the state
 * holding the middle half. The halves are equal, so the state is centred in
 * the BAR and not in whatever room the controls happen to leave.
 *
 * The bar is SLIM: one row, the height of a control. A bar that grew to
 * carry a heading would be a banner, and a banner is a thing that tells you
 * what the page is.
 *
 * The verbs are three compact icon buttons with AIR between them. Undo, redo
 * and save are three different actions, and a row of three identical glyph
 * buttons shoulder to shoulder reads as ONE control with three states; the
 * air between them is what tells the reader that they are three different
 * things.
 *
 * It is CHROME, and it wears the studio's own theme: the control that saves
 * a theme must not be restyled by the theme it is saving.
 */

import { icon } from "spin/icons";
import { createEffect, createSignal, For, Show } from "solid-js";
import {
  activeName,
  approveAgentDraft,
  canRedo,
  canUndo,
  closeSaveCopy,
  divergedFromDisk,
  isDirty,
  note,
  noteDiscarded,
  noteRefusal,
  pendingSaveCopy,
  redo,
  registry,
  rejectAgentDraft,
  reloadFromDisk,
  revertToSaved,
  saveLanguageAsProjectTheme,
  saveThemeToDisk,
  project,
  projectRole,
  activeThemeWritable,
  undo,
} from "../lib/store.ts";
import { pendingAgentDrafts } from "../lib/overlay-sync.ts";
import { problemText } from "../lib/themes.ts";
import { refetchProjectThemes } from "./Settings.tsx";
import SeatPill from "./SeatPill.tsx";
import StudioNav from "./StudioNav.tsx";
import StudioOverflow from "./StudioOverflow.tsx";
import CommandPalette from "./CommandPalette.tsx";
/**
 * The bar's own look.
 *
 * A strip, not a toolbar: the row is short, quiet, and the items in it are
 * pressed rather than read. It sits on the studio's raised surface and draws
 * a rule below itself, so it reads as a different thing from the page under
 * it — the same separation the mark has from the concerns in the rail.
 */
import { cx, em, mix, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { button, panel } from "spin/primitives";
const hintChip = ui({
  visibility: "hidden",
  position: "absolute",
  zIndex: tokens.z_index.dropdown,
  textStyle: "caption",
  backgroundColor: tokens.color.surface_raised,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  borderRadius: tokens.radius.sm,
  paddingBlock: tokens.spacing[1],
  paddingInline: tokens.spacing[2],
  overflow: "hidden",
  color: tokens.color.text,
  width: "max-content",
  maxWidth: rem(16),
  insetInlineStart: 0,
  top: "full",
  states: {
    groupHover: { visibility: "visible" },
    groupFocus: { visibility: "visible" },
    popoverOpen: { visibility: "visible" },
  },
});
const BAR = ui({
  display: "flex",
  height: tokens.spacing[10],
  flexShrink: 0,
  alignItems: "center",
  gap: tokens.spacing[2],
  borderBottomWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
  paddingInline: tokens.spacing[3],
});

/**
 * A glyph button in the bar.
 *
 * One size, one ink, one hover — so the controls in the strip are a row of
 * equals. The box is smaller than the glyph's own measure and borderless:
 * `bare` clears the fill but not the hairline, so the edge is stated here
 * rather than inherited from the chrome. The air between the verbs is wider
 * than the box, so three quiet glyphs read as three controls and not as
 * one smudge.
 */
const ICON_BUTTON = cx(
  button({ tone: "bare" }),
  ui({
    display: "flex",
    height: tokens.spacing[8],
    width: tokens.spacing[8],
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: tokens.radius.full,
    borderWidth: 0,
    color: tokens.color.text_muted,
    states: {
      hover: { backgroundColor: tokens.color.surface_raised },
      disabled: { backgroundColor: "transparent", opacity: 0.5 },
    },
  }),
);

const VERBS = ui({
  display: "flex",
  alignItems: "center",
  gap: tokens.spacing[2],
});

const EDIT_PILL = ui({
  display: "inline-flex",
  alignItems: "center",
  borderRadius: tokens.radius.full,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
});

export default function TopBar() {
  /** The theme being edited. */
  const theme = () => activeName();
  /** Whether the editor holds edits the file does not. */
  const dirty = () => isDirty(theme());
  /** Whether the file moved under the studio. */
  const diverged = () => divergedFromDisk(theme());
  /** The agent draft awaiting review on the edited theme, if one arrived. */
  const draft = () => pendingAgentDrafts()[theme()];
  /** The upstream design system a consumer app reads. */
  const dsName = () => project()?.topology?.designSystem?.name ?? "design system";
  const [reviewOpen, setReviewOpen] = createSignal(false);
  const [copyName, setCopyName] = createSignal("");
  const [copyProblem, setCopyProblem] = createSignal<string | null>(null);

  createEffect(() => {
    const source = pendingSaveCopy();
    if (source === null) return;
    const existing = new Set((registry() ?? []).map((t) => t.name));
    let candidate = `${source}-copy`;
    let i = 2;
    while (existing.has(candidate)) {
      candidate = `${source}-copy-${i++}`;
    }
    setCopyName(candidate);
    setCopyProblem(null);
  });

  async function submitCopy(): Promise<void> {
    const source = pendingSaveCopy();
    if (source === null) return;
    const outcome = await saveLanguageAsProjectTheme(source, copyName());
    if (!outcome.written) {
      setCopyProblem(outcome.problem ?? "Could not save copy.");
      return;
    }
    refetchProjectThemes();
  }
  /**
   * Takes the file's word for it.
   *
   * The same verb the state carries, on the theme being edited: the file's
   * text moves into the editor, and the edits that were never written go
   * with it.
   */
  async function reload(): Promise<void> {
    const name = theme();
    try {
      const found = await reloadFromDisk(name);
      note(
        found === "changed"
          ? `${name} changed on disk — the studio now shows the file.`
          : `${name} reloaded from disk.`,
      );
    } catch (err) {
      noteRefusal(problemText(err));
    }
  }

  /** Drops the edits that have not been written. */
  function discard(): void {
    const name = theme();
    revertToSaved(name);
    noteDiscarded(name);
  }

  return (
    <header aria-label="Document controls" class={BAR}>
      {/*
          What the studio is showing: the seat pill — mode, theme, and the
          badge naming the seat. The facts the sentence narrated live on the
          badge's hover card now.
        */}
      <div
        class={ui({
          display: "flex",
          minWidth: 0,
          flex: 1,
          alignItems: "center",
          justifyContent: "start",
        })}
      >
        <StudioNav />
      </div>

      <div
        class={ui({
          display: "flex",
          flexShrink: 0,
          alignItems: "center",
          justifyContent: "center",
        })}
      >
        <CommandPalette />
      </div>

      <div
        class={ui({
          display: "flex",
          flexShrink: 0,
          alignItems: "center",
          justifyContent: "end",
          gap: tokens.spacing[2],
        })}
      >
        <Show when={projectRole() === "consumer"}>
          <span
            data-testid="project-role-badge"
            class={ui({
              display: "inline-flex",
              alignItems: "center",
              gap: tokens.spacing[1],
              borderRadius: tokens.radius.full,
              borderWidth: tokens.border.width,
              borderStyle: "solid",
              borderColor: tokens.color.border,
              backgroundColor: tokens.color.surface,
              paddingInline: tokens.spacing[2],
              paddingBlock: tokens.spacing[1],
              textStyle: "caption",
              color: tokens.color.text_muted,
            })}
          >
            <span
              class={cx(
                icon("lock", { size: "sm" }),
                ui({
                  display: "inline-block",
                  verticalAlign: em(-0.125),
                  fontSize: tokens.icon.sm,
                }),
              )}
              aria-hidden="true"
            />
            <span>App → {dsName()}</span>
          </span>
        </Show>
        <div class={VERBS}>
          <Show when={draft() !== undefined}>
            <span
              class={cx(
                "group",
                ui({ position: "relative", display: "inline-flex", alignItems: "center" }),
              )}
            >
              <button
                type="button"
                data-testid="draft-review"
                class={cx(
                  button({ tone: "bare" }),
                  ui({
                    display: "inline-flex",
                    height: tokens.spacing[8],
                    alignItems: "center",
                    gap: tokens.spacing[1],
                    borderRadius: tokens.radius.full,
                    borderWidth: tokens.border.width,
                    borderStyle: "solid",
                    borderColor: tokens.color.primary,
                    backgroundColor: tokens.color.surface,
                    paddingInline: tokens.spacing[3],
                    textStyle: "caption-emphasized",
                    color: tokens.color.primary,
                  }),
                )}
                aria-expanded={reviewOpen()}
                onClick={() => setReviewOpen(!reviewOpen())}
              >
                <span
                  class={cx(
                    icon("sparkles", { size: "sm" }),
                    ui({
                      display: "inline-block",
                      verticalAlign: em(-0.125),
                      fontSize: tokens.icon.sm,
                    }),
                  )}
                  aria-hidden="true"
                />
                <span>Draft Review</span>
                <span class={ui({ color: tokens.color.text_muted })}>
                  ({draft()?.changes.length ?? 0})
                </span>
              </button>
              <Show when={reviewOpen() && draft() !== undefined}>
                <div
                  class={ui({
                    position: "absolute",
                    insetInlineEnd: 0,
                    top: "full",
                    zIndex: tokens.z_index.dropdown,
                    marginTop: tokens.spacing[2],
                    width: rem(20),
                    borderRadius: tokens.radius.lg,
                    borderWidth: tokens.border.width,
                    borderStyle: "solid",
                    borderColor: tokens.color.border,
                    backgroundColor: tokens.color.surface_raised,
                    padding: tokens.spacing[3],
                    boxShadow: tokens.shadow.lg,
                  })}
                >
                  <div class={ui({ textStyle: "label" })}>Agent draft for {theme()}</div>
                  <div
                    class={ui({
                      marginTop: tokens.spacing[2],
                      maxHeight: rem(12),
                      overflowY: "auto",
                      display: "flex",
                      flexDirection: "column",
                      gap: tokens.spacing[2],
                    })}
                  >
                    <For
                      each={draft()?.changes ?? []}
                      fallback={
                        <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
                          No token paths changed.
                        </span>
                      }
                    >
                      {(change) => (
                        <div class={ui({ textStyle: "code" })}>
                          <div class={ui({ color: tokens.color.text_muted })}>{change.path}</div>
                          <div>
                            <span class={ui({ color: tokens.color.semantic.error })}>
                              {change.before}
                            </span>{" "}
                            {"→"}{" "}
                            <span class={ui({ color: tokens.color.semantic.success })}>
                              {change.after}
                            </span>
                          </div>
                        </div>
                      )}
                    </For>
                  </div>
                  <div
                    class={ui({
                      marginTop: tokens.spacing[3],
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "end",
                      gap: tokens.spacing[2],
                    })}
                  >
                    <button
                      type="button"
                      class={button({ tone: "ghost", size: "sm" })}
                      onClick={() => {
                        rejectAgentDraft(theme());
                        setReviewOpen(false);
                      }}
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      class={button({ tone: "primary", size: "sm" })}
                      onClick={() => {
                        void approveAgentDraft(theme()).then((outcome) => {
                          if (outcome.written) setReviewOpen(false);
                        });
                      }}
                    >
                      Approve & Save
                    </button>
                  </div>
                </div>
              </Show>
            </span>
          </Show>
          <Show when={activeThemeWritable()}>
            <div data-testid="edit-pill" class={EDIT_PILL}>
              <Show when={diverged()}>
                <span
                  class={cx(
                    "group",
                    ui({ position: "relative", display: "inline-flex", alignItems: "center" }),
                  )}
                >
                  <button
                    type="button"
                    class={ICON_BUTTON}
                    aria-label="Reload from disk"
                    onClick={() => {
                      void reload();
                    }}
                  >
                    <span
                      class={cx(
                        icon("refresh-cw"),
                        ui({
                          display: "inline-block",
                          flexShrink: 0,
                          verticalAlign: em(-0.125),
                          fontSize: tokens.icon.md,
                        }),
                      )}
                      aria-hidden="true"
                    />
                  </button>
                  <span
                    class={cx(
                      hintChip,
                      ui({
                        insetInlineStart: "auto",
                        insetInlineEnd: 0,
                        top: "full",
                        whiteSpace: "nowrap",
                        states: {
                          groupHover: { visibility: "visible" },
                          groupFocus: { visibility: "visible" },
                        },
                      }),
                    )}
                  >
                    Re-read this theme from disk
                  </span>
                </span>
                <span
                  class={ui({
                    height: tokens.spacing[5],
                    borderInlineStartWidth: tokens.border.width,
                    borderStyle: "solid",
                    borderColor: tokens.color.border,
                  })}
                  aria-hidden="true"
                />
              </Show>
              <Show when={dirty() && !diverged()}>
                <span
                  class={cx(
                    "group",
                    ui({ position: "relative", display: "inline-flex", alignItems: "center" }),
                  )}
                >
                  <button
                    type="button"
                    class={ICON_BUTTON}
                    aria-label="Discard changes"
                    onClick={discard}
                  >
                    <span
                      class={cx(
                        icon("eraser"),
                        ui({
                          display: "inline-block",
                          flexShrink: 0,
                          verticalAlign: em(-0.125),
                          fontSize: tokens.icon.md,
                        }),
                      )}
                      aria-hidden="true"
                    />
                  </button>
                  <span
                    class={cx(
                      hintChip,
                      ui({
                        insetInlineStart: "auto",
                        insetInlineEnd: 0,
                        top: "full",
                        whiteSpace: "nowrap",
                        states: {
                          groupHover: { visibility: "visible" },
                          groupFocus: { visibility: "visible" },
                        },
                      }),
                    )}
                  >
                    Drop the edits that have not been saved
                  </span>
                </span>
                <span
                  class={ui({
                    height: tokens.spacing[5],
                    borderInlineStartWidth: tokens.border.width,
                    borderStyle: "solid",
                    borderColor: tokens.color.border,
                  })}
                  aria-hidden="true"
                />
              </Show>
              <span
                class={cx(
                  "group",
                  ui({
                    position: "relative",
                    display: { base: "none", sm: "inline-flex" },
                    alignItems: "center",
                  }),
                )}
              >
                <button
                  type="button"
                  class={ICON_BUTTON}
                  aria-label="Undo"
                  disabled={!canUndo()}
                  onClick={() => undo()}
                >
                  <span
                    class={cx(
                      icon("undo-2"),
                      ui({
                        display: "inline-block",
                        flexShrink: 0,
                        verticalAlign: em(-0.125),
                        fontSize: tokens.icon.md,
                      }),
                    )}
                    aria-hidden="true"
                  />
                </button>
                <span
                  class={cx(
                    hintChip,
                    ui({
                      insetInlineStart: "auto",
                      insetInlineEnd: 0,
                      top: "full",
                      whiteSpace: "nowrap",
                      states: {
                        groupHover: { visibility: "visible" },
                        groupFocus: { visibility: "visible" },
                      },
                    }),
                  )}
                >
                  Undo
                </span>
              </span>
              <span
                class={ui({
                  display: { base: "none", sm: "inline-block" },
                  height: tokens.spacing[5],
                  borderInlineStartWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                })}
                aria-hidden="true"
              />
              <span
                class={cx(
                  "group",
                  ui({
                    position: "relative",
                    display: { base: "none", sm: "inline-flex" },
                    alignItems: "center",
                  }),
                )}
              >
                <button
                  type="button"
                  class={ICON_BUTTON}
                  aria-label="Redo"
                  disabled={!canRedo()}
                  onClick={() => redo()}
                >
                  <span
                    class={cx(
                      icon("redo-2"),
                      ui({
                        display: "inline-block",
                        flexShrink: 0,
                        verticalAlign: em(-0.125),
                        fontSize: tokens.icon.md,
                      }),
                    )}
                    aria-hidden="true"
                  />
                </button>
                <span
                  class={cx(
                    hintChip,
                    ui({
                      insetInlineStart: "auto",
                      insetInlineEnd: 0,
                      top: "full",
                      whiteSpace: "nowrap",
                      states: {
                        groupHover: { visibility: "visible" },
                        groupFocus: { visibility: "visible" },
                      },
                    }),
                  )}
                >
                  Redo
                </span>
              </span>
              <span
                class={ui({
                  display: { base: "none", sm: "inline-block" },
                  height: tokens.spacing[5],
                  borderInlineStartWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                })}
                aria-hidden="true"
              />
              <span
                class={cx(
                  "group",
                  ui({ position: "relative", display: "inline-flex", alignItems: "center" }),
                )}
              >
                <button
                  type="button"
                  data-testid="save"
                  class={ICON_BUTTON}
                  aria-label={dirty() || diverged() ? "Save to disk" : "Saved"}
                  disabled={!dirty()}
                  onClick={() => {
                    void saveThemeToDisk(theme());
                  }}
                >
                  <span
                    class={cx(
                      icon("save"),
                      ui({
                        display: "inline-block",
                        flexShrink: 0,
                        verticalAlign: em(-0.125),
                        fontSize: tokens.icon.md,
                      }),
                    )}
                    aria-hidden="true"
                  />
                </button>
                <span
                  class={cx(
                    hintChip,
                    ui({
                      insetInlineStart: "auto",
                      insetInlineEnd: 0,
                      top: "full",
                      whiteSpace: "nowrap",
                      states: {
                        groupHover: { visibility: "visible" },
                        groupFocus: { visibility: "visible" },
                      },
                    }),
                  )}
                >
                  {diverged()
                    ? "The file changed on disk — reload from disk first"
                    : dirty()
                      ? "Save to disk"
                      : "Saved"}
                </span>
              </span>
            </div>
          </Show>
          <SeatPill />
          <StudioOverflow />
        </div>
      </div>
      <Show when={pendingSaveCopy()}>
        <div
          class={ui({
            position: "fixed",
            inset: 0,
            zIndex: tokens.z_index.modal,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: mix(tokens.color.surface, "transparent", 60),
          })}
          onClick={(event) => {
            if (event.target === event.currentTarget) closeSaveCopy();
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") closeSaveCopy();
          }}
        >
          <dialog
            open
            aria-label="Save as project theme"
            class={cx(
              panel({}).root,
              ui({
                display: "flex",
                flexDirection: "column",
                gap: tokens.spacing[4],
                width: rem(20),
              }),
            )}
          >
            <div
              class={ui({
                display: "flex",
                alignItems: "center",
                justifyContent: "between",
                gap: tokens.spacing[4],
              })}
            >
              <h2 class={ui({ textStyle: "title" })}>Save as project theme</h2>
              <button
                type="button"
                class={button({ tone: "secondary", size: "sm" })}
                onClick={() => closeSaveCopy()}
              >
                Close
              </button>
            </div>
            <p class={ui({ color: tokens.color.text_muted })}>
              This theme is read-only here. Save your edits as a project theme in <code class={ui({ textStyle: "code" })}>spin/</code>
              .
            </p>
            <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
              <label for="save-copy-name" class={ui({ textStyle: "label" })}>Theme name</label>
              <input
                id="save-copy-name"
                type="text"
                aria-label="Theme name"
                value={copyName()}
                onInput={(event) => {
                  setCopyName(event.currentTarget.value);
                  setCopyProblem(null);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void submitCopy();
                  }
                }}
              />
            </div>
            <Show when={copyProblem()}>
              {(msg) => (
                <p class={ui({ color: tokens.color.semantic.error })} role="alert">
                  {msg()}
                </p>
              )}
            </Show>
            <div
              class={ui({
                display: "flex",
                alignItems: "center",
                gap: tokens.spacing[4],
                justifyContent: "end",
              })}
            >
              <button
                type="button"
                class={button({ tone: "secondary" })}
                onClick={() => closeSaveCopy()}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  void submitCopy();
                }}
              >
                Save copy
              </button>
            </div>
          </dialog>
        </div>
      </Show>
    </header>
  );
}
