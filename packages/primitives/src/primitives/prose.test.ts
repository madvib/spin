import { test } from "bun:test";
import assert from "node:assert/strict";
import { compileProject } from "@spinjs/spinnaret";
import { minimalLanguage, resolveTheme } from "@spinjs/theme";

/**
 * The prose rhythm contract, read off the stylesheet a real compile emits:
 * one spacing step above every top-level block after the first (more above
 * a heading), nothing above the first or below the last, and the inner
 * padding of boxed blocks (blockquote, pre) untouched by that rhythm.
 * The bug this guards: blocks used to carry padding on both sides, so a
 * paragraph-to-heading transition counted the gap twice and the edge rules
 * stripped the quote/code inset when they were the first or last child.
 */
const SOURCE = `import { prose } from "@spinjs/primitives";
export const html = \`<article class="\${prose({})}"><h1>Title</h1><p>Body</p><h2>Section</h2><p>More</p><blockquote>Quote</blockquote><pre>code</pre></article>\`;`;

function emittedProseCss(): string {
  const out = compileProject(
    { "prose.test.ts": SOURCE },
    { minimal: minimalLanguage as never },
    "migration",
    {
      icons: {
        names: new Set(["activity"]),
        defaultStyle: "outline",
        closestName: () => null,
        stylesFor: () => ["outline"],
        glyphFor: () => ({ svg: "<path/>", viewBox: "0 0 24 24" }),
        sizeExists: () => true,
        sizes: ["sm"],
      },
    } as never,
  );
  assert.deepStrictEqual(out.diagnostics, []);
  assert.equal(out.fail, false);
  return out.css;
}

function ruleBody(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = css.match(new RegExp(`${escaped}\\{([^}]*)\\}`));
  assert(match !== null, `emitted CSS must carry a ${selector} rule`);
  return match[1] as string;
}

test("prose rhythm is single-sided: one step above each following block, more above headings", () => {
  const css = emittedProseCss();
  assert(ruleBody(css, ".prose > * + *").includes("margin-block-start:var(--spacing-4)"), ruleBody(css, ".prose > * + *"));
  assert(ruleBody(css, ".prose h1").includes("margin-block-start:var(--spacing-6)"), ruleBody(css, ".prose h1"));
  assert(ruleBody(css, ".prose h2").includes("margin-block-start:var(--spacing-6)"), ruleBody(css, ".prose h2"));
  assert(ruleBody(css, ".prose h3").includes("margin-block-start:var(--spacing-4)"), ruleBody(css, ".prose h3"));
  // The paragraph itself carries no block padding of its own: the sibling
  // step above is the only space between two paragraphs.
  assert(!ruleBody(css, ".prose p").includes("padding-block"), ruleBody(css, ".prose p"));
  assert(ruleBody(css, ".prose p + p").includes("margin-block-start:var(--spacing-4)"), ruleBody(css, ".prose p + p"));
  // The rule breathes evenly above and below, flush only at the edges
  // (handled above by the first/last-child rules): never hugging the
  // block that follows it.
  const hr = ruleBody(css, ".prose hr");
  assert(hr.includes("margin-block-start:var(--spacing-4)"), hr);
  assert(hr.includes("margin-block-end:var(--spacing-4)"), hr);
});

test("prose edges stay flush without stripping boxed inner padding", () => {
  const css = emittedProseCss();
  assert.equal(ruleBody(css, ".prose > :first-child"), "margin-block-start:0");
  assert.equal(ruleBody(css, ".prose > :last-child"), "margin-block-end:0");
  for (const selector of [".prose blockquote", ".prose pre"]) {
    const body = ruleBody(css, selector);
    assert(body.includes("padding-block:var(--spacing-2)"), `${selector}: ${body}`);
    assert(body.includes("padding-inline:var(--spacing-4)"), `${selector}: ${body}`);
  }
});

test("prose headings step down one size per level and text sits on the start axis", () => {
  const css = emittedProseCss();
  const theme = resolveTheme(minimalLanguage, "light");
  const sizes = ["h1", "h2", "h3", "h4", "h5", "h6"].map((tag) => {
    assert(ruleBody(css, `.prose ${tag}`).includes(`font-size:var(--element-${tag}-type-size)`));
    return Number.parseFloat(String(theme.values[`element.${tag}.type.size`]));
  });
  assert(sizes.every((size, i) => i === 0 || sizes[i - 1]! > size), sizes.join(", "));
  assert(ruleBody(css, ".prose").includes("text-align:start"), ruleBody(css, ".prose"));
  assert(
    ruleBody(css, ".prose figcaption").includes("text-align:start"),
    ruleBody(css, ".prose figcaption"),
  );
});

test("prose keeps its measure and wraps long words inside it", () => {
  const css = emittedProseCss();
  const base = ruleBody(css, ".prose");
  assert(base.includes("max-width:65ch"), base);
  assert(base.includes("overflow-wrap:anywhere"), base);
});
