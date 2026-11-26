import { PRIMITIVE_SHEETS } from "@spinjs/preset";
import { DOCS_GROUPS } from "../../src/shell/nav.ts";

export function buildLlmsTxt(): string {
  const lines: string[] = [
    "# Spin Documentation",
    "",
    "> Spin is a theme-first UI system and verification layer: DTCG design tokens (`spin/<brand>/`), classless HTML element rules, closed-scale UnoCSS utilities, and headless state-machine components.",
    "",
    "## Core Rules for Coding Agents",
    "",
    "1. **Theme owns every visual value (`spin/<brand>/`).** Tokens own visual values; custom CSS primitives belong in `spin/primitives/*.css` imported from `spin/styles.css`. Bracketed numbers are for local geometry (`w-[320px]`); raw CSS imports outside the manifest, `<style>` in `.spin`, inline visual styles, and bracketed colors/font sizes (`bg-[#fff]`, `text-[15px]`) are rejected.",
    `2. **Classless elements first.** Spin ships ${Object.keys(PRIMITIVE_SHEETS).length} CSS primitives — import \`spin/styles.css\` once and write ordinary HTML tags: \`<button>\`, \`<input>\`, \`<select>\`, \`<textarea>\`, \`<label>\`, \`<fieldset>\`, \`.panel\`, \`<dialog>\`, \`<table>\`, \`<badge class="badge-primary">\`, and \`<alert class="alert-accent">\`. Reach for \`<button class="primary">\` as the main action; \`.secondary\`, \`.outline\`, \`.ghost\`, \`.danger\`, and \`.bare\` change a button's look. Never re-declare styles the element already owns (\`spin/no-redundant-class\`, \`spin/prefer-theme-value\`).`,
    '3. **Layout compositions & paired inks.** Declare the compositions your app repeats in `spin/shortcuts.json` (the worked example lives on `/docs/utilities/shortcuts`) — the preset ships none. Pair every fill with its semantic ink (`bg-primary text-on-primary`, `bg-semantic-success text-on-semantic-success`). Dark mode is automatic via `[data-mode="dark"]` — never write `dark:*` classes.',
    "4. **Interactive widgets via `@spinjs/components`.** Never hand-roll custom select, combobox, tabs, dialog, menu, popover, or date-picker widgets. Run `npx spin component list` and `npx spin component copy <name> <example>`, then use the compiled element directly — typed props and `CustomEvent`s, with `useSpinController` / `spinController` only for imperative commands.",
    "5. **Verify before finishing.** Run the production build gate (`npm run build`), then `npx oxlint .` and `npx spin brand analyze` (or use the `spin` MCP server tools in `.mcp.json`).",
    "",
    "Fetch any documentation page as Markdown by appending `.md` to its URL or sending `Accept: text/markdown`.",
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
