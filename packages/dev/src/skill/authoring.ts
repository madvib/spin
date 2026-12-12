/**
 * The authoring skill's reference, emitted from the recipes catalog and
 * the languages' named text styles.
 *
 * `references/primitives.md` is the exact closed vocabulary an agent spends:
 * every primitive's call, its slots, its closed selections, and every
 * `textStyle` value the theme declares. The file is generated —
 * `renderAuthoringSkill` rebuilds it from `describeRecipeCatalog` and
 * `authoringStyles` — so the reference and the definitions cannot disagree;
 * the hand-written `references/components.md` beside it shows the machine
 * workflow those primitives plug into.
 */

import {
  designLanguages,
  type ThemeDocument,
} from "@spinjs/theme";
import {
  describeRecipeCatalog,
  type RecipePrimitiveSummary,
} from "@spinjs/spinnaret";
import { PRIMITIVES } from "@spinjs/primitives/definitions";

/**
 * The named text styles the languages declare, in the order the documents
 * read them.
 */
export function authoringStyles(): readonly string[] {
  const out: string[] = [];
  for (const document of Object.values(designLanguages)) {
    for (const name of documentStyles(document)) {
      if (!out.includes(name)) out.push(name);
    }
  }
  return out;
}

/** The style names one theme document declares under `font.style`. */
function documentStyles(document: ThemeDocument): readonly string[] {
  const font = (document as Record<string, unknown>)["font"] as
    | Record<string, unknown>
    | undefined;
  const styles = font?.["style"] as Record<string, unknown> | undefined;
  if (styles === undefined || typeof styles !== "object") return [];
  return Object.keys(styles).filter((name) => !name.startsWith("$"));
}

/** One style's declared tuple, as the theme document states it. */
export function authoringStyleTuple(name: string): Record<string, string> | undefined {
  for (const document of Object.values(designLanguages)) {
    const font = (document as Record<string, unknown>)["font"] as
      | Record<string, unknown>
      | undefined;
    const styles = font?.["style"] as Record<string, unknown> | undefined;
    const body = styles?.[name] as Record<string, unknown> | undefined;
    const value = body?.["$value"] as Record<string, unknown> | undefined;
    if (value !== undefined && typeof value === "object") {
      const tuple: Record<string, string> = {};
      for (const [key, member] of Object.entries(value)) {
        if (typeof member === "string") tuple[key] = member;
      }
      return tuple;
    }
  }
  return undefined;
}

/**
 * The primitives reference, generated from the catalog and the languages.
 *
 * A deterministic rendering: every primitive the definitions declare, each
 * naming its call, its slots, its closed selections, and the component
 * tokens a brand states for it — then every `textStyle` value with its
 * declared tuple. An agent reading the file gets the exact closed
 * vocabulary, and a primitive added to the definitions appears without
 * prose edits.
 */
export function renderAuthoringSkill(_template: string): string {
  const catalog = describeRecipeCatalog(
    designLanguages as unknown as Record<string, unknown>,
  );
  const lines: string[] = [
    "# Spin primitives reference",
    "",
    "Generated from the primitives, patterns, and utilities reference",
    "(`@spinjs/spinnaret`) and the design languages' `font.style` entries",
    "(`@spinjs/theme`). Do not edit by hand — run `bun run skill` in",
    "`packages/dev` to regenerate.",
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
    PRIMITIVES.find((row) => row.name === primitive.name)?.exportName ??
    primitive.name;
  lines.push(
    `Call \`${callName}()\` from \`spin/primitives\` — the project's design-system surface; a direct \`@spinjs/components/primitives\` import is a build error by design.`,
    "",
  );
  if (primitive.slots !== undefined && primitive.slots.length > 0) {
    lines.push(`Slots: ${primitive.slots.map((slot) => `\`${slot}\``).join(", ")}.`, "");
  }
  const variants = [...primitive.variants];
  lines.push(
    variants.length > 0
      ? `Closed variants: ${variants.map((variant) => `\`${variant}\``).join(", ")}.`
      : "No variants.",
  );
  const tokens = [...primitive.component];
  if (tokens.length > 0) {
    lines.push("", "Brand tokens a brand states for this primitive:");
    for (const token of tokens) {
      lines.push(`- \`${token.path}\` (${token.type}).`);
    }
  }
  return lines;
}

/** Every named text style with its declared tuple. */
function renderStyles(): string[] {
  const lines: string[] = ["## Named text styles", ""];
  lines.push('Spend `textStyle: "<name>"` to read in that voice.', "");
  for (const name of authoringStyles()) {
    const tuple = authoringStyleTuple(name);
    lines.push(
      `### "${name}"`,
      "",
      tuple === undefined
        ? "The theme declares this style."
        : `Tuple: ${Object.entries(tuple)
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
    "## Semantic role molecules",
    "",
    "Spend the role, not the value: the theme states each molecule per language.",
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
