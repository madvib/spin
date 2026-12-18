import { DOCS_GROUPS, TYPED_PRIMITIVE_COUNT } from "../../src/shell/nav.ts";

export function buildLlmsTxt(): string {
  const lines: string[] = [
    "# Spin Documentation",
    "",
    "> Spin turns a project's design system into typed imports, tools for coding agents, and checks that run during the build.",
    "",
    "## Working in a Spin app",
    "",
    '1. Read the app’s `spin.ts` to identify its design system and active brand. Replace `@<your-design-system>` with the actual import name. Load `"@<your-design-system>/styles.css"` once in the app entry. Follow the project skill if installed. Use [MCP](/docs/tooling/mcp) for current project values and options.',
    `2. Spin ships ${TYPED_PRIMITIVE_COUNT} typed primitives. Import them from \`@<your-design-system>/primitives\`, e.g. \`<button className={button({ tone: "primary" })}>Save</button>\` in React. Icons come from \`@<your-design-system>/icons\`. Only copy a definition into \`spin/primitives/*.primitive.ts\` to customize it.`,
    '3. Import `ui`, `cx` and `Stack`/`Row`/`Box`/`Grid` from `@spinjs/spin`. Use `tokens` from `@<your-design-system>/tokens`, for example `ui({ display: "grid", gap: tokens.spacing[3] })`. Use [patterns](/docs/utilities/patterns) for repeated layouts. Change shared values in the owning project, in Studio or `spin/<brand>/tokens.json`.',
    '4. For interactive components, run `npx spin component list`, `npx spin component contract select` or `npx spin component copy select basic`. Import `"@<your-design-system>/components"` before rendering. Pass objects as properties, read changes from events and call methods on the mounted element. Use the tag reported by the copy command.',
    '5. Run the project’s production build (usually `npm run build`), its configured linter and, for theme edits, `npx spin brand analyze`. Test the rendered interaction too: a successful build doesn’t prove keyboard behavior or correct registration.',
    "",
    "Append `.md` to a page URL to read it as Markdown.",
    "",
  ];
  for (const group of DOCS_GROUPS) {
    lines.push(`## ${group.label}`, "");
    for (const section of group.sections) {
      if (section.label) lines.push(`### ${section.label}`, "");
      for (const item of section.items) {
        lines.push(`- [${item.title}](${item.href}.md)${item.summary ? `: ${item.summary}` : ""}`);
      }
      lines.push("");
    }
  }
  return lines.join("\n");
}
