import { describeRecipeCatalog } from "@spinjs/spinnaret";
import { DOCS_GROUPS } from "../../src/shell/nav.ts";

export function buildLlmsTxt(): string {
  const lines: string[] = [
    "# Spin Documentation",
    "",
    "> Spin is a theme-first UI system and verification layer: DTCG design tokens (`spin/<brand>/`) owned by the project's design system, typed style calls compiled by the Spin plugin, and headless state-machine components.",
    "",
    "## Core Rules for Coding Agents",
    "",
    "1. **Theme owns every visual value (`spin/<brand>/`).** Tokens own visual values; custom primitives are typed definitions in `spin/primitives/*.primitive.ts`, picked up by the plugin by convention. Plain numbers and `rem()` are for local geometry; raw hex colors, unthemed sizes, and string class names are rejected by the compiler and the typed API.",
    `2. **Typed calls on ordinary tags.** Spin ships ${describeRecipeCatalog({}).primitives.length} typed primitives — import \`spin/styles.css\` once and put the typed call's class on the ordinary tag: \`<button class={button({ tone: "primary" })}>\`, \`<badge class={badge({})}>\`. Bare tags are unstyled — selections match by class, so every element wears its primitive call. \`secondary\`, \`outline\`, \`ghost\`, \`danger\`, and \`bare\` tones, \`badge({ tone })\`, and slot primitives like \`alert({ tone }).root\` (\`title\`/\`description\`/\`icon\` ride the same call) change the look. Never re-declare styles the element already owns.`,
    '3. **Layout compositions & paired inks.** Name the layouts your app repeats with pattern calls (`Stack`/`Row`/`Box`/`Grid` from `@spinjs/spinnaret/runtime`; the worked example lives on `/docs/utilities/patterns`) — the preset ships none. Pair every fill with its semantic ink (`bg-primary text-on-primary`, `bg-semantic-success text-on-semantic-success`). Dark mode is automatic via `[data-mode="dark"]` — never write `dark:*` classes.',
    "4. **Interactive widgets via `@spinjs/components`.** Never hand-roll custom select, combobox, tabs, dialog, menu, popover, or date-picker widgets. Run `npx spin component list` and `npx spin component copy <name> <example>`, then use the compiled element directly — typed props and `CustomEvent`s, with `useSpinController` only for imperative commands.",
    "5. **Verify before finishing.** Run the production build gate (`npm run build`), then `npx oxlint .` and `npx spin brand analyze` (or use the `spin` MCP server tools in `.mcp.json`).",
    "",
    "Fetch any documentation page as Markdown by appending `.md` to its URL.",
    "",
  ];
  for (const group of DOCS_GROUPS) {
    lines.push(`## ${group.label}`, "");
    for (const item of group.items) {
      lines.push(`- [${item.title}](${item.href}.md)${item.summary ? `: ${item.summary}` : ""}`);
    }
    lines.push("");
  }
  return lines.join("\n");
}
