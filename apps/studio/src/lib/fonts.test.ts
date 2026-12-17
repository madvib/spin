import { test } from "bun:test";
import assert from "node:assert/strict";
import {
  catalogQueryForFamily,
  firstFamily,
  fontFaceCss,
  injectFontFaces,
  managedFontUrl,
  scopedFontStack,
  type ManagedFontDeclaration,
} from "./fonts.ts";

test("firstFamily returns the first stack entry without quotes", () => {
  assert.equal(firstFamily('"Space Grotesk", sans-serif'), "Space Grotesk");
  assert.equal(firstFamily("{font.family.sans}"), "{font.family.sans}");
});

test("catalogQueryForFamily ignores aliases and generic system stacks", () => {
  assert.equal(catalogQueryForFamily("{font.family.sans}"), null);
  assert.equal(catalogQueryForFamily("system-ui"), null);
  assert.equal(catalogQueryForFamily('ui-serif, Georgia, serif'), null);
  assert.equal(catalogQueryForFamily('ui-monospace, monospace'), null);
  assert.equal(catalogQueryForFamily('"Inter", ui-sans-serif, system-ui, sans-serif'), "Inter");
});

const MANAGED: ManagedFontDeclaration = {
  family: "Space Grotesk",
  weight: "300 700",
  style: "normal",
  source: {
    provider: "fontsource",
    id: "space-grotesk",
    release: "5.3.1",
    subset: "latin",
    file: "latin-wght-normal.woff2",
    integrity: "sha256-BkCJBHb8EZirTeVx+2WN5EPE2FtmRm7AlTSoc3qxzp0=",
    license: { spdx: "OFL-1.1", source: "https://fontsource.org" },
  },
};
const DIGEST = "0640890476fc1198ab4de571fb658de443c4d85b66466ec09534a8737ab1ce9d";

test("managed faces resolve to the host's content-hashed asset URL", () => {
  assert.equal(
    managedFontUrl(MANAGED, "http://localhost:4321/app/"),
    `http://localhost:4321/app/spin-fonts/${DIGEST}.woff2`,
  );
});

test("a managed face injects under a theme-scoped family with its asset URL", () => {
  const css = fontFaceCss(MANAGED, { baseUrl: "http://localhost:4321/", scope: "night" });
  assert(css !== undefined);
  assert(css.includes('font-family: "Space Grotesk__spin_night";'), css);
  assert(css.includes(`url("http://localhost:4321/spin-fonts/${DIGEST}.woff2") format("woff2")`), css);
  assert(css.includes("font-weight: 300 700;"), css);
});

test("scoped stacks keep each theme isolated from another theme's global face", () => {
  const stack = '"Space Grotesk", ui-sans-serif, system-ui, sans-serif';
  const a = scopedFontStack(stack, [MANAGED], "brand-a");
  const b = scopedFontStack(stack, [MANAGED], "brand-b");
  assert.notEqual(a, b);
  assert(a.startsWith('"Space Grotesk__spin_brand-a", ui-sans-serif'), a);
  assert(b.startsWith('"Space Grotesk__spin_brand-b", ui-sans-serif'), b);
  assert(!a.includes('"Space Grotesk"'), "the global family is not used for a declared managed face");
  assert.equal(
    scopedFontStack('"Other Face", sans-serif', [MANAGED], "brand-a"),
    '"Other Face", sans-serif',
  );
});

test("raw faces keep their source while permitting theme scoping", () => {
  const css = fontFaceCss(
    { family: "Local Face", src: "url(/fonts/local.woff2) format(\"woff2\")", weight: "600" },
    { scope: "brand-a" },
  );
  assert(css !== undefined);
  assert(css.includes('font-family: "Local Face__spin_brand-a";'), css);
  assert(css.includes("url(/fonts/local.woff2) format(\"woff2\")"), css);
});

test("injectFontFaces appends a scoped managed face with the host asset URL", () => {
  const previousDocument = (globalThis as Record<string, unknown>)["document"];
  const previousLocation = (globalThis as Record<string, unknown>)["location"];
  const appended: Array<{ dataset: Record<string, string>; textContent: string }> = [];
  (globalThis as Record<string, unknown>)["document"] = {
    createElement() {
      return { dataset: {} as Record<string, string>, textContent: "" };
    },
    head: { appendChild(node: { dataset: Record<string, string>; textContent: string }) { appended.push(node); } },
  };
  (globalThis as Record<string, unknown>)["location"] = {
    origin: "http://127.0.0.1:4321",
    href: "http://127.0.0.1:4321/studio/",
    pathname: "/studio/",
    search: "",
  };
  try {
    injectFontFaces([MANAGED], "isolated-card");
    assert.equal(appended.length, 1);
    assert.equal(appended[0]!.dataset.draftFont, "Space Grotesk");
    assert(appended[0]!.textContent.includes('"Space Grotesk__spin_isolated-card"'));
    assert(appended[0]!.textContent.includes(`http://127.0.0.1:4321/spin-fonts/${DIGEST}.woff2`));
  } finally {
    if (previousDocument === undefined) delete (globalThis as Record<string, unknown>)["document"];
    else (globalThis as Record<string, unknown>)["document"] = previousDocument;
    if (previousLocation === undefined) delete (globalThis as Record<string, unknown>)["location"];
    else (globalThis as Record<string, unknown>)["location"] = previousLocation;
  }
});
