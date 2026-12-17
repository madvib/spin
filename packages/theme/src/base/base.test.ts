import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { basePreflights, fontFaces, fontIntegrityDigestHex, managedFontKey, readFonts } from "./index.ts";
import { documentDefaults } from "./css.ts";
import type { FontResult } from "./fonts.ts";

/**
 * The document a theme makes before any component exists.
 *
 * The tests below are about the two things a theme author would get wrong:
 * declaring a font in a way that does not load, and declaring one the system
 * silently ignores.
 */

const INTER = {
  family: "Inter",
  src: "url(/fonts/inter.woff2)",
  display: "swap",
} as const;

const SPACE_GROTESK = {
  family: "Space Grotesk",
  weight: "300 700",
  style: "normal",
  display: "swap",
  unicodeRange: "U+0000-00FF,U+2000-206F",
  source: {
    provider: "fontsource",
    id: "space-grotesk",
    release: "5.3.1",
    subset: "latin",
    axes: ["wght"],
    file: "latin-wght-normal.woff2",
    integrity: "sha256-BkCJBHb8EZirTeVx+2WN5EPE2FtmRm7AlTSoc3qxzp0=",
    license: {
      spdx: "OFL-1.1",
      source: "https://api.fontsource.org/v1/fonts/space-grotesk",
    },
  },
} as const;

test("a declared font becomes one @font-face block", () => {
  const { fonts } = readFonts({ $extensions: { spin: { fonts: [INTER] } } });
  const css = fontFaces({ fonts, issues: [] });
  assert(css.startsWith("@font-face {"), css);
  assert(css.includes('font-family: "Inter"'), css);
  assert(css.includes("src: url(/fonts/inter.woff2)"), css);
  assert(css.includes("font-display: swap"), css);
});

test("a theme that declares no fonts emits nothing", () => {
  deepStrictEqual(readFonts({}).fonts, []);
  deepStrictEqual(fontFaces(readFonts({})), "");
  deepStrictEqual(fontFaces(readFonts({ $extensions: {} })), "");
});

test("combined themes keep the weight and italic faces of a shared family", () => {
  const css = fontFaces({
    fonts: [
      INTER,
      { ...INTER, weight: "700", src: "url(/fonts/bold.woff2)" },
      { ...INTER, style: "italic", src: "url(/fonts/italic.woff2)" },
      { ...INTER, weight: "400", style: "normal" },
    ],
    issues: [],
  });
  const faces = css.split("@font-face").slice(1);
  deepStrictEqual(faces.length, 3);
  assert(faces.some((face) => face.includes("url(/fonts/inter.woff2)")));
  assert(faces.some((face) => face.includes("url(/fonts/bold.woff2)") && face.includes("font-weight: 700")));
  assert(faces.some((face) => face.includes("url(/fonts/italic.woff2)") && face.includes("font-style: italic")));
});

test("a malformed font is reported, not dropped", () => {
  // The failure this exists to prevent: a font the studio silently ignores is
  // one the author never learns is missing.
  const result = readFonts({
    $extensions: {
      spin: { fonts: [INTER, { family: "Broken" }, { src: "url(/x.woff2)" }] },
    },
  });
  deepStrictEqual(result.fonts.length, 1, "the sound declaration survives");
  deepStrictEqual(result.issues.length, 2, "one issue per malformed entry");
  const paths = result.issues.map((issue) => issue.path);
  assert(paths.includes("$extensions.spin.fonts[1].src"), paths.join(", "));
  assert(paths.includes("$extensions.spin.fonts[2].family"), paths.join(", "));
});

test("an invalid font-display is refused", () => {
  const result: FontResult = readFonts({
    $extensions: {
      spin: { fonts: [{ ...INTER, display: "whenever" }] },
    },
  });
  deepStrictEqual(result.fonts, []);
  deepStrictEqual(result.issues.length, 1);
});

test("document defaults spend theme tokens and nothing else", () => {
  const css = documentDefaults();
  assert(css.includes("var(--font-family-sans)"), css);
  assert(css.includes("var(--color-text)"), css);
  assert(css.includes("var(--color-surface)"), css);
  assert(css.includes("::selection"), css);
  assert(
    css.includes("scrollbar-color: var(--color-border-strong) var(--color-surface-sunken)"),
    css,
  );
  // A default that hardcoded a value would be a house style, not an identity.
  assert(!/#[0-9a-f]{3,6}/i.test(css), `no literals in: ${css}`);
});
test("the base reset removes list markers from bare ul/ol", () => {
  const css = documentDefaults();
  assert(/ul[\s\S]*?\{[^}]*list-style[^}]*none/i.test(css), css);
  assert(/ul[\s\S]*?\{[^}]*padding[^}]*0/i.test(css), css);
  const scoped = css.match(/^[^{]*\{[^}]*list-style[^}]*none[^}]*\}/m)?.[0] ?? "";
  assert(!/body|h1|blockquote/.test(scoped), `list reset stays on lists: ${scoped}`);
});

test("the theme contributes document layers below the components", () => {
  const providers = basePreflights({
    $extensions: { spin: { fonts: [INTER] } },
  });
  const names = providers.map((provider) => provider.name);
  assert(names.includes("theme/document-defaults"), names.join(", "));
  assert(names.includes("theme/fonts"), names.join(", "));
  for (const provider of providers) {
    assert(provider.order < 0, `${provider.name} must sit below the utilities`);
  }
  const fonts = providers.find((provider) => provider.name === "theme/fonts");
  deepStrictEqual(
    fonts?.getCSS(),
    fontFaces(
      readFonts({
        $extensions: { spin: { fonts: [INTER] } },
      }),
    ),
  );
});

test("a theme with no fonts still contributes its defaults", () => {
  const providers = basePreflights({});
  const fonts = providers.find((provider) => provider.name === "theme/fonts");
  deepStrictEqual(fonts?.getCSS(), "", "the font layer is present but empty");
  const defaults = providers.find((provider) => provider.name === "theme/document-defaults");
  assert((defaults?.getCSS().length ?? 0) > 0, "defaults are unconditional");
});

test("a managed font keeps its pinned source and resolves its asset URL", () => {
  const result = readFonts({
    $extensions: { spin: { fonts: [SPACE_GROTESK] } },
  });
  deepStrictEqual(result.issues, []);
  deepStrictEqual(result.fonts.length, 1);
  const font = result.fonts[0]!;
  assert("source" in font);
  deepStrictEqual(
    managedFontKey(font),
    "fontsource/space-grotesk@5.3.1/latin-wght-normal.woff2",
  );
  const pending = fontFaces(result);
  assert(
    pending.includes(
      'src: url("spin-font:fontsource/space-grotesk@5.3.1/latin-wght-normal.woff2") format("woff2");',
    ),
    pending,
  );
  assert(pending.includes("unicode-range: U+0000-00FF,U+2000-206F;"), pending);
  const resolved = fontFaces(result, {
    url: () => "/assets/spin-fonts/bkCJBHb8.woff2",
  });
  assert(
    resolved.includes('src: url("/assets/spin-fonts/bkCJBHb8.woff2") format("woff2");'),
    resolved,
  );
});

test("a managed font rejects an unpinned release, dual sources and a range on a static file", () => {
  const unpinned = {
    ...SPACE_GROTESK,
    source: { ...SPACE_GROTESK.source, release: "latest" },
  };
  const latest = readFonts({ $extensions: { spin: { fonts: [unpinned] } } });
  assert(
    latest.issues.some((issue) => issue.path.endsWith(".source.release")),
    latest.issues.map((issue) => issue.path).join(", "),
  );

  const dual = readFonts({
    $extensions: { spin: { fonts: [{ ...SPACE_GROTESK, src: "url(/x.woff2)" }] } },
  });
  assert(dual.issues.some((issue) => issue.message.includes("either src or source")));

  const staticRange = readFonts({
    $extensions: {
      spin: {
        fonts: [
          {
            ...SPACE_GROTESK,
            source: { ...SPACE_GROTESK.source, axes: undefined, file: "latin-400-normal.woff2" },
          },
        ],
      },
    },
  });
  assert(
    staticRange.issues.some((issue) => issue.message.includes("static font file cannot declare a weight range")),
    staticRange.issues.map((issue) => issue.message).join(", "),
  );
});

test("a subset distinguishes faces with the same family, weight and style", () => {
  const latin = SPACE_GROTESK;
  const latinExt = {
    ...SPACE_GROTESK,
    unicodeRange: "U+0100-02BA",
    source: {
      ...SPACE_GROTESK.source,
      subset: "latin-ext",
      file: "latin-ext-wght-normal.woff2",
    },
  };
  const css = fontFaces({
    fonts: readFonts({ $extensions: { spin: { fonts: [latin, latinExt] } } }).fonts,
    issues: [],
  });
  deepStrictEqual(css.split("@font-face").length - 1, 2);
  assert(css.includes("latin-ext-wght-normal.woff2"), css);
  assert(css.includes("unicode-range: U+0100-02BA;"), css);
});

test("managed faces default to font-display swap and keep explicit choices", () => {
  const noDisplay: Record<string, unknown> = structuredClone(SPACE_GROTESK);
  delete noDisplay["display"];
  const defaulted = fontFaces({
    fonts: readFonts({ $extensions: { spin: { fonts: [noDisplay] } } }).fonts,
    issues: [],
  });
  assert(defaulted.includes("font-display: swap;"), defaulted);
  const explicit = fontFaces({
    fonts: readFonts({
      $extensions: { spin: { fonts: [{ ...SPACE_GROTESK, display: "optional" }] } },
    }).fonts,
    issues: [],
  });
  assert(explicit.includes("font-display: optional;"), explicit);
  assert(
    fontIntegrityDigestHex(SPACE_GROTESK.source.integrity) ===
      "0640890476fc1198ab4de571fb658de443c4d85b66466ec09534a8737ab1ce9d",
    "integrity decodes to the fixture's content digest",
  );
});
