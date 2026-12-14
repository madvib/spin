/**
 * The studio's own controls: the theme under edit and the mode it is shown in.
 * The preview surface scopes `data-theme`/`data-mode` to `[data-spin-preview]`
 * while the chrome stays in `studio`, so both bind with document sync off.
 */

import { createEffect, createResource } from "solid-js";
import { designLanguages } from "@spinjs/theme";
import {
  activeBrand,
  activeModes,
  activeName,
  modeChoice,
  setActiveMode,
  setActiveName,
  systemMode,
  type ModeChoice,
} from "../lib/store.ts";
import { fabCorner, setFabCorner, type FabCorner } from "../lib/overlay-sync.ts";
import { analyzeTheme, declaredModes } from "../lib/theme.ts";
import { tokenValue } from "../lib/overview.ts";
import { listProjectThemes } from "../lib/themes.ts";


/**
 * The project's themes, fetched once per session at module scope so every
 * consumer shares one fetch. Registry create/delete must refetch: a picker
 * offering yesterday's names would edit a theme the project no longer has.
 */
const [projectThemes, { refetch: refetchProjectThemes }] = createResource(
  listProjectThemes,
);

export { refetchProjectThemes };
/** The project themes as picker options: value, label, and served modes. */
export function themeOffered(): readonly { value: string; label: string; modes: string[] }[] {
  const all = projectThemes() ?? [];
  const locals = all.filter(
    (theme) => theme.file !== null || !(theme.name in designLanguages),
  );
  const shown = activeBrand() !== undefined && locals.length > 0 ? locals : all;
  return shown.map((theme) => ({
    value: theme.name,
    label: theme.name,
    modes: [...declaredModes(theme.text)],
  }));
}

/** Token path → custom property painted on each offered theme's swatch rows. */
const SWATCH_VARS: readonly (readonly [path: string, prop: string])[] = [
  ["color.surface", "--color-surface"],
  ["color.primary", "--color-primary"],
  ["color.on-primary", "--color-on-primary"],
  ["color.text", "--color-text"],
  ["color.border", "--color-border"],
];

/**
 * Paints each offered theme's swatches in its own colours. The TopBar sits
 * outside the preview scope, so project `[data-theme]` rules do not exist
 * there; resolved values are scoped to the picker's `data-swatch-theme` rows.
 */
export function paintThemeSwatches(): void {
  const themes = projectThemes() ?? [];
  let style = document.getElementById("studio-theme-swatches");
  if (style === null) {
    style = document.createElement("style");
    style.id = "studio-theme-swatches";
    document.head.appendChild(style);
  }
  const rules: string[] = [];
  for (const theme of themes) {
    const { tree } = analyzeTheme(theme.text);
    if (tree === undefined) continue;
    const mode = declaredModes(theme.text)[0] ?? "light";
    const decl = (path: string, prop: string): string => {
      const value = tokenValue(tree, mode, path);
      return value === undefined ? "" : `${prop}: ${value};`;
    };
    const body = SWATCH_VARS.map(([path, prop]) => decl(path, prop))
      .filter((part) => part !== "")
      .join(" ");
    rules.push(`[data-swatch-theme="${theme.name}"] { ${body} }`);
  }
  style.textContent = rules.join("\n");
}

/** The project theme picker; the selection drives the preview surface only. */
export function ThemePicker() {
  createEffect(() => paintThemeSwatches());
  return (
    <studio-theme-picker
      id="studio-theme-picker"
      prop:value={activeName()}
      prop:themes={themeOffered()}
      prop:syncDocument={false}
      on:value-change={(event: CustomEvent<{ value: string }>) => {
        setActiveName(event.detail.value);
      }}
    />
  );
}

/**
 * The mode control. A theme that serves a single mode disables the button
 * rather than letting the press lie.
 */
export function ModePicker() {
  return (
    <studio-mode-pill
      id="studio-mode-picker"
      prop:value={modeChoice()}
      prop:modes={[...activeModes()]}
      prop:hideWhenSingle={activeModes().length <= 1}
      prop:systemMode={systemMode()}
      prop:syncDocument={false}
      on:value-change={(event: CustomEvent<{ value: string }>) => {
        const next = event.detail.value;
        setActiveMode(next === "dark" || next === "system" ? next : "light");
      }}
    />
  );
}


export function FabCornerPicker() {
  const apply = (corner: string): void => {
    if (
      corner !== "top-left" &&
      corner !== "top-right" &&
      corner !== "bottom-left" &&
      corner !== "bottom-right"
    ) {
      return;
    }
    setFabCorner(corner as FabCorner);
  };
  return (
    <studio-fab-corner
      id="studio-fab-corner"
      prop:value={[fabCorner()]}
      on:value-change={(event: CustomEvent<{ value: readonly string[] }>) => {
        const next = event.detail.value[0];
        if (next !== undefined) apply(next);
      }}
    />
  );
}

export type { ModeChoice };
