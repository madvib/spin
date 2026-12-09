/**
 * The docs' search: every page, component, utility family, and token role
 * in one Mod+K dialog.
 *
 * The index is built once at module load from the same sources the pages
 * read — the nav groups, the markdown-backed guides' prose, the preset's
 * manifest and examples, the organization sections, and the theme's role
 * declarations — so a result cannot name a page, component, or token the
 * site does not have.
 */
import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import type { JSX } from "solid-js";
import { primitiveContracts } from "@spinjs/primitives/contracts";
import { examplesFor } from "@spinjs/primitives/fixtures";
import { RECIPE_SECTIONS } from "@spinjs/spinnaret/organization";
import { BASE_ROLES } from "@spinjs/theme";
import { COMPONENT_GROUPS, DOCS_GROUPS } from "./nav.ts";
import actionsMd from "../content/actions.md?raw";
import componentsMd from "../content/components.md?raw";
import controllersMd from "../content/controllers.md?raw";
import designSystemsMd from "../content/design-systems.md?raw";
import lintsMd from "../content/lints.md?raw";
import machinesMd from "../content/machines.md?raw";
import mcpMd from "../content/mcp.md?raw";
import spinSyntaxMd from "../content/spin-syntax.md?raw";
import spinTutorialMd from "../content/spin-tutorial.md?raw";
import startMd from "../content/start.md?raw";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { dialog, field } from "@spinjs/primitives";

export interface SearchEntry {
  readonly title: string;
  readonly subtitle?: string;
  readonly href: string;
  readonly category: "Guide" | "Component" | "Utility" | "Token";
  /** Guide prose used for matching; never rendered. */
  readonly body?: string;
}

const SEARCH_NOTES: Readonly<Record<string, string>> = {
  "/docs/getting-started/paths": "plugin, preset only, standalone Studio, CLI, MCP",
};

// The prose of the markdown-backed guides only, by route: the same modules
// those pages render. Guides without prose match on title and summary alone.
const GUIDE_BODY: Readonly<Record<string, string>> = {
  "/docs/getting-started/overview": startMd,
  "/docs/getting-started/design-systems": designSystemsMd,
  "/docs/components/overview": componentsMd,
  "/docs/components/spin-tutorial": spinTutorialMd,
  "/docs/components/spin-syntax": spinSyntaxMd,
  "/docs/components/controllers": controllersMd,
  "/docs/components/actions": actionsMd,
  "/docs/components/machines": machinesMd,
  "/docs/tooling/lints": lintsMd,
  "/docs/tooling/mcp": mcpMd,
};

function buildIndex(): readonly SearchEntry[] {
  const out: SearchEntry[] = [
    {
      title: "Studio",
      subtitle: "Edit the theme against a live page",
      href: "/studio",
      category: "Guide",
    },
    {
      title: "Playground",
      subtitle: "Live-editable HTML, utilities, and custom elements sandbox",
      href: "/playground",
      category: "Guide",
    },
  ];
  for (const group of DOCS_GROUPS) {
    for (const item of group.items) {
      out.push({
        title: item.title,
        subtitle: item.summary ?? SEARCH_NOTES[item.href],
        href: item.href,
        category: "Guide",
        body: GUIDE_BODY[item.href],
      });
    }
  }
  for (const group of COMPONENT_GROUPS) {
    for (const item of group.items) {
      const contract = primitiveContracts[item.name];
      const examples = examplesFor(item.name);
      const detail = [...(contract?.tags ?? []), ...(contract?.variants.slice(0, 4) ?? [])].join(
        " · ",
      );
      // The note and the vocabulary both narrow a query: searching "textarea"
      // must find the field component that owns the tag.
      const subtitle = [examples?.note, detail === "" ? undefined : detail]
        .filter((part): part is string => part !== undefined && part !== "")
        .join(" · ");
      out.push({
        title: item.name,
        subtitle: subtitle === "" ? undefined : subtitle,
        href: item.href,
        category: "Component",
      });
    }
  }
  for (const section of RECIPE_SECTIONS) {
    out.push({
      title: section.title,
      subtitle: section.blurb,
      href: "/docs/utilities/catalog",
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

const INDEX: readonly SearchEntry[] = buildIndex();

/** The entries matching the query, in index order. */
function search(query: string): readonly SearchEntry[] {
  const needle = query.trim().toLowerCase();
  if (needle === "") {
    const guides = INDEX.filter((e) => e.category === "Guide").slice(0, 4);
    const components = INDEX.filter((e) => e.category === "Component").slice(0, 8);
    const utilities = INDEX.filter((e) => e.category === "Utility").slice(0, 2);
    return [...guides, ...components, ...utilities];
  }
  const scored: { entry: SearchEntry; score: number }[] = [];
  for (const entry of INDEX) {
    const title = entry.title.toLowerCase();
    const sub = entry.subtitle?.toLowerCase() ?? "";
    const body = entry.body?.toLowerCase() ?? "";
    let score = 0;
    if (title === needle) score = 4;
    else if (title.startsWith(needle)) score = 3;
    else if (title.includes(needle)) score = 2;
    else if (sub.includes(needle) || body.includes(needle)) score = 1;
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

/**
 * The Mod+K dialog: a filter input over the index, with arrow-key travel,
 * Enter to go, and Escape or backdrop click to leave.
 */
export function SearchDialog(props: SearchDialogProps): JSX.Element {
  const [query, setQuery] = createSignal("");
  const [active, setActive] = createSignal(0);
  let dialogEl: HTMLDialogElement | undefined;
  let inputEl: HTMLInputElement | undefined;
  let trigger: HTMLElement | null = null;
  const hits = createMemo(() => search(query()));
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
        entry.category === "Guide"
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
      class={cx(dialog({}), ui({ width: "full", maxWidth: tokens.breakpoint.md }))}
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
            No matches for “{query()}”.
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
                      {item.entry.category}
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
