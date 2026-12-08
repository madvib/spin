/**
 * Specimen codegen: the theme is the list.
 *
 * The reference renders one specimen per theme value — every named text
 * style, every scale step — but the stylesheet compiler only proves static
 * calls, so the specimens cannot be derived at render time: a loop over
 * theme names is a dynamic value the build rejects. This generator reads
 * the served theme documents and writes the static calls instead. The
 * committed file is derived output (`bun run codegen` regenerates it),
 * and the drift test fails when it no longer matches, so a hand edit or
 * a new theme value cannot silently disagree with the theme.
 */
import { themeDocuments } from "./themes.ts";

/** Every `font.style` name the documents declare, first-seen order. */
export function styleNames(documents: Record<string, unknown>): string[] {
  const out: string[] = [];
  for (const doc of Object.values(documents)) {
    const font = (doc as Record<string, unknown> | undefined)?.["font"] as
      | Record<string, unknown>
      | undefined;
    const styles = font?.["style"] as Record<string, unknown> | undefined;
    if (styles === undefined || typeof styles !== "object") continue;
    for (const key of Object.keys(styles)) {
      if (!key.startsWith("$") && !out.includes(key)) out.push(key);
    }
  }
  return out;
}

/** The generated module text: static specimen calls from theme truth. */
export function generateSpecimens(): string {
  const names = styleNames(themeDocuments as Record<string, unknown>);
  const rows = names.map(
    (name) => `  { name: "${name}", cls: ui({ textStyle: "${name}" }) },`,
  );
  return `import { ui } from "@spinjs/spinnaret/runtime";

/** One demonstrated value: the spelling, and the rendered class it produced. */
export interface Specimen {
  readonly name: string;
  readonly cls: string;
}

// GENERATED — do not edit by hand. Run \`bun run codegen\` in apps/reference.

/** Every named text style the served themes declare. */
export const STYLES: readonly Specimen[] = [
${rows.join("\n")}
];
`;
}

if (import.meta.main) {
  const { writeFile } = await import("node:fs/promises");
  await writeFile(new URL("./specimens.gen.ts", import.meta.url), generateSpecimens());
  console.log("wrote src/specimens.gen.ts");
}
