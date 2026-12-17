import { primitiveGuide } from "../../src/pages/docs/primitives/primitive-guide.ts";
import { usingPrimitivesGuide } from "../../src/pages/docs/primitives/using-primitives-guide.ts";
import { customPrimitivesGuide } from "../../src/pages/docs/primitives/custom-primitives-guide.ts";
import {
  CATALOG_INTRO,
  inlineMarkdown,
  PRIMITIVE_ONLY_NOTE,
  PROPERTY_NOTES,
  propertyGroups,
  RESPONSIVE_NOTE,
  STATE_KEYS,
  STYLE_CONTROLS,
  STYLE_CONTROLS_INTRO,
} from "../../src/pages/docs/utilities/property-groups.ts";
import { stylingGuide } from "../../src/pages/docs/utilities/styling-guide.ts";
import { layoutGuide } from "../../src/pages/docs/utilities/layout-guide.ts";
import { surfaceGuide } from "../../src/pages/docs/utilities/surface-guide.ts";
import { motionGuide } from "../../src/pages/docs/utilities/motion-guide.ts";
import { patternGuide } from "../../src/pages/docs/utilities/pattern-guide.ts";

const example = (lang: string, code: string) => `\`\`\`${lang}\n${code}\n\`\`\``;

export function buildStylingMarkdown(routePath: string): string | undefined {
  switch (routePath) {
    case "/docs/utilities/overview":
      return stylingGuide.map((step) => [
        `## ${step.title}`,
        step.text,
        ...(step.example ? [example("ts", step.example.code)] : []),
      ].join("\n\n")).join("\n\n");
    case "/docs/utilities/layout":
      return layoutGuide.map(({ title, text }) => `## ${title}\n\n${text}`).join("\n\n");
    case "/docs/utilities/surfaces":
      return surfaceGuide.map(({ title, text }) => `## ${title}\n\n${text}`).join("\n\n");
    case "/docs/utilities/motion":
      return motionGuide.map(({ title, text }) => `## ${title}\n\n${text}`).join("\n\n");
    case "/docs/utilities/patterns":
      return patternGuide.map(({ title, text }) => `## ${title}\n\n${text}`).join("\n\n");
    case "/docs/utilities/catalog": {
      const controls = STYLE_CONTROLS.map(
        (control) =>
          `- **\`${control.name}\`** — ${inlineMarkdown(control.description)} Example: \`${control.example}\``,
      ).join("\n");
      const groups = propertyGroups.map(({ title, blurb, properties }) => {
        const names = properties.map((name) => {
          const note = PROPERTY_NOTES[name];
          return `\`${name}\`${note === undefined ? "" : ` (${inlineMarkdown(note)})`}`;
        }).join(", ");
        return `## ${title}\n\n${inlineMarkdown(blurb)}\n\n${names}`;
      }).join("\n\n");
      return [
        inlineMarkdown(CATALOG_INTRO),
        "",
        "## Style controls",
        "",
        inlineMarkdown(STYLE_CONTROLS_INTRO),
        "",
        controls,
        "",
        "### State keys",
        "",
        STATE_KEYS.map((key) => `\`${key}\``).join(", "),
        "",
        inlineMarkdown(RESPONSIVE_NOTE),
        "",
        inlineMarkdown(PRIMITIVE_ONLY_NOTE),
        "",
        groups,
      ].join("\n");
    }
    case "/docs/primitives/overview":
      return primitiveGuide.map((step) => `## ${step.title}\n\n${step.text}`).join("\n\n");
    case "/docs/primitives/using":
      return usingPrimitivesGuide.map(({ title, text }) => `## ${title}\n\n${text}`).join("\n\n");
    case "/docs/primitives/custom-css":
      return customPrimitivesGuide.map(({ title, text }) => `## ${title}\n\n${text}`).join("\n\n");
  }
}
