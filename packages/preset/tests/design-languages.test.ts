import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { createGenerator } from "@unocss/core";
import { designLanguages, type ThemeDocument } from "@spinjs/theme";
import { spinPreset } from "../src/index.ts";

async function generateFor(markup: string, theme: ThemeDocument): Promise<string> {
  const uno = await createGenerator({
    presets: [spinPreset({ theme })],
  });
  return (await uno.generate(markup)).css;
}

function ruleDeclarations(
  css: string,
  matchSelector: string | ((selector: string) => boolean),
): Record<string, string> {
  const out: Record<string, string> = {};
  const testSelector = typeof matchSelector === "function"
    ? matchSelector
    : (selector: string) => selector.includes(matchSelector);
  const blockPattern = /([^{}]+)\{([^{}]+)\}/g;
  for (const match of css.matchAll(blockPattern)) {
    const selector = (match[1] ?? "").trim();
    const body = match[2] ?? "";
    if (!testSelector(selector)) continue;
    for (const entry of body.split(";")) {
      const colon = entry.indexOf(":");
      if (colon === -1) continue;
      const prop = entry.slice(0, colon).trim();
      const val = entry.slice(colon + 1).trim();
      if (prop !== "") out[prop] = val;
    }
  }
  return out;
}

test("neobrutalist buttons wear a strong frame, resting offset shadow, and collapse shadow onto footprint on hover and active", async () => {
  const css = await generateFor(
    '<button class="button-primary">Launch</button><button class="button-secondary">Docs</button><button class="button-danger">Stop</button><button class="button-ghost">Cancel</button><button class="button-bare">Raw</button>',
    designLanguages.neobrutalist,
  );
  const root = ruleDeclarations(css, ":root");
  deepStrictEqual(root["--color-border-control"], "var(--color-border-strong)");
  deepStrictEqual(root["--shadow-control"], "var(--shadow-md)");
  deepStrictEqual(root["--shadow-control-hover"], "none");
  deepStrictEqual(root["--shadow-control-active"], "none");
  deepStrictEqual(root["--button-hover-lift-x"], "4px");
  deepStrictEqual(root["--button-hover-lift-y"], "4px");
  deepStrictEqual(root["--button-active-x"], "4px");
  deepStrictEqual(root["--button-active-y"], "4px");
  const primary = ruleDeclarations(css, (s) => s.endsWith(".button-primary"));
  deepStrictEqual(primary["border-color"], "var(--color-primary)");
  const secondary = ruleDeclarations(css, (s) => s.endsWith(".button-secondary"));
  deepStrictEqual(secondary["border-color"], "var(--color-border-control)");
  const danger = ruleDeclarations(css, (s) => s.endsWith(".button-danger"));
  deepStrictEqual(danger["border-color"], "var(--color-semantic-error)");

  const hover = ruleDeclarations(css, (s) => s.startsWith(":is(button") && !s.includes(".button-ghost") && !s.includes(".button-bare") && s.includes(":hover"));
  deepStrictEqual(hover["box-shadow"], "var(--shadow-control-hover)");
  deepStrictEqual(
    hover["transform"],
    "translate(var(--button-hover-lift-x, 0), var(--button-hover-lift-y, 0))",
  );
  const active = ruleDeclarations(css, (s) => s.startsWith(":is(button") && !s.includes(".button-ghost") && !s.includes(".button-bare") && s.includes(":active"));
  deepStrictEqual(active["box-shadow"], "var(--shadow-control-active)");
  deepStrictEqual(
    active["transform"],
    "translate(var(--button-active-x, 0), var(--button-active-y, 0))",
  );
  const ghostActive = ruleDeclarations(css, ".button-ghost:active");
  deepStrictEqual(ghostActive["box-shadow"], "none");
  deepStrictEqual(ghostActive["transform"], "none");

  const bareActive = ruleDeclarations(css, ".button-bare:active");
  deepStrictEqual(bareActive["box-shadow"], "none");
  deepStrictEqual(bareActive["transform"], "none");
});

test("material buttons rest on a subtle shadow and settle flat when pressed while keeping variant borders", async () => {
  const css = await generateFor(
    '<button class="button-primary">Save</button>',
    designLanguages.material,
  );
  const root = ruleDeclarations(css, ":root");
  deepStrictEqual(root["--shadow-control"], "var(--shadow-sm)");
  deepStrictEqual(root["--shadow-control-active"], "none");

  const primary = ruleDeclarations(css, (s) => s.endsWith(".button-primary"));
  deepStrictEqual(primary["border-color"], "var(--color-primary)");
});

test("glassmorphic surfaces emit optical backdrop-filter blur and paint-free variants clear it", async () => {
  const uno = await createGenerator({
    presets: [
      spinPreset({
        themes: { default: designLanguages.glassmorphic },
      }),
    ],
  });
  const { css } = await uno.generate(
    '<card class="card-ghost">A</card><div class="panel">B</div><dialog open>C</dialog><button class="button-ghost">D</button><button class="button-bare">E</button>',
  );
  const root = ruleDeclarations(css, ":root");
  deepStrictEqual(root["--surface-blur"], "16px");

  for (const matcher of [
    (s: string) => s === "card",
    (s: string) => s === ".panel",
    (s: string) => s === "dialog",
    (s: string) => s.startsWith(":is(button") && s.endsWith('[role="button"]))'),
  ]) {
    const found = ruleDeclarations(css, matcher);
    deepStrictEqual(found["backdrop-filter"], "blur(var(--surface-blur))");
    deepStrictEqual(found["-webkit-backdrop-filter"], "blur(var(--surface-blur))");
  }

  const cardGhost = ruleDeclarations(css, (s) => s === "card.card-ghost");
  deepStrictEqual(cardGhost["backdrop-filter"], "none");
  deepStrictEqual(cardGhost["-webkit-backdrop-filter"], "none");
  const ghost = ruleDeclarations(css, (s) => s.endsWith(".button-ghost"));
  deepStrictEqual(ghost["backdrop-filter"], "none");
  deepStrictEqual(ghost["-webkit-backdrop-filter"], "none");

  const bare = ruleDeclarations(css, (s) => s === ".button-bare");
  deepStrictEqual(bare["backdrop-filter"], "none");
  deepStrictEqual(bare["-webkit-backdrop-filter"], "none");
});

test("multi-theme stylesheets preserve fallback borders for edge-free languages alongside neobrutalist and glassmorphic", async () => {
  const uno = await createGenerator({
    presets: [spinPreset({ themes: designLanguages })],
  });
  const { css } = await uno.generate('<button class="button-primary">Ship</button><span class="type-brand">spin</span>');
  const primary = ruleDeclarations(css, (s) => s.endsWith(".button-primary"));
  deepStrictEqual(primary["border-color"], "var(--color-primary)");
  const hover = ruleDeclarations(css, (s) => s.startsWith(":is(button") && !s.includes(".button-ghost") && !s.includes(".button-bare") && s.includes(":hover"));
  deepStrictEqual(
    hover["transform"],
    "translate(var(--button-hover-lift-x, 0), var(--button-hover-lift-y, 0))",
  );
  const brand = ruleDeclarations(css, ".type-brand");
  deepStrictEqual(brand["font-family"], "var(--font-style-brand-family)");
  deepStrictEqual(brand["font-size"], "var(--font-style-brand-size)");
  deepStrictEqual(brand["font-weight"], "var(--font-style-brand-weight)");
  deepStrictEqual(brand["letter-spacing"], "var(--font-style-brand-tracking)");
  deepStrictEqual(brand["line-height"], "var(--font-style-brand-leading)");
});
