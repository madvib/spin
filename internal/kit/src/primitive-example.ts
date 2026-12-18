import { PRIMITIVES } from "@spinjs/primitives/definitions";
import { tokenizeHtml } from "./code.ts";

export const EXAMPLE_DESIGN_SYSTEM = "@<your-design-system>";

const primitiveNames = new Set(PRIMITIVES.map(({ exportName }) => exportName));

export function primitiveExampleSource(markup: string): string {
  const imports = new Map<string, Set<string>>();
  for (const { type, value } of tokenizeHtml(markup)) {
    if (type !== "function" && !(type === "plain" && value === "tokens")) continue;
    const specifier = primitiveNames.has(value) ? `${EXAMPLE_DESIGN_SYSTEM}/primitives`
      : value === "icon" ? `${EXAMPLE_DESIGN_SYSTEM}/icons`
      : value === "tokens" ? `${EXAMPLE_DESIGN_SYSTEM}/tokens`
      : "@spinjs/spin";
    let names = imports.get(specifier);
    if (!names) imports.set(specifier, names = new Set());
    names.add(value);
  }
  if (imports.size === 0) return markup;
  const lines = Array.from(imports, ([specifier, names]) =>
    `import { ${[...names].sort().join(", ")} } from "${specifier}";`
  );
  return `<script lang="ts">\n${lines.join("\n")}\n</script>\n\n${markup.trim()}`;
}
