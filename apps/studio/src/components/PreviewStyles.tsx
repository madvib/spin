// Injects the preview stylesheet, scoped to its own `data-theme` so theme
// variables never leak into the surrounding tool.

import { createEffect, createResource, Show } from "solid-js";
import type { Mode, TokenTree } from "@spinjs/theme";
import studioTheme from "../../theme.json" with { type: "json" };
import { previewCssSafely, previewKey } from "../lib/preview.ts";
import { activeMode, activeName, activeTree, themeText } from "../lib/store.ts";
import { analyzeTheme } from "../lib/theme.ts";
import { groupTokens } from "../lib/tokens.ts";
import { alert } from "studio-ui/primitives";

const ISOLATED_GROUPS: string[][] = [
  ["spacing"],
  ["radius"],
  ["font", "size"],
  ["motion", "duration"],
  ["motion", "easing"],
];

function extractScaleDeclarations(tree: TokenTree | undefined, mode: Mode): string {
  if (tree === undefined) return "";
  const rows = groupTokens(tree, ISOLATED_GROUPS, mode);
  return rows
    .filter((row) => row.value !== "")
    .map((row) => `${row.variable}: ${row.value};`)
    .join(" ");
}

const STUDIO_CHROME_VARS = (() => {
  const parsed = analyzeTheme(JSON.stringify(studioTheme));
  return extractScaleDeclarations(parsed.tree, "light");
})();

const FAILURE_ALERT = alert({ tone: "danger" });

const rangeThumb = (pseudo: string) =>
  `input[type="range"]${pseudo} { -webkit-appearance: none; appearance: none; width: var(--spacing-4, 1rem); height: var(--spacing-4, 1rem); border-radius: 50%; background-color: var(--color-surface); border: var(--border-width, 1px) solid var(--color-primary); cursor: pointer; }`;
export default function PreviewStyles() {
  const [css] = createResource(
    () => previewKey(themeText(), activeName(), activeTree()),
    (key) => previewCssSafely(key.text, key.name),
  );

  // Show the daemon's reason, not just that the theme failed.
  const failure = () => {
    const rendered = css();
    return typeof rendered === "object" ? rendered.error : undefined;
  };
  const previewHost = () =>
    document.querySelector<HTMLElement>("[data-spin-preview][data-theme][data-mode]");

  createEffect(() => {
    const host = previewHost();
    const rendered = css();
    const ready = !css.loading && typeof rendered === "string";
    host?.removeAttribute("data-preview-ready");
    if (!ready || rendered === undefined) return;
    let tag = document.getElementById("spin-preview");
    if (!tag) {
      tag = document.createElement("style");
      tag.id = "spin-preview";
      // Before the chrome sheet: the tool's sheet must win specificity ties.
      const first = document.head.querySelector('link[rel="stylesheet"], style:not(#spin-preview)');
      if (first?.parentNode === document.head) {
        document.head.insertBefore(tag, first);
      } else {
        document.head.appendChild(tag);
      }
    }
    tag.textContent = rendered;
    host?.setAttribute("data-preview-ready", "");
  });

  createEffect(() => {
    const tree = activeTree();
    const mode = activeMode();
    const name = activeName();
    let iso = document.getElementById("studio-layout-isolation");
    if (!iso) {
      iso = document.createElement("style");
      iso.id = "studio-layout-isolation";
      document.head.appendChild(iso);
    }
    const specimenVars = extractScaleDeclarations(tree, mode);
    iso.textContent = [
      `[data-studio-chrome] { ${STUDIO_CHROME_VARS} }`,
      rangeThumb("::-webkit-slider-thumb"),
      rangeThumb("::-moz-range-thumb"),
      specimenVars === ""
        ? ""
        : `[data-spin-preview][data-theme="${name}"], [data-spin-preview][data-theme="${name}"] [data-studio-specimen] { ${specimenVars} }`,
    ].join("\n");
  });

  return (
    <Show when={failure()}>
      {(message) => (
        <div role="alert" class={FAILURE_ALERT.root}>
          <div class={FAILURE_ALERT.body}>
            <p class={FAILURE_ALERT.description}>This theme does not build: {message()}</p>
          </div>
        </div>
      )}
    </Show>
  );
}
