/** Top bar: pickers, centred document state, and the verbs that change the document. */

import { icon } from "spin/icons";
import { createSignal, For, on, Show, untrack } from "solid-js";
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
  insetInlineStart: "auto",
  insetInlineEnd: 0,
  whiteSpace: "nowrap",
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

/** Icon button in the bar; `bare` leaves a hairline, so the border is stated here. */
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

/** Grouped hover/focus target for a hint chip. */
const GROUP = cx(
  "group",
  ui({ position: "relative", display: "inline-flex", alignItems: "center" }),
);
const GROUP_SM = cx(
  "group",
  ui({ position: "relative", display: { base: "none", sm: "inline-flex" }, alignItems: "center" }),
);
const ICON_MD = ui({
  display: "inline-block",
  flexShrink: 0,
  verticalAlign: em(-0.125),
  fontSize: tokens.icon.md,
});
const ICON_SM = ui({
  display: "inline-block",
  verticalAlign: em(-0.125),
  fontSize: tokens.icon.sm,
});
const DIVIDER = ui({
  height: tokens.spacing[5],
  borderInlineStartWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
});
const DIVIDER_SM = ui({
  display: { base: "none", sm: "inline-block" },
  height: tokens.spacing[5],
  borderInlineStartWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
});
const MUTED = ui({ color: tokens.color.text_muted });

export default function TopBar() {
  const theme = () => activeName();
  const dirty = () => isDirty(theme());
  /** Whether the file moved under the studio. */
  const diverged = () => divergedFromDisk(theme());
  /** The agent draft awaiting review on the edited theme, if one arrived. */
  const draft = () => pendingAgentDrafts()[theme()];
  /** Design-system name shown on the consumer badge. */
  const dsName = () => project()?.topology?.designSystem?.name ?? "design system";
  const [reviewOpen, setReviewOpen] = createSignal(false);
  const [copyName, setCopyName] = createSignal("");
  const [copyProblem, setCopyProblem] = createSignal<string | null>(null);

  // Suggest the copy name when the dialog opens for a source; the registry read is untracked so later registry changes don't overwrite typed input.
  on(pendingSaveCopy, (source) => {
    if (source === null) return;
    const existing = new Set((untrack(registry) ?? []).map((t) => t.name));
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
  /** Reload the edited theme from disk, dropping unsaved edits. */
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
            class={cx(
              EDIT_PILL,
              ui({
                gap: tokens.spacing[1],
                paddingInline: tokens.spacing[2],
                paddingBlock: tokens.spacing[1],
                textStyle: "caption",
                color: tokens.color.text_muted,
              }),
            )}
          >
            <span class={cx(icon("lock", { size: "sm" }), ICON_SM)} aria-hidden="true" />
            <span>App → {dsName()}</span>
          </span>
        </Show>
        <div class={VERBS}>
          <Show when={draft() !== undefined}>
            <span class={GROUP}>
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
                <span class={cx(icon("sparkles", { size: "sm" }), ICON_SM)} aria-hidden="true" />
                <span>Draft Review</span>
                <span class={MUTED}>({draft()?.changes.length ?? 0})</span>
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
                          <div class={MUTED}>{change.path}</div>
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
                <span class={GROUP}>
                  <button
                    type="button"
                    class={ICON_BUTTON}
                    aria-label="Reload from disk"
                    onClick={() => {
                      void reload();
                    }}
                  >
                    <span class={cx(icon("refresh-cw"), ICON_MD)} aria-hidden="true" />
                  </button>
                  <span class={hintChip}>Re-read this theme from disk</span>
                </span>
                <span class={DIVIDER} aria-hidden="true" />
              </Show>
              <Show when={dirty() && !diverged()}>
                <span class={GROUP}>
                  <button
                    type="button"
                    class={ICON_BUTTON}
                    aria-label="Discard changes"
                    onClick={discard}
                  >
                    <span class={cx(icon("eraser"), ICON_MD)} aria-hidden="true" />
                  </button>
                  <span class={hintChip}>Drop the edits that have not been saved</span>
                </span>
                <span class={DIVIDER} aria-hidden="true" />
              </Show>
              <span class={GROUP_SM}>
                <button
                  type="button"
                  class={ICON_BUTTON}
                  aria-label="Undo"
                  disabled={!canUndo()}
                  onClick={() => undo()}
                >
                  <span class={cx(icon("undo-2"), ICON_MD)} aria-hidden="true" />
                </button>
                <span class={hintChip}>Undo</span>
              </span>
              <span class={DIVIDER_SM} aria-hidden="true" />
              <span class={GROUP_SM}>
                <button
                  type="button"
                  class={ICON_BUTTON}
                  aria-label="Redo"
                  disabled={!canRedo()}
                  onClick={() => redo()}
                >
                  <span class={cx(icon("redo-2"), ICON_MD)} aria-hidden="true" />
                </button>
                <span class={hintChip}>Redo</span>
              </span>
              <span class={DIVIDER_SM} aria-hidden="true" />
              <span class={GROUP}>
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
                  <span class={cx(icon("save"), ICON_MD)} aria-hidden="true" />
                </button>
                <span class={hintChip}>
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
            <p class={MUTED}>
              This theme is read-only here. Save your edits as a project theme in{" "}
              <code class={ui({ textStyle: "code" })}>spin/</code>.
            </p>
            <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
              <label for="save-copy-name" class={ui({ textStyle: "label" })}>
                Theme name
              </label>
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
                class={button({ tone: "primary" })}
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
