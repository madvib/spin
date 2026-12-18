/**
 * `references/primitives.md`, generated from the recipes catalog and the
 * languages' named text styles so the reference cannot drift from the
 * definitions.
 */

import { designLanguages, type ThemeDocument } from "@spinjs/theme";
import { describeRecipeCatalog, type RecipePrimitiveSummary } from "@spinjs/spinnaret";
import { PRIMITIVES } from "@spinjs/primitives/definitions";

/** Named text styles across the languages, first-seen order, deduplicated. */
export function authoringStyles(): readonly string[] {
  const out: string[] = [];
  for (const document of Object.values(designLanguages)) {
    for (const name of documentStyles(document)) {
      if (!out.includes(name)) out.push(name);
    }
  }
  return out;
}

/** The plain-object record at `value`, or undefined for anything else. */
function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

/** The `font.style` entries one theme document declares. */
function styleEntries(document: ThemeDocument): Record<string, unknown> | undefined {
  const font = asRecord(asRecord(document)?.["font"]);
  return asRecord(font?.["style"]);
}

/** The style names one theme document declares under `font.style`. */
function documentStyles(document: ThemeDocument): readonly string[] {
  const styles = styleEntries(document);
  return styles === undefined ? [] : Object.keys(styles).filter((name) => !name.startsWith("$"));
}

/** One style's declared tuple, as the theme document states it. */
export function authoringStyleTuple(name: string): Record<string, string> | undefined {
  for (const document of Object.values(designLanguages)) {
    const value = asRecord(asRecord(asRecord(styleEntries(document))?.[name])?.["$value"]);
    if (value !== undefined) {
      const tuple: Record<string, string> = {};
      for (const [key, member] of Object.entries(value)) {
        if (typeof member === "string") tuple[key] = member;
      }
      return tuple;
    }
  }
  return undefined;
}

/** The primitives reference: every catalog primitive, then every named text style. The template argument is ignored. */
export function renderAuthoringSkill(_template: string): string {
  const catalog = describeRecipeCatalog(designLanguages as unknown as Record<string, unknown>);
  const lines: string[] = [
    "# Spin primitives reference",
    "",
    "Use the imports below in your app. A project can choose which primitives",
    "to include and customize them. Check the types in your editor for local changes.",
    "Pass variant names as options, for example `button({ tone: \"primary\" })`.",
    "For a primitive with slots, use the returned properties, for example `card().title`.",
    "",
    "## Primitives",
    "",
  ];
  for (const primitive of catalog.primitives) {
    lines.push(...renderPrimitive(primitive), "");
  }
  lines.push(...renderMolecules(), ...renderStyles());
  return lines.join("\n");
}

/** One primitive's catalog entry: call, slots, selections, brand tokens. */
function renderPrimitive(primitive: RecipePrimitiveSummary): string[] {
  const lines: string[] = [`### ${primitive.name}`, ""];
  // The call name is the export name, which is not always the primitive
  // name (`switch` the primitive is called as `switchInput()`).
  const callName =
    PRIMITIVES.find((row) => row.name === primitive.name)?.exportName ?? primitive.name;
  lines.push(
    `Call \`${callName}()\` from \`<brand>-ui/primitives\`.`,
    "",
  );
  if (primitive.slots !== undefined && primitive.slots.length > 0) {
    lines.push(`Slots: ${primitive.slots.map((slot) => `\`${slot}\``).join(", ")}.`, "");
  }
  const variants = [...primitive.variants];
  lines.push(
    variants.length > 0
      ? `Options: ${variants.map((variant) => `\`${variant}\``).join(", ")}.`
      : "No variants.",
  );
  const tokens = [...primitive.component];
  if (tokens.length > 0) {
    lines.push("", "Theme settings for this primitive:");
    for (const token of tokens) {
      lines.push(`- \`${token.path}\` (${token.type}).`);
    }
  }
  return lines;
}

/** Every named text style with its declared tuple. */
function renderStyles(): string[] {
  const lines: string[] = ["## Named text styles", ""];
  lines.push('Use `ui({ textStyle: "label" })` to apply a complete type style. Your theme can change the values below.', "");
  for (const name of authoringStyles()) {
    const tuple = authoringStyleTuple(name);
    lines.push(
      `### "${name}"`,
      "",
      tuple === undefined
        ? "The theme declares this style."
        : `Defaults: ${Object.entries(tuple)
            .map(([key, value]) => `${key} ${value}`)
            .join(", ")}.`,
      "",
    );
  }
  return lines;
}

/** Role molecules for corners, elevation, and control edges. */
function renderMolecules(): string[] {
  return [
    "## Corners, shadows and borders",
    "",
    "Choose a token by what it styles so it follows changes to the theme.",
    "",
    "- `tokens.radius.control` — corners for interactive controls.",
    "- `tokens.radius.surface` — corners for cards, panels, and dialogs.",
    "- `tokens.radius.badge` — corners for tags and badges.",
    "- `tokens.shadow.control`, `tokens.shadow.control_hover`, `tokens.shadow.control_active` — resting, hovered, and pressed elevation for controls.",
    "- `tokens.shadow.surface` — elevation for cards, panels, and dialogs.",
    "- `tokens.color.border_control` — edge color for framed controls.",
    "",
  ];
}
