// The search index derives from the same sources the pages read, so a
// result cannot name a page, component, or token the site does not have.
import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import type { JSX } from "solid-js";
import { BASE_ROLES } from "@spinjs/theme";
import { CATALOG } from "./catalog.ts";
import { ALL_DOCS_PAGES } from "./nav.ts";
import { plainInline, propertyGroups, STYLE_CONTROLS } from "../pages/docs/utilities/property-groups.ts";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { dialog, field } from "minimal-ui/primitives";

export interface SearchEntry {
  readonly title: string;
  readonly subtitle?: string;
  readonly href: string;
  readonly category: "Docs" | "Component" | "Utility" | "Token";
  readonly groupLabel?: string;
}

type GuideBodies = Readonly<Record<string, string>>;

let guideBodies: Promise<GuideBodies> | undefined;

function loadGuideBodies(): Promise<GuideBodies> {
  return guideBodies ??= fetch(`${import.meta.env.BASE_URL}search.json`).then((response) => {
    if (!response.ok) throw new Error(`Search index: ${response.status}`);
    return response.json();
  });
}

function buildIndex(): readonly SearchEntry[] {
  const out: SearchEntry[] = [
    {
      title: "Studio",
      subtitle: "Try Studio with a sample project in your browser",
      href: "/studio",
      category: "Docs",
    },
    {
      title: "Playground",
      subtitle: "Edit an example and preview the result",
      href: "/playground",
      category: "Docs",
    },
  ];
  for (const page of ALL_DOCS_PAGES) {
    out.push({
      title: page.title,
      subtitle: page.summary,
      href: page.href,
      category: "Docs",
      groupLabel: page.groupLabel,
    });
  }
  for (const entry of CATALOG.entries) {
    const detail = [...(entry.tags ?? []), ...(entry.variants?.slice(0, 4) ?? [])].join(" · ");
    const subtitle = [entry.note.replaceAll("`", ""), detail].filter(Boolean).join(" · ");
    out.push({
      title: entry.title,
      subtitle: subtitle === "" ? undefined : subtitle,
      href: entry.docsHref,
      category: "Component",
    });
  }
  for (const group of propertyGroups) {
    out.push({
      title: group.title,
      subtitle: plainInline(group.blurb),
      href: `/docs/utilities/catalog#${group.id}`,
      category: "Utility",
    });
  }
  for (const control of STYLE_CONTROLS) {
    out.push({
      title: control.name,
      subtitle: plainInline(control.description),
      href: "/docs/utilities/catalog#controls",
      category: "Utility",
    });
  }
  for (const role of BASE_ROLES) {
    out.push({
      title: role.path,
      subtitle: role.doc,
      href: "/docs/theme/reference",
      category: "Token",
    });
  }
  return out;
}

function search(query: string, index: readonly SearchEntry[], bodies: GuideBodies | undefined): readonly SearchEntry[] {
  const needle = query.trim().toLowerCase();
  if (needle === "") {
    const docs = index.filter((e) => e.category === "Docs").slice(0, 4);
    const components = index.filter((e) => e.category === "Component").slice(0, 8);
    const utilities = index.filter((e) => e.category === "Utility").slice(0, 2);
    return [...docs, ...components, ...utilities];
  }
  const scored: { entry: SearchEntry; score: number }[] = [];
  for (const entry of index) {
    const title = entry.title.toLowerCase();
    const sub = entry.subtitle?.toLowerCase() ?? "";
    let score = 0;
    if (title === needle) score = 4;
    else if (title.startsWith(needle)) score = 3;
    else if (title.includes(needle)) score = 2;
    else if (sub.includes(needle) || bodies?.[entry.href]?.includes(needle)) score = 1;
    if (score > 0) scored.push({ entry, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 20).map((item) => item.entry);
}

export interface SearchDialogProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onNavigate: (href: string) => void;
}

export function SearchDialog(props: SearchDialogProps): JSX.Element {
  const [query, setQuery] = createSignal("");
  const [active, setActive] = createSignal(0);
  const [bodies, setBodies] = createSignal<GuideBodies>();
  const [failed, setFailed] = createSignal(false);
  let dialogEl: HTMLDialogElement | undefined;
  let inputEl: HTMLInputElement | undefined;
  let trigger: HTMLElement | null = null;
  const index = buildIndex();
  const hits = createMemo(() => search(query(), index, bodies()));
  const clampedActive = createMemo(() => Math.min(active(), Math.max(0, hits().length - 1)));
  const grouped = createMemo(() => {
    const groups: { label: string; items: { entry: SearchEntry; idx: number }[] }[] = [
      { label: "Docs", items: [] },
      { label: "Components", items: [] },
      { label: "Utilities", items: [] },
      { label: "Tokens", items: [] },
    ];
    hits().forEach((entry, idx) => {
      const label =
        entry.category === "Docs"
          ? "Docs"
          : entry.category === "Component"
            ? "Components"
            : entry.category === "Utility"
              ? "Utilities"
              : "Tokens";
      groups.find((g) => g.label === label)?.items.push({ entry, idx });
    });
    return groups.filter((g) => g.items.length > 0);
  });

  createEffect(() => {
    if (!dialogEl) return;
    if (props.open) {
      if (!dialogEl.open) {
        setFailed(false);
        void loadGuideBodies().then(setBodies, () => {
          guideBodies = undefined;
          setFailed(true);
        });
        trigger = document.activeElement as HTMLElement | null;
        dialogEl.showModal();
        setQuery("");
        setActive(0);
        inputEl?.focus();
      }
    } else {
      if (dialogEl.open) {
        dialogEl.close();
        if (trigger && trigger.isConnected) trigger.focus();
        trigger = null;
      }
    }
  });

  createEffect(() => {
    const idx = clampedActive();
    if (hits().length === 0) return;
    document.getElementById(`docs-search-option-${idx}`)?.scrollIntoView({ block: "nearest" });
  });

  return (
    <dialog
      ref={(el: HTMLDialogElement) => (dialogEl = el)}
      class={cx(dialog({}).root, ui({ width: "full", maxWidth: tokens.breakpoint.md }))}
      aria-label="Search documentation"
      onClose={() => props.onClose()}
      onCancel={(e: Event) => {
        e.preventDefault();
        props.onClose();
      }}
      onClick={(e: MouseEvent) => {
        if (e.target === e.currentTarget) props.onClose();
      }}
    >
      <input
        ref={(el) => (inputEl = el)}
        type="search"
        role="combobox"
        aria-expanded="true"
        aria-controls="docs-search-listbox"
        aria-activedescendant={
          hits().length > 0 ? `docs-search-option-${clampedActive()}` : undefined
        }
        aria-autocomplete="list"
        aria-label="Search documentation"
        placeholder="Search pages, components, utilities, tokens..."
        class={cx(field({}), ui({ width: "full" }))}
        value={query()}
        onInput={(e) => {
          setQuery(e.currentTarget.value);
          setActive(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((cur) => Math.min(cur + 1, Math.max(hits().length - 1, 0)));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((cur) => Math.max(cur - 1, 0));
          } else if (e.key === "Home") {
            e.preventDefault();
            setActive(0);
          } else if (e.key === "End") {
            e.preventDefault();
            setActive(Math.max(0, hits().length - 1));
          } else if (e.key === "Enter") {
            e.preventDefault();
            const hit = hits()[clampedActive()];
            if (hit) props.onNavigate(hit.href);
            else if (!bodies() && guideBodies) {
              const pending = query();
              void guideBodies.then(() => {
                const first = hits()[0];
                if (first && props.open && query() === pending) props.onNavigate(first.href);
              }, () => setFailed(true));
            }
          } else if (e.key === "Escape") {
            e.preventDefault();
            props.onClose();
          }
        }}
      />
      <ul
        id="docs-search-listbox"
        role="listbox"
        aria-label="Search results"
        class={ui({
          listStyleType: "none",
          margin: 0,
          padding: 0,
          maxHeight: tokens.spacing[64],
          overflowY: "auto",
          scrollbarWidth: "none",
        })}
      >
        <Show when={hits().length === 0}>
          <li
            role="presentation"
            class={ui({
              paddingInline: tokens.spacing[3],
              paddingBlock: tokens.spacing[6],
              textAlign: "center",
              color: tokens.color.text_muted,
            })}
          >
            {failed() ? "Couldn’t load the guides. Reopen search to try again."
              : bodies() ? `No matches for “${query()}”.` : "Searching guides…"}
          </li>
        </Show>
        <For each={grouped()}>
          {(group) => (
            <>
              <li
                role="presentation"
                class={ui({
                  paddingInline: tokens.spacing[2],
                  paddingTop: tokens.spacing[2],
                  paddingBottom: tokens.spacing[1],
                  color: tokens.color.text_muted,
                })}
              >
                {group.label}
              </li>
              <For each={group.items}>
                {(item) => (
                  <li
                    id={`docs-search-option-${item.idx}`}
                    role="option"
                    aria-selected={item.idx === clampedActive()}
                    onMouseMove={() => setActive(item.idx)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => props.onNavigate(item.entry.href)}
                    class={cx(
                      ui({
                        display: "flex",
                        cursor: "pointer",
                        alignItems: "baseline",
                        justifyContent: "between",
                        gap: tokens.spacing[3],
                        borderRadius: tokens.radius.sm,
                        paddingInline: tokens.spacing[3],
                        paddingBlock: tokens.spacing[2],
                      }),
                      item.idx === clampedActive()
                        ? ui({ backgroundColor: tokens.color.surface_raised })
                        : ui({ color: tokens.color.text_muted }),
                    )}
                  >
                    <span class={ui({ minWidth: 0 })}>
                      <span
                        class={ui({
                          display: "block",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          textStyle: "code",
                        })}
                      >
                        {item.entry.title}
                      </span>
                      <Show when={item.entry.subtitle}>
                        <span
                          class={ui({
                            display: "block",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            textStyle: "caption",
                          })}
                        >
                          {item.entry.subtitle}
                        </span>
                      </Show>
                    </span>
                    <span
                      class={ui({
                        flexShrink: 0,
                        textStyle: "caption",
                        textTransform: "uppercase",
                        color: tokens.color.text_muted,
                      })}
                    >
                      {item.entry.groupLabel ?? item.entry.category}
                    </span>
                  </li>
                )}
              </For>
            </>
          )}
        </For>
      </ul>
    </dialog>
  );
}
