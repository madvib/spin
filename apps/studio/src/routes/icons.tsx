/**
 * Icons — pick glyphs from the installed collections and keep chosen ones
 * in the project's library. Glyph bodies render as given, never as
 * utility classes; the daemon writes kept glyphs with their attribution.
 */

import {
  createEffect,
  createMemo,
  createResource,
  createSignal,
  For,
  Match,
  onCleanup,
  Show,
  Switch,
} from "solid-js";
import ValueInput from "../components/demos/ValueInput.tsx";
import LinkToggle from "../components/demos/LinkToggle.tsx";
import { Marker } from "../components/Concern.tsx";
import {
  attributionText,
  collectionsIn,
  type IconEntry,
  type IconGlyph,
  iconMarkup,
  iconUtility,
  loadIconCatalog,
  loadIconCollections,
  loadIconGlyph,
  loadSavedIcons,
  removeSavedIcon,
  type SavedIcon,
  saveSavedIcon,
  searchIcons,
} from "../lib/icons.ts";
import { createLockstep, type Lockstep } from "../lib/lockstep.ts";
import { activeMode, activeTree } from "../lib/store.ts";
import { groupTokens } from "../lib/tokens.ts";

import { autoFill, cx, inset, pct, rem, ui, v } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { iconBox } from "../components/icon-box.primitive.ts";
import { button } from "spin/primitives";

interface Step {
  readonly step: string;
  readonly value: string;
}
function cssLength(value: string): string {
  return /^\d*\.?\d+$/.test(value) ? `${value}px` : value;
}
type IconTab = "available" | "library";

const COPIED_MS = 1200;
const MUTED = ui({ color: tokens.color.text_muted });
const TRUNC_LABEL = ui({
  display: "block",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  textStyle: "label",
});
const TRUNC_CAPTION_MUTED = ui({
  display: "block",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  textStyle: "caption",
  color: tokens.color.text_muted,
});
const ICON_CHIP = ui({
  display: "flex",
  flexShrink: 0,
  alignItems: "center",
  justifyContent: "center",
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_sunken,
  padding: tokens.spacing[2],
});
const NAME_STACK = ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[1],
  minWidth: 0,
  flex: 1,
});
const GLYPH_BOX = ui({
  width: v("--glyph-box", tokens.spacing[6]),
  height: v("--glyph-box", tokens.spacing[6]),
});
const GLYPH_SVG = ui({
  display: "block",
  width: v("--glyph-box", tokens.spacing[6]),
  height: v("--glyph-box", tokens.spacing[6]),
});
const REMOVE_BTN = cx(button({ tone: "secondary", size: "sm" }), ui({ flexShrink: 0, textStyle: "caption" }));
const TAB_BASE = ui({
  borderRadius: tokens.radius.sm,
  paddingInline: tokens.spacing[3],
  paddingBlock: tokens.spacing[1],
  textStyle: "caption-emphasized",
  transitionProperty: "colors",
});
const TAB_ON = ui({ backgroundColor: tokens.color.surface, boxShadow: tokens.shadow.sm });
const TAB_OFF = MUTED;
const PILL_BASE = ui({
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  paddingInline: tokens.spacing[2],
  paddingBlock: tokens.spacing[1],
  textStyle: "caption",
});
const PILL_ON = ui({
  borderColor: tokens.color.primary,
  backgroundColor: tokens.color.primary,
  color: tokens.color.on_primary,
});
const PILL_OFF = ui({ backgroundColor: tokens.color.surface, color: tokens.color.text_muted });
const CODE_MUTED = ui({ textStyle: "code", color: tokens.color.text_muted });
const TRUNC = ui({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" });
const SECTION_HEAD = ui({
  display: "flex",
  alignItems: "center",
  justifyContent: "between",
  gap: tokens.spacing[4],
});
const FLEX_CENTER_2 = ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] });
const PAD_4 = ui({ padding: tokens.spacing[4] });
const SR_ONLY = ui({
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  whiteSpace: "nowrap",
  clipPath: inset(pct(50)),
});

function GridSwitch(props: {
  results: readonly IconEntry[];
  loading: boolean;
  errored: boolean;
  emptyQuery: string;
  copied: string | null;
  chosen: IconEntry | null;
  box: string;
  onChoose: (entry: IconEntry) => void;
}) {
  return (
    <Switch
      fallback={
        <ul
          class={ui({
            display: "grid",
            gap: tokens.spacing[2],
            gridTemplateColumns: autoFill(rem(5.75)),
          })}
        >
          <For each={props.results}>
            {(entry) => (
              <li class={ui({ margin: 0 })}>
                <button
                  type="button"
                  class={cx(
                    button({ tone: "bare" }),
                    ui({
                      display: "flex",
                      width: "full",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: tokens.spacing[2],
                      borderRadius: tokens.radius.md,
                      borderWidth: tokens.border.width,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                      backgroundColor: tokens.color.surface_raised,
                      padding: tokens.spacing[2],
                      color: tokens.color.text_muted,
                      states: { hover: { borderColor: tokens.color.primary } },
                    }),
                    props.copied === iconUtility(entry) ||
                    (props.chosen?.collection === entry.collection &&
                      props.chosen?.name === entry.name)
                      ? ui({
                          borderColor: tokens.color.primary,
                          borderWidth: tokens.border.width_2,
                        })
                      : null,
                  )}
                  aria-label={`Copy ${iconUtility(entry)}`}
                  onClick={() => props.onChoose(entry)}
                >
                  <Glyph entry={entry} box={props.box} />
                  <span
                    class={ui({
                      width: "full",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      textAlign: "center",
                      textStyle: "caption",
                    })}
                  >
                    {props.copied === iconUtility(entry) ? "copied" : entry.name}
                  </span>
                </button>
              </li>
            )}
          </For>
        </ul>
      }
    >
      <Match when={props.loading}>
        <p class={MUTED}>loading catalogue…</p>
      </Match>
      <Match when={props.errored}>
        <p class={MUTED}>No glyphs. Is the API running?</p>
      </Match>
      <Match when={props.results.length === 0}>
        <p class={MUTED}>
          {props.emptyQuery.trim() === ""
            ? "This collection is empty."
            : `No glyph name contains “${props.emptyQuery.trim()}”.`}
        </p>
      </Match>
    </Switch>
  );
}

function SavedIdentity(props: { icon: SavedIcon; box: string }) {
  return (
    <>
      <span class={ICON_CHIP}>
        <span
          class={cx(iconBox(), GLYPH_BOX)}
          style={{ "--glyph-box": props.box }}
          aria-hidden="true"
          innerHTML={props.icon.markup}
        />
      </span>
      <span class={NAME_STACK}>
        <span class={TRUNC_LABEL}>{props.icon.name}</span>
        <span class={TRUNC_CAPTION_MUTED}>{attributionText(props.icon.attribution)}</span>
      </span>
    </>
  );
}

function LibraryBrowser(props: {
  saved: readonly SavedIcon[] | undefined;
  query: string;
  box: string;
  onSelect: (icon: SavedIcon) => void;
  onUnkeep: (name: string) => void;
}) {
  const filtered = createMemo(() => {
    const list = props.saved ?? [];
    const q = props.query.trim().toLowerCase();
    if (q === "") return list;
    return list.filter(
      (icon) =>
        icon.name.toLowerCase().includes(q) ||
        (icon.attribution.collection ?? "").toLowerCase().includes(q),
    );
  });
  return (
    <Switch
      fallback={
        <div
          class={ui({ display: "grid", gap: tokens.spacing[3], gridTemplateColumns: { sm: 2 } })}
        >
          <For each={filtered()}>
            {(icon) => (
              <div class={PAD_4}>
                <div class={SECTION_HEAD}>
                  <button
                    type="button"
                    class={cx(
                      button({ tone: "bare" }),
                      ui({
                        display: "flex",
                        alignItems: "center",
                        gap: tokens.spacing[3],
                        minWidth: 0,
                        flex: 1,
                        textAlign: "left",
                      }),
                    )}
                    onClick={() => props.onSelect(icon)}
                  >
                    <SavedIdentity icon={icon} box={props.box} />
                  </button>
                  <button
                    type="button"
                    class={REMOVE_BTN}
                    aria-label={`Remove ${icon.name} from the library`}
                    onClick={() => props.onUnkeep(icon.name)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            )}
          </For>
        </div>
      }
    >
      <Match when={props.saved === undefined}>
        <p class={MUTED}>reading the library…</p>
      </Match>
      <Match when={(props.saved ?? []).length === 0}>
        <div
          class={ui({
            display: "flex",
            flexDirection: "column",
            gap: tokens.spacing[1],
            padding: tokens.spacing[5],
          })}
        >
          <p class={ui({ textStyle: "body" })}>No saved icons in this project yet</p>
          <p class={MUTED}>
            Select any glyph in the Available tab and press “Keep in library” to vendor its SVG into
            spin/icons/.
          </p>
        </div>
      </Match>
      <Match when={filtered().length === 0}>
        <p class={MUTED}>
          {`No saved icon matches “${props.query.trim()}”.`}
        </p>
      </Match>
    </Switch>
  );
}

function BrowserContent(props: {
  tab: IconTab;
  query: string;
  results: readonly IconEntry[];
  loading: boolean;
  errored: boolean;
  copied: string | null;
  chosen: IconEntry | null;
  box: string;
  onChoose: (entry: IconEntry) => void;
  saved: readonly SavedIcon[] | undefined;
  onSelectSaved: (icon: SavedIcon) => void;
  onUnkeep: (name: string) => void;
}) {
  return (
    <Show
      when={props.tab === "available"}
      fallback={
        <LibraryBrowser
          saved={props.saved}
          query={props.query}
          box={props.box}
          onSelect={props.onSelectSaved}
          onUnkeep={props.onUnkeep}
        />
      }
    >
      <GridSwitch
        results={props.results}
        loading={props.loading}
        errored={props.errored}
        emptyQuery={props.query}
        copied={props.copied}
        chosen={props.chosen}
        box={props.box}
        onChoose={props.onChoose}
      />
    </Show>
  );
}

function InspectorAside(props: {
  chosen: IconEntry | null;
  steps: readonly Step[];
  box: string;
  kept: boolean;
  copied: string | null;
  notice: string | null;
  onCopy: (entry: IconEntry) => void;
  onKeep: (entry: IconEntry) => void;
  saved: readonly SavedIcon[] | undefined;
  onUnkeep: (name: string) => void;
  onOpenLibrary: () => void;
  sizes: Lockstep;
}) {
  const groupValues = createMemo(() => props.sizes.rows().map((r) => r.value));
  return (
    <aside
      class={ui({
        display: "flex",
        flexDirection: "column",
        gap: tokens.spacing[8],
        minHeight: 0,
        flex: 1,
        overflowY: "auto",
        borderRadius: tokens.radius.lg,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        backgroundColor: tokens.color.surface_raised,
        padding: { base: tokens.spacing[5], sm: tokens.spacing[6] },
      })}
    >
      <Show when={props.chosen} keyed>
        {(entry) => (
          <section
            class={ui({
              display: "flex",
              flexDirection: "column",
              gap: tokens.spacing[4],
              borderRadius: tokens.radius.lg,
              borderWidth: tokens.border.width,
              borderStyle: "solid",
              borderColor: tokens.color.border,
              backgroundColor: tokens.color.surface,
              padding: tokens.spacing[4],
            })}
          >
            <div
              class={ui({
                display: "flex",
                alignItems: "start",
                justifyContent: "between",
                gap: tokens.spacing[3],
                flexWrap: "wrap",
              })}
            >
              <div
                class={ui({
                  display: "flex",
                  flexDirection: "column",
                  gap: tokens.spacing[1],
                  minWidth: 0,
                })}
              >
                <p class={TRUNC}>
                  {entry.collection} · {entry.name}
                </p>
                <span class={cx(TRUNC, CODE_MUTED)}>{iconUtility(entry)}</span>
              </div>
              <div
                class={ui({
                  display: "flex",
                  alignItems: "center",
                  gap: tokens.spacing[2],
                  flexWrap: "wrap",
                })}
              >
                <button
                  type="button"
                  class={button({ tone: "secondary", size: "sm" })}
                  onClick={() => props.onCopy(entry)}
                >
                  {props.copied === iconUtility(entry) ? "Copied" : "Copy utility"}
                </button>
                <button
                  type="button"
                  class={button({ size: "sm" })}
                  onClick={() => props.onKeep(entry)}
                >
                  {props.kept ? "Replace in library" : "Keep in library"}
                </button>
              </div>
            </div>
            <div class={ui({ display: "grid", gridTemplateColumns: 3, gap: tokens.spacing[3] })}>
              <For each={props.steps}>
                {(step) => {
                  const currentVal = () => props.sizes.shown(`icon.${step.step}`, step.value);
                  return (
                    <div
                      class={ui({
                        display: "flex",
                        flexDirection: "column",
                        gap: tokens.spacing[1],
                        alignItems: "center",
                        justifyContent: "end",
                        borderRadius: tokens.radius.md,
                        borderWidth: tokens.border.width,
                        borderStyle: "solid",
                        borderColor: tokens.color.border,
                        backgroundColor: tokens.color.surface_sunken,
                        padding: tokens.spacing[3],
                      })}
                    >
                      <Glyph entry={entry} box={cssLength(currentVal())} />
                      <span class={ui({ textStyle: "code" })}>{step.step}</span>
                      <span class={CODE_MUTED}>{currentVal()}</span>
                    </div>
                  );
                }}
              </For>
            </div>
            <Show when={props.notice !== null}>
              <p class={MUTED} role="status">
                {props.notice}
              </p>
            </Show>
            <Show when={props.copied !== null}>
              <p class={SR_ONLY} role="status">
                copied <code class={ui({ textStyle: "code" })}>{props.copied}</code>
              </p>
            </Show>
          </section>
        )}
      </Show>
      <section class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[4] })}>
        <div class={SECTION_HEAD}>
          <div class={FLEX_CENTER_2}>
            <Marker />
            <h2 class={ui({ textStyle: "title" })}>Glyph sizes</h2>
          </div>
          <LinkToggle group="icon" ratio={props.sizes.activeRatio()} />
        </div>
        <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
          <For each={props.sizes.rows()}>
            {(row) => {
              const stepName = () => row.path.slice("icon.".length);
              const liveVal = () => props.sizes.shown(row.path, row.value);
              return (
                <div class={PAD_4}>
                  <div
                    class={ui({
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "between",
                      gap: tokens.spacing[3],
                      flexWrap: "wrap",
                    })}
                  >
                    <div
                      class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[3] })}
                    >
                      <Show when={props.chosen} keyed>
                        {(entry) => (
                          <div
                            class={ui({
                              display: "flex",
                              height: tokens.spacing[10],
                              width: tokens.spacing[10],
                              flexShrink: 0,
                              alignItems: "center",
                              justifyContent: "center",
                              borderRadius: tokens.radius.md,
                              borderWidth: tokens.border.width,
                              borderStyle: "solid",
                              borderColor: tokens.color.border,
                              backgroundColor: tokens.color.surface,
                              padding: tokens.spacing[2],
                            })}
                          >
                            <Glyph entry={entry} box={cssLength(liveVal())} />
                          </div>
                        )}
                      </Show>
                      <div
                        class={ui({
                          display: "flex",
                          flexDirection: "column",
                          gap: tokens.spacing[1],
                        })}
                      >
                        <span class={ui({ textStyle: "label" })}>{stepName()}</span>
                        <span class={CODE_MUTED}>{row.path}</span>
                      </div>
                    </div>
                    <ValueInput
                      id={`token-${row.path}`}
                      value={row.value}
                      type={row.type}
                      label={row.path}
                      group={groupValues()}
                      variable={row.variable}
                      onCommit={(value) => props.sizes.commit(row.path, value)}
                      onPreview={(value) => props.sizes.preview(row.path, value)}
                      onCancel={props.sizes.abandon}
                      proposed={liveVal()}
                    />
                  </div>
                </div>
              );
            }}
          </For>
        </div>
      </section>
      <section class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
        <div class={SECTION_HEAD}>
          <div class={FLEX_CENTER_2}>
            <Marker />
            <h2 class={ui({ textStyle: "title" })}>Saved icons</h2>
          </div>
          <div class={FLEX_CENTER_2}>
            <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
              {props.saved?.length ?? 0} kept
            </span>
            <Show when={(props.saved?.length ?? 0) > 0}>
              <button
                type="button"
                class={cx(
                  button({ tone: "bare" }),
                  ui({ textStyle: "caption", color: tokens.color.text_muted }),
                )}
                onClick={props.onOpenLibrary}
              >
                Open library
              </button>
            </Show>
          </div>
        </div>
        <Switch
          fallback={
            <ul class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
              <For each={props.saved ?? []}>
                {(icon) => (
                  <li
                    class={ui({
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "between",
                      gap: tokens.spacing[3],
                      borderRadius: tokens.radius.md,
                      borderWidth: tokens.border.width,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                      backgroundColor: tokens.color.surface,
                      padding: tokens.spacing[3],
                    })}
                  >
                    <div
                      class={ui({
                        display: "flex",
                        alignItems: "center",
                        gap: tokens.spacing[3],
                        minWidth: 0,
                        flex: 1,
                      })}
                    >
                      <SavedIdentity icon={icon} box={props.box} />
                    </div>
                    <button
                      type="button"
                      class={REMOVE_BTN}
                      aria-label={`Remove ${icon.name} from the library`}
                      onClick={() => props.onUnkeep(icon.name)}
                    >
                      Remove
                    </button>
                  </li>
                )}
              </For>
            </ul>
          }
        >
          <Match when={props.saved === undefined}>
            <p class={MUTED}>reading the library…</p>
          </Match>
          <Match when={(props.saved ?? []).length === 0}>
            <p class={MUTED}>Nothing kept yet.</p>
          </Match>
        </Switch>
      </section>
    </aside>
  );
}

export default function IconsPage() {
  // Live `icon` group: editing a size redraws the grid; linked rows resize together.
  const iconSizes = createLockstep(
    () => groupTokens(activeTree(), [["icon"]], activeMode()),
    "icon",
  );
  const steps = createMemo<readonly Step[]>(() =>
    iconSizes.rows().map((row) => ({
      step: row.path.slice("icon.".length),
      value: row.value,
    })),
  );

  const [catalog] = createResource(loadIconCatalog);
  const [installed] = createResource(loadIconCollections);
  const [saved, { refetch: refetchSaved }] = createResource(loadSavedIcons);
  // Keep resolved lists on screen during a background refetch (no Suspense teardown).
  const currentCatalog = () => (catalog.state === "refreshing" ? catalog.latest : catalog());
  const currentSaved = () => (saved.state === "refreshing" ? saved.latest : saved());
  const [tab, setTab] = createSignal<IconTab>("available");
  const [picked, setPicked] = createSignal("");
  const [query, setQuery] = createSignal("");
  const [size, setSize] = createSignal("md");
  const [copied, setCopied] = createSignal<string | null>(null);
  const [chosen, setChosen] = createSignal<IconEntry | null>(null);
  const [notice, setNotice] = createSignal<string | null>(null);
  let copiedFor: ReturnType<typeof globalThis.setTimeout> | undefined;
  onCleanup(() => clearTimeout(copiedFor));

  const collections = createMemo(() => collectionsIn(currentCatalog() ?? []));

  const rows = createMemo(() => {
    const all = currentCatalog() ?? [];
    const pick = picked();
    return pick === "" ? all : all.filter((entry) => entry.collection === pick);
  });

  const results = createMemo(() => searchIcons(rows(), query()));

  const activeGlyph = createMemo(() => chosen() ?? results()[0] ?? null);

  const box = createMemo(() => {
    const named = steps().find((step) => step.step === size());
    const raw = named ? iconSizes.shown(`icon.${named.step}`, named.value) : tokens.icon.md;
    return cssLength(raw);
  });

  const kept = createMemo(() =>
    (currentSaved() ?? []).some((icon) => icon.name === activeGlyph()?.name),
  );
  async function copy(entry: IconEntry): Promise<void> {
    const utility = iconUtility(entry);
    try {
      await navigator.clipboard.writeText(utility);
    } catch {
      // No clipboard access (permission): claim no copy.
      return;
    }
    setCopied(utility);
    clearTimeout(copiedFor);
    copiedFor = globalThis.setTimeout(() => setCopied(null), COPIED_MS);
  }

  async function keep(entry: IconEntry): Promise<void> {
    const glyph = await loadIconGlyph(entry);
    if (glyph === null) {
      setNotice(`No glyph “${entry.name}” in ${entry.collection}.`);
      return;
    }
    const collection = installed()?.find((candidate) => candidate.prefix === entry.collection);
    const result = await saveSavedIcon(entry.name, iconMarkup(glyph), {
      collection: entry.collection,
      author: collection?.author ?? null,
      license: collection?.license ?? null,
    });
    if (result.error !== null) {
      setNotice(result.error);
      return;
    }
    refetchSaved();
    setNotice(`Kept “${entry.name}” in the library.`);
  }

  async function unkeep(name: string): Promise<void> {
    const result = await removeSavedIcon(name);
    if (result.error !== null) {
      setNotice(result.error);
      return;
    }
    refetchSaved();
    setNotice(`Removed “${name}” from the library.`);
  }

  const selectSaved = (icon: SavedIcon) => {
    const collection = icon.attribution.collection ?? "lucide";
    const entry: IconEntry = { collection, name: icon.name };
    setChosen(entry);
    void copy(entry);
  };

  return (
    <div
      data-studio-chrome=""
      class={ui({
        display: "flex",
        minHeight: 0,
        minWidth: 0,
        flex: 1,
        flexDirection: "column",
        backgroundColor: tokens.color.surface,
      })}
    >
      <header
        class={ui({
          display: "flex",
          flexDirection: "column",
          gap: tokens.spacing[2],
          flexShrink: 0,
          borderBottomWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          backgroundColor: tokens.color.surface_raised,
          paddingInline: { base: tokens.spacing[4], sm: tokens.spacing[6] },
          paddingBlock: tokens.spacing[3],
        })}
      >
        <div
          class={ui({
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "between",
            gap: tokens.spacing[3],
          })}
        >
          <div
            class={ui({
              display: "flex",
              alignItems: "center",
              gap: tokens.spacing[3],
              flexWrap: "wrap",
            })}
          >
            <h1 class={ui({ textStyle: "display" })}>Icons</h1>
            <div
              role="tablist"
              aria-label="Icon view"
              class={ui({
                display: "flex",
                alignItems: "center",
                gap: tokens.spacing[2],
                flexShrink: 0,
                borderRadius: tokens.radius.md,
                borderWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: tokens.color.border,
                backgroundColor: tokens.color.surface_sunken,
                padding: tokens.spacing[1],
              })}
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab() === "available"}
                class={cx(button({ tone: "bare" }), TAB_BASE, tab() === "available" ? TAB_ON : TAB_OFF)}
                onClick={() => setTab("available")}
              >
                Available ({results().length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab() === "library"}
                class={cx(button({ tone: "bare" }), TAB_BASE, tab() === "library" ? TAB_ON : TAB_OFF)}
                onClick={() => setTab("library")}
              >
                Library ({(currentSaved() ?? []).length})
              </button>
            </div>
          </div>
          <div
            class={ui({
              display: "flex",
              alignItems: "center",
              gap: tokens.spacing[2],
              minWidth: 0,
              flex: 1,
              flexWrap: "wrap",
              justifyContent: "end",
            })}
          >
            <input
              type="search"
              aria-label="Search icons"
              class={ui({ minWidth: rem(12), maxWidth: tokens.breakpoint.md, flex: 1 })}
              placeholder={
                tab() === "library"
                  ? "Search saved project icons…"
                  : `Search ${currentCatalog()?.length ?? "…"} glyph names…`
              }
              value={query()}
              onInput={(event) => setQuery(event.currentTarget.value)}
            />
            <div
              class={ui({
                display: "flex",
                alignItems: "center",
                gap: tokens.spacing[2],
                flexShrink: 0,
              })}
              role="group"
              aria-label="Glyph size"
            >
              <For each={steps()}>
                {(step) => (
                  <button
                    type="button"
                    class={cx(
                      button({ tone: "secondary", size: "sm" }),
                      size() === step.step
                        ? ui({ borderColor: tokens.color.primary })
                        : ui({
                            borderWidth: tokens.border.width,
                            borderStyle: "solid",
                            borderColor: tokens.color.border,
                          }),
                    )}
                    onClick={() => setSize(step.step)}
                  >
                    {step.step}
                  </button>
                )}
              </For>
            </div>
          </div>
        </div>
        <Show when={tab() === "available"}>
          <div
            class={ui({
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: tokens.spacing[2],
            })}
          >
            <button
              type="button"
              class={cx(button({ tone: "bare" }), PILL_BASE, picked() === "" ? PILL_ON : PILL_OFF)}
              onClick={() => setPicked("")}
            >
              All
            </button>
            <For each={collections()}>
              {(collection) => (
                <button
                  type="button"
                  class={cx(button({ tone: "bare" }), PILL_BASE, picked() === collection ? PILL_ON : PILL_OFF)}
                  onClick={() => setPicked(collection)}
                >
                  {collection}
                </button>
              )}
            </For>
          </div>
        </Show>
      </header>

      <studio-split-pane
        class={ui({
          display: "flex",
          minHeight: 0,
          flex: 1,
          padding: { base: tokens.spacing[4], sm: tokens.spacing[6] },
        })}
      >
        <div
          slot="primary"
          class={ui({
            minHeight: 0,
            minWidth: 0,
            flex: 1,
            height: "full",
            overflowY: "auto",
            paddingRight: tokens.spacing[2],
          })}
        >
          <BrowserContent
            tab={tab()}
            query={query()}
            results={results()}
            loading={currentCatalog() === undefined}
            errored={catalog.error !== undefined}
            copied={copied()}
            chosen={activeGlyph()}
            box={box()}
            onChoose={(entry) => {
              setChosen(entry);
              void copy(entry);
            }}
            saved={currentSaved()}
            onSelectSaved={selectSaved}
            onUnkeep={(name) => void unkeep(name)}
          />
        </div>
        <div
          slot="secondary"
          class={ui({
            display: "flex",
            height: "full",
            minHeight: 0,
            flexDirection: "column",
            paddingLeft: tokens.spacing[2],
          })}
        >
          <InspectorAside
            chosen={activeGlyph()}
            steps={steps()}
            box={box()}
            kept={kept()}
            copied={copied()}
            notice={notice()}
            onCopy={(entry) => void copy(entry)}
            onKeep={(entry) => void keep(entry)}
            saved={currentSaved()}
            onUnkeep={(name) => void unkeep(name)}
            onOpenLibrary={() => setTab("library")}
            sizes={iconSizes}
          />
        </div>
      </studio-split-pane>
    </div>
  );
}
/**
 * Loads via a plain signal, not `createResource`: a resource here would
 * suspend the page on every search keystroke while bodies arrive.
 */
function Glyph(props: { entry: IconEntry; box: string }) {
  const [glyph, setGlyph] = createSignal<IconGlyph | null>(null);
  createEffect(() => {
    const current = props.entry;
    setGlyph(null);
    let cancelled = false;
    onCleanup(() => {
      cancelled = true;
    });
    void loadIconGlyph(current).then((loaded) => {
      if (!cancelled && loaded !== null) setGlyph(loaded);
    });
  });
  return (
    <Show
      when={glyph()}
      keyed
      fallback={
        <span
          class={cx(GLYPH_BOX, ui({ display: "block" }))}
          style={{ "--glyph-box": props.box }}
          aria-hidden="true"
        />
      }
    >
      {(ready) => (
        <svg
          viewBox={`0 0 ${ready.width} ${ready.height}`}
          class={GLYPH_SVG}
          style={{ "--glyph-box": props.box }}
          aria-hidden="true"
          innerHTML={ready.body}
        />
      )}
    </Show>
  );
}
