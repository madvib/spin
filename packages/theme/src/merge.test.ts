import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { mergeThemeDocuments } from "./merge.ts";
import type { ThemeDocument } from "./pipeline/types.ts";

const fontsOf = (doc: ThemeDocument): readonly Record<string, unknown>[] => {
  const extensions = doc["$extensions"] as Record<string, unknown>;
  const spin = extensions["spin"] as Record<string, unknown>;
  return spin["fonts"] as Record<string, unknown>[];
};

function doc(fonts: readonly Record<string, unknown>[], extra: Record<string, unknown> = {}): ThemeDocument {
  return {
    $extensions: {
      spin: {
        fonts,
        note: { keep: true },
      },
    },
    ...extra,
  } as ThemeDocument;
}

const REGULAR = { family: "Inter", src: "url(/inter-400.woff2)", weight: "400", style: "normal" };
const BOLD = { family: "Inter", src: "url(/inter-700.woff2)", weight: "700", style: "normal" };
const ITALIC = { family: "Inter", src: "url(/inter-400-italic.woff2)", weight: "400", style: "italic" };
const MONO = { family: "JetBrains Mono", src: "url(/mono.woff2)", weight: "400", style: "normal" };

test("font lists merge by face identity and keep sibling variants", () => {
  const merged = mergeThemeDocuments(
    doc([REGULAR, BOLD, ITALIC, MONO]),
    doc([
      { ...BOLD, src: "url(/inter-700-new.woff2)" },
      { family: "Inter", src: "url(/inter-600.woff2)", weight: "600", style: "normal" },
    ]),
  );
  const fonts = fontsOf(merged);
  deepStrictEqual(fonts.map((entry) => `${entry["family"]}:${entry["weight"]}:${entry["style"]}`), [
    "Inter:400:normal",
    "Inter:700:normal",
    "Inter:400:italic",
    "JetBrains Mono:400:normal",
    "Inter:600:normal",
  ]);
  deepStrictEqual(fonts[1]?.["src"], "url(/inter-700-new.woff2)");
  deepStrictEqual(
    (merged["$extensions"] as Record<string, Record<string, unknown>>)["spin"]?.["note"],
    { keep: true },
  );
});

test("font removal entries select a face or a whole family", () => {
  const removedFace = mergeThemeDocuments(doc([REGULAR, BOLD]), doc([{ family: "Inter", weight: "400", remove: true }]));
  deepStrictEqual(fontsOf(removedFace).map((entry) => entry["weight"]), ["700"]);

  const removedFamily = mergeThemeDocuments(doc([REGULAR, MONO]), doc([{ family: "Inter", remove: true }]));
  deepStrictEqual(fontsOf(removedFamily).map((entry) => entry["family"]), ["JetBrains Mono"]);
});

test("a subset distinguishes faces during merge", () => {
  const latin = {
    family: "Inter",
    weight: "400",
    source: {
      provider: "fontsource",
      id: "inter",
      release: "5.3.2",
      subset: "latin",
      file: "latin-400-normal.woff2",
      integrity: "sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
      license: { spdx: "OFL-1.1", source: "https://api.fontsource.org/v1/fonts/inter" },
    },
  };
  const latinExt = {
    ...latin,
    source: { ...latin.source, subset: "latin-ext", file: "latin-ext-400-normal.woff2" },
  };
  const merged = mergeThemeDocuments(doc([latin]), doc([latinExt]));
  deepStrictEqual(fontsOf(merged).length, 2);
});

test("other extension lists still replace as before", () => {
  const merged = mergeThemeDocuments(
    {
      $extensions: { other: { list: [1, 2, 3], keep: "yes" } },
    } as ThemeDocument,
    {
      $extensions: { other: { list: [4] } },
    } as ThemeDocument,
  );
  deepStrictEqual(
    (merged["$extensions"] as Record<string, Record<string, unknown>>)["other"],
    { list: [4], keep: "yes" },
  );
});
