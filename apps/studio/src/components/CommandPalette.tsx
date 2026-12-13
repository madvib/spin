/**
 * The studio's command palette: one search over routes, themes, modes,
 * components, and tokens.
 *
 * A `studio-command-palette` element driven by the combobox machine. The
 * studio feeds it grouped rows; the pick it reports navigates, seats, or
 * switches — the machine owns open/highlight/select, the studio owns what
 * the rows mean.
 */

import { icon } from "spin/icons";
import { createEffect, createMemo, createSignal, onCleanup, Show } from "solid-js";
import { useNavigate } from "@solidjs/router";
import { combobox } from "@spinjs/runtime/combobox";
import type { ControllerFor } from "@spinjs/runtime/runtime";
import {
  activeModes,
  activeTree,
  library,
  registry,
  setActiveMode,
  setActiveName,
} from "../lib/store.ts";
import type { ModeChoice } from "../lib/store.ts";
import { ROUTES } from "../lib/routes.ts";
import { GROUPS } from "../routes/themes.tsx";
import { editorRouteFor } from "../lib/tokens.ts";
import { designLanguages, indexTree } from "@spinjs/theme";
import { componentHref } from "../lib/primitives.ts";
import { cx, mix, rem, sub, ui, vw } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { button, panel } from "spin/primitives";

interface PaletteRow {
  readonly value: string;
  readonly label: string;
  readonly group: string;
  readonly run: () => void;
}

const MODES: readonly { mode: ModeChoice; label: string }[] = [
  { mode: "light", label: "Light mode" },
  { mode: "dark", label: "Dark mode" },
  { mode: "system", label: "System mode" },
];

/** Whether the palette answers to the keypress. */
function paletteSignal(open: () => boolean, setOpen: (open: boolean) => void): void {
  const onKey = (event: KeyboardEvent): void => {
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return;
    event.preventDefault();
    setOpen(!open());
  };
  globalThis.addEventListener("keydown", onKey);
  onCleanup(() => globalThis.removeEventListener("keydown", onKey));
}

export default function CommandPalette() {
  const navigate = useNavigate();
  const [element, setElement] = createSignal<HTMLElementTagNameMap["studio-command-palette"]>();
  const [palette, setPalette] = createSignal<ControllerFor<typeof combobox> | undefined>(undefined);
  const [open, setOpen] = createSignal(false);
  paletteSignal(open, setOpen);

  const rows = createMemo((): readonly PaletteRow[] => {
    const out: PaletteRow[] = [];
    for (const route of ROUTES) {
      out.push({
        value: `route:${route.path}`,
        label: `${route.label} — ${route.description}`,
        group: "Areas",
        run: () => navigate(route.path),
      });
    }
    for (const [path, label, , desc] of GROUPS) {
      out.push({
        value: `token-group:${path}`,
        label: `${label} — ${desc}`,
        group: "Token Groups",
        run: () => navigate(path),
      });
    }
    out.push(
      {
        value: "token-group:/tokens/type/styles",
        label: "Type: Styles — named typography tuples & HTML element map",
        group: "Token Groups",
        run: () => navigate("/tokens/type/styles"),
      },
      {
        value: "token-group:/tokens/type/faces",
        label: "Type: Faces — Font families and curated pairings",
        group: "Token Groups",
        run: () => navigate("/tokens/type/faces"),
      },
      {
        value: "token-group:/tokens/type/ramps",
        label: "Type: Ramps — Size, weight, tracking, and leading scales",
        group: "Token Groups",
        run: () => navigate("/tokens/type/ramps"),
      },
    );
    const allThemes = registry() ?? [];
    const localThemes = allThemes.filter((t) => t.file !== null || !(t.name in designLanguages));
    const shownThemes = localThemes.length > 0 ? localThemes : allThemes;
    for (const theme of shownThemes) {
      out.push({
        value: `theme:${theme.name}`,
        label: `Switch brand: ${theme.name}`,
        group: "Brand & Mode",
        run: () => setActiveName(theme.name),
      });
    }
    for (const entry of MODES) {
      if (entry.mode !== "system" && !activeModes().includes(entry.mode)) continue;
      out.push({
        value: `mode:${entry.mode}`,
        label: entry.label,
        group: "Brand & Mode",
        run: () => setActiveMode(entry.mode),
      });
    }
    for (const comp of library() ?? []) {
      const title = comp.name
        .replace(/^component-/, "")
        .split("-")
        .map((word) => (word ? word[0]!.toUpperCase() + word.slice(1) : word))
        .join(" ");
      out.push({
        value: `component:${comp.name}`,
        label: `${title} (${comp.kind})`,
        group: "Components",
        run: () => navigate(componentHref(comp.name, "project")),
      });
    }
    const tree = (() => {
      try {
        return activeTree();
      } catch {
        return undefined;
      }
    })();
    if (tree !== undefined) {
      for (const leaf of Object.values(indexTree(tree).leaves)) {
        const path = leaf.path.join(".");
        const val =
          typeof leaf.value === "string" || typeof leaf.value === "number"
            ? ` · ${leaf.value}`
            : "";
        out.push({
          value: `token:${path}`,
          label: `${path}${val}`,
          group: "Tokens",
          run: () => navigate(editorRouteFor(path)),
        });
      }
    }
    return out;
  });

  const [filter, setFilter] = createSignal("");
  const visible = createMemo(() => {
    const query = filter().trim().toLowerCase();
    if (query === "") {
      return rows().filter(
        (row) =>
          row.group === "Areas" || row.group === "Token Groups" || row.group === "Brand & Mode",
      );
    }
    return rows()
      .filter(
        (row) =>
          row.label.toLowerCase().includes(query) ||
          row.group.toLowerCase().includes(query) ||
          row.value.toLowerCase().includes(query),
      )
      .slice(0, 48);
  });

  createEffect(() => {
    if (!open()) {
      setFilter("");
      return;
    }
    const el = element();
    const ctl = palette();
    if (el === undefined || ctl === undefined) return;
    // The list renders inside the open dialog: open the machine and focus
    // the input so typing filters immediately.
    ctl.commands.setOpen(true);
    el.focus();
  });
  return (
    <>
      <span
        class={ui({
          display: "inline-flex",
          alignItems: "center",
          borderRadius: tokens.radius.full,
          borderWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          backgroundColor: tokens.color.surface,
        })}
      >
        <button
          type="button"
          data-testid="command-palette-trigger"
          class={cx(
            button({ tone: "bare" }),
            ui({
              display: "inline-flex",
              height: tokens.spacing[8],
              width: { base: tokens.spacing[8], md: tokens.spacing[56], lg: tokens.spacing[64] },
              alignItems: "center",
              justifyContent: { base: "center", md: "start" },
              gap: tokens.spacing[2],
              borderRadius: tokens.radius.full,
              borderWidth: 0,
              borderStyle: "solid",
              borderColor: tokens.color.border,
              paddingInline: tokens.spacing[3],
              color: tokens.color.text_muted,
              transitionProperty: "colors",
              states: { hover: { backgroundColor: tokens.color.surface_sunken } },
            }),
          )}
          aria-label="Command palette"
          title="Search Brand, Tokens, Components, Diagnostics (Cmd+K)"
          onClick={() => setOpen(true)}
        >
          <span
            class={cx(
              icon("search"),
              ui({ height: tokens.spacing[4], width: tokens.spacing[4], flexShrink: 0 }),
            )}
            aria-hidden="true"
          />
          <span
            class={ui({
              display: { base: "none", md: "inline" },
              flex: 1,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              textAlign: "left",
              textStyle: "caption",
            })}
          >
            Search…
          </span>
          <kbd class={ui({ display: { base: "none", md: "inline" } })}>⌘K</kbd>
        </button>
      </span>
      <Show when={open()}>
        <div
          class={ui({
            position: "fixed",
            inset: 0,
            zIndex: tokens.z_index.modal,
            display: "flex",
            alignItems: "start",
            justifyContent: "center",
            backgroundColor: mix(tokens.color.surface, "transparent", 60),
            paddingTop: tokens.spacing[16],
          })}
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
          onKeyDown={(event: KeyboardEvent) => {
            if (event.key === "Escape") setOpen(false);
          }}
        >
          <dialog
            open
            data-testid="command-palette"
            aria-label="Command palette"
            class={cx(
              panel({}).root,
              ui({ width: rem(32), maxWidth: sub(vw(100), rem(2)), overflow: "hidden" }),
            )}
            onClose={() => setOpen(false)}
          >
            <studio-command-palette
              ref={(el) => {
                setElement(el);
              }}
              prop:receiveControllers={(value) => setPalette(value?.s)}
              prop:items={visible().map((row) => ({
                value: row.value,
                label: row.label,
                group: row.group,
              }))}
              on:input-value-change={(event: CustomEvent<{ inputValue: string }>) => {
                setFilter(event.detail.inputValue);
              }}
              on:value-change={(event: CustomEvent<{ value: readonly string[] }>) => {
                const picked = event.detail.value[0];
                const row = rows().find((entry) => entry.value === picked);
                setOpen(false);
                row?.run();
              }}
            />
          </dialog>
        </div>
      </Show>
    </>
  );
}
