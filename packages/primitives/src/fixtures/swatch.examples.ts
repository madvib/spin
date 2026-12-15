import { swatch } from "@spinjs/primitives";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import type { ClassDoc, FixtureExample } from "./example.ts";

export type SwatchExample = FixtureExample;

/**
 * Swatch examples — a tile that carries information, not decoration.
 *
 * A swatch shows a real color with the metadata a reader needs to use it:
 * the token it came from, what the token is for, and a text sample set in
 * the color itself so its legibility on the surface is visible at a glance.
 * Pointing `--swatch` at a theme color variable (`var(--color-primary)`)
 * makes the tile follow the theme; a literal value works the same way.
 * Alpha is shown honestly — the page shows through a translucent fill.
 */

export const swatchFixtureNote =
  "A color tile with its metadata: the token, its role, and a text sample in the color. Point --swatch at a theme token and it follows the theme.";

export const SWATCH_CLASSES: readonly ClassDoc[] = [
  {
    name: "swatch({})",
    kind: "Base",
    description: "Color tile; strong edge keeps pale fills legible, painted from the --swatch variable",
  },
  {
    name: 'size: "sm"',
    kind: "Variant",
    description: "Small tile for inline rows and legends",
  },
  {
    name: 'size: "md"',
    kind: "Variant",
    description: "Default tile for token rows and pickers",
  },
  {
    name: 'size: "lg"',
    kind: "Variant",
    description: "Large tile for palettes",
  },
];

interface TokenRow {
  readonly label: string;
  readonly fill: string;
  readonly code: string;
  readonly role: string;
  readonly ink: string;
  readonly inkClass: string;
}

const ROWS: readonly TokenRow[] = [
  {
    label: "Primary",
    fill: "var(--color-primary)",
    code: "color.primary",
    role: "Actions, links and selection",
    ink: "tokens.color.primary",
    inkClass: ui({ marginInlineStart: "auto", textStyle: "body-emphasized", color: tokens.color.primary }),
  },
  {
    label: "Success",
    fill: "var(--color-semantic-success)",
    code: "color.semantic.success",
    role: "Confirmations and healthy state",
    ink: "tokens.color.semantic.success",
    inkClass: ui({
      marginInlineStart: "auto",
      textStyle: "body-emphasized",
      color: tokens.color.semantic.success,
    }),
  },
  {
    label: "Error",
    fill: "var(--color-semantic-error)",
    code: "color.semantic.error",
    role: "Destructive actions and failures",
    ink: "tokens.color.semantic.error",
    inkClass: ui({
      marginInlineStart: "auto",
      textStyle: "body-emphasized",
      color: tokens.color.semantic.error,
    }),
  },
];

const tokenRow = (row: TokenRow): string =>
  `<div class="${ui({ display: "flex", alignItems: "center", gap: tokens.spacing[3], width: "full" })}">
      <swatch style="--swatch: ${row.fill}" class="${swatch({ size: "md" })}" aria-label="${row.label}"></swatch>
      <div class="${ui({ display: "flex", flexDirection: "column", minWidth: 0 })}">
        <code class="${ui({ textStyle: "code" })}">${row.code}</code>
        <span class="${ui({ textStyle: "caption", color: tokens.color.text_muted })}">${row.role}</span>
      </div>
      <span class="${row.inkClass}" aria-hidden="true">Aa</span>
    </div>`;

const tokenRowSource = (row: TokenRow): string =>
  `<div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[3], width: "full" })}>
      <swatch style="--swatch: ${row.fill}" class={swatch({ size: "md" })} aria-label="${row.label}"></swatch>
      <div class={ui({ display: "flex", flexDirection: "column", minWidth: 0 })}>
        <code class={ui({ textStyle: "code" })}>${row.code}</code>
        <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>${row.role}</span>
      </div>
      <span class={ui({ marginInlineStart: "auto", textStyle: "body-emphasized", color: ${row.ink} })} aria-hidden="true">Aa</span>
    </div>`;

interface Tile {
  readonly label: string;
  readonly fill: string;
}

const TILES: readonly Tile[] = [
  { label: "primary", fill: "var(--color-primary)" },
  { label: "accent", fill: "var(--color-accent)" },
  { label: "success", fill: "var(--color-semantic-success)" },
  { label: "warning", fill: "var(--color-semantic-warning)" },
  { label: "error", fill: "var(--color-semantic-error)" },
  { label: "info", fill: "var(--color-semantic-info)" },
  { label: "primary 35%", fill: "color-mix(in srgb, var(--color-primary) 35%, transparent)" },
];

const tile = (t: Tile): string =>
  `<div class="${ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}">
        <swatch style="--swatch: ${t.fill}" class="${swatch({ size: "lg" })}" aria-label="${t.label}"></swatch>
        <span class="${ui({ textStyle: "caption", color: tokens.color.text_muted })}">${t.label}</span>
      </div>`;

const tileSource = (t: Tile): string =>
  `<div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
        <swatch style="--swatch: ${t.fill}" class={swatch({ size: "lg" })} aria-label="${t.label}"></swatch>
        <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>${t.label}</span>
      </div>`;

const SIZES = [
  { size: "sm", label: "sm" },
  { size: "md", label: "md" },
  { size: "lg", label: "lg" },
] as const;

const sized = (size: (typeof SIZES)[number]["size"], label: string): string =>
  `<div class="${ui({ display: "flex", flexDirection: "column", alignItems: "center", gap: tokens.spacing[1] })}">
        <swatch style="--swatch: var(--color-primary)" class="${swatch({ size })}" aria-label="primary ${label}"></swatch>
        <span class="${ui({ textStyle: "caption", color: tokens.color.text_muted })}">${label}</span>
      </div>`;

const sizedSource = (size: string, label: string): string =>
  `<div class={ui({ display: "flex", flexDirection: "column", alignItems: "center", gap: tokens.spacing[1] })}>
        <swatch style="--swatch: var(--color-primary)" class={swatch({ size: "${size}" })} aria-label="primary ${label}"></swatch>
        <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>${label}</span>
      </div>`;

export const SWATCH_EXAMPLES: readonly SwatchExample[] = [
  {
    name: "Token in a list row",
    html: `<div class="${ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3], width: "full", maxWidth: tokens.breakpoint.sm })}">
${ROWS.map(tokenRow).join("\n")}
        </div>`,
    source: `<div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3], width: "full", maxWidth: tokens.breakpoint.sm })}>
${ROWS.map(tokenRowSource).join("\n")}
        </div>`,
  },
  {
    name: "Palette",
    html: `<div class="${ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[3], width: "full", maxWidth: tokens.breakpoint.sm })}">
${TILES.map(tile).join("\n")}
        </div>`,
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[3], width: "full", maxWidth: tokens.breakpoint.sm })}>
${TILES.map(tileSource).join("\n")}
        </div>`,
  },
  {
    name: "Sized variants",
    html: `<div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "end", gap: tokens.spacing[4], width: "full", maxWidth: tokens.breakpoint.sm })}">
${SIZES.map((s) => sized(s.size, s.label)).join("\n")}
        </div>`,
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "end", gap: tokens.spacing[4], width: "full", maxWidth: tokens.breakpoint.sm })}>
${SIZES.map((s) => sizedSource(s.size, s.label)).join("\n")}
        </div>`,
  },
];
