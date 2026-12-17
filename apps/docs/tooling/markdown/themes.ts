import {
  elementGroups,
  elementTokens,
  FLOORS,
  groupTypes,
  namedTypeStyles,
  ROLES,
  schemaFacts,
  TYPES,
  tokenGroups,
  themeSummaries,
} from "../../src/markdown/theme-docs.ts";
import {
  GROUP_DESCRIPTIONS,
  RESERVED_KEYS,
  ROLE_FAMILIES,
  TYPE_DESCRIPTIONS,
} from "../../src/pages/docs/theme/reference-data.ts";
import { customizationGuide } from "../../src/pages/docs/theme/customization-guide.ts";
import { themeOverview } from "../../src/pages/docs/theme/theme-overview.ts";
import { colorGuide } from "../../src/pages/docs/theme/color-guide.ts";
import { typographyGuide } from "../../src/pages/docs/theme/typography-guide.ts";
import { modeGuide } from "../../src/pages/docs/theme/mode-guide.ts";
import { paletteGuide } from "../../src/pages/docs/theme/palette-guide.ts";
import { densityGuide } from "../../src/pages/docs/theme/density-guide.ts";
import { validationGuide } from "../../src/pages/docs/theme/validation-guide.ts";
import { longFormGuide } from "../../src/pages/docs/theme/long-form-guide.ts";

export function buildThemeMarkdown(routePath: string): string | undefined {
  switch (routePath) {
    case "/docs/theme/overview": {
      const languages = themeSummaries()
        .map(
          (summary) =>
            `- **\`${summary.name}\`** (${summary.modes.join(", ")}): ${summary.thesis ?? ""}`,
        )
        .join("\n");
      return themeOverview.map(({ id, title, text }) =>
        `## ${title}\n\n${text}${id === "languages" ? `\n\n${languages}` : ""}`
      ).join("\n\n");
    }
    case "/docs/theme/customization":
      return customizationGuide.map(({ title, text }) => `## ${title}\n\n${text}`).join("\n\n");
    case "/docs/theme/palettes":
      return colorGuide.map(({ title, text }) => `## ${title}\n\n${text}`).join("\n\n");
    case "/docs/theme/fonts":
      return typographyGuide.map(({ title, text }) => `## ${title}\n\n${text}`).join("\n\n");
    case "/docs/theme/long-form":
      return longFormGuide.map(({ title, text }) => `## ${title}\n\n${text}`).join("\n\n");
    case "/docs/theme/modes":
      return modeGuide.map(({ title, text }) => `## ${title}\n\n${text}`).join("\n\n");
    case "/docs/theme/facets":
      return paletteGuide.map(({ title, text }) => `## ${title}\n\n${text}`).join("\n\n");
    case "/docs/theme/density":
      return densityGuide.map(({ title, text }) => `## ${title}\n\n${text}`).join("\n\n");
    case "/docs/theme/validation":
      return validationGuide.map(({ title, text }) => `## ${title}\n\n${text}`).join("\n\n");
    case "/docs/theme/reference": {
      const schema = schemaFacts();
      const required = new Set(schema.requiredGroups);
      const reservedLines = RESERVED_KEYS.map(
        (key) => `- \`${key.name}\` (${key.badge}): ${key.description}`,
      ).join("\n");
      const typeLines = TYPES.map(
        (type) => `- \`${type}\`: ${TYPE_DESCRIPTIONS[type] ?? "Token value type."}`,
      ).join("\n");
      const groupLines = tokenGroups()
        .map((group) => {
          const types = groupTypes(group);
          const typeText = types.length > 0 ? `; ${types.join(" | ")}` : "";
          return `- **\`${group}\`** (${required.has(group) ? "required" : "optional"}${typeText}): ${
            GROUP_DESCRIPTIONS[group] ?? `${group} token group.`
          }`;
        })
        .join("\n");
      const roleSections = ROLE_FAMILIES.map((family) => {
        const lines = ROLES.filter((role) => family.match(role.path)).map((role) => {
          const floors = FLOORS.filter((floor) => floor.fg === role.path);
          const floorText = floors.length > 0
            ? ` Contrast floor: ${
              floors.map((floor) => `${floor.min}:1 on ${floor.bg}`).join(" · ")
            }.`
            : "";
          return `- \`${role.path}\` (${role.type}): ${role.doc}${floorText}`;
        });
        return [`### ${family.title}`, "", ...lines].join("\n");
      }).join("\n\n");
      const styles = namedTypeStyles();
      const styleLines = styles
        .map((style) => `- \`${style.path}\` (${style.name}): ${style.description}`)
        .join("\n");
      const elementLines = elementGroups()
        .map(
          (group) =>
            `- **\`${group}\`**: ${elementTokens(group)
              .map((token) => `\`${token.path}\` (${token.type})`)
              .join(", ")}`,
        )
        .join("\n");
      return [
        "## Document keys and token types",
        "",
        "A Spin theme is a W3C DTCG JSON document. Any object with a `$value` property is a token leaf; any other object is a group. A token's dotted path becomes its CSS custom property with dots replaced by hyphens (`color.surface-raised` → `--color-surface-raised`).",
        "",
        "### Reserved keys",
        "",
        reservedLines,
        "",
        `### Supported \`$type\` values (${TYPES.length})`,
        "",
        typeLines,
        "",
        "## Core token groups",
        "",
        groupLines,
        "",
        "## Required roles by family",
        "",
        `Every design language declares these ${ROLES.length} required roles. A brand can override any of them.`,
        "",
        roleSections,
        "",
        "## Named type styles",
        "",
        `Use \`textStyle\` in \`ui()\` to apply one of the ${styles.length} named styles.`,
        "",
        styleLines,
        "",
        "## Per-element token reference",
        "",
        "These groups tune one element or primitive and can be overridden in a brand's `tokens.json`:",
        "",
        elementLines,
      ].join("\n");
    }
    default:
      return undefined;
  }
}
