import { terracottaPalette } from "@spinjs/theme";

export const THEMES_SNIPPETS = {
  linkOverride: `{
  "$extends": "minimal",
  "color": {
    "link": {
      "$value": "{color.primary}",
      "$modes": { "dark": "{color.accent}" }
    }
  }
}`,
  paletteFacet: JSON.stringify(
    terracottaPalette,
    ["color", "$type", "primary", "on-primary", "$value", "$modes", "dark"],
    2,
  ),
  spacingFacet: `{
  "spacing": {
    "$type": "dimension",
    "2": { "$value": "0.375rem" },
    "3": { "$value": "0.625rem" },
    "4": { "$value": "0.875rem" }
  },
  "card": {
    "padding": { "$type": "dimension", "$value": "{spacing.3}" }
  }
}`,
  brandLayers: `spin.ts                     # App integration: selects one brand
spin/
  index.ts                  # Generated design-system entry
  manifest.gen.ts           # Generated from brands, facets and primitives
  reference.json            # Optional overrides shared by every brand
  your-brand/
    brand.json              # Brand metadata: name, description, icons
    tokens.json             # Required theme: $extends + overrides and modes
    icons.json              # Optional semantic icon map
    themes/
      terracotta.palette.json   # Optional palette facet
      compact.spacing.json      # Optional spacing facet
  icons/
    <name>.json             # Optional saved glyphs for custom icons`,
  typeAlias: `{
  "$extends": "minimal",
  "element": {
    "h1": {
      "type": { "$type": "typography", "$value": "{font.style.title}" }
    },
    "blockquote": {
      "type": { "$type": "typography", "$value": "{font.style.body}" }
    }
  }
}`,
  viteSharedBrand: `// packages/design/spin/index.ts
import { createDesignSystem } from "@spinjs/dev/design-system";
import manifest from "./manifest.gen.ts";

export default createDesignSystem(manifest);`,
  sharedBrandExtends: `// spin/index.ts — extend an upstream design system
import { createDesignSystem } from "@spinjs/dev/design-system";
import base from "@<upstream-design-system>";
import manifest from "./manifest.gen.ts";

export default createDesignSystem(manifest, {
  extends: base,
  prefix: "your-prefix",
});`,
  bundlerPlugin: `// apps/web/spin.ts — auto-discovered by Vite, lints, LSP, Studio, and MCP
import designSystem from "@<your-design-system>";

export default designSystem({
  brand: "your-brand",
  include: ["src/**", "!src/legacy/**"],
});

// vite.config.ts stays tool wiring only: plugins: [spin.vite()]`,
  initialMode: `<script>
  function initialMode() {
    try {
      const choice = localStorage.getItem("spin:mode");
      if (choice === "light" || choice === "dark") return choice;
    } catch {
      // Storage is unavailable. Follow the system preference.
    }
    return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  document.documentElement.dataset.mode = initialMode();
</script>`,
  webFonts: `{
  "$extends": "minimal",
  "$extensions": {
    "spin": {
      "fonts": [
        {
          "family": "Source Serif 4",
          "src": "url(/fonts/source-serif-4.woff2) format(\\"woff2\\")",
          "weight": "200 900",
          "style": "normal",
          "display": "swap"
        }
      ]
    }
  },
  "font": {
    "family": {
      "body": { "$value": "\\"Source Serif 4\\", Georgia, serif" }
    }
  }
}`,
  elementOverride: `{
  "$extends": "minimal",
  "card": {
    "padding": { "$type": "dimension", "$value": "{spacing.5}" }
  },
  "badge": {
    "edge": { "$type": "dimension", "$value": "0px" }
  },
  "checkbox": {
    "depth": { "$type": "number", "$value": 0 }
  }
}`,
  cliAnalyze: `npx spin brand analyze
npx spin brand analyze your-brand`,
  validateTheme: `import { readFileSync } from "node:fs";
import { validateTheme } from "@spinjs/dev/theme";

const text = readFileSync("spin/your-brand/tokens.json", "utf8");
const report = validateTheme(text);

if (!report.valid) {
  if (report.error !== undefined) console.error(report.error);
  for (const issue of report.issues) {
    const where = issue.path ? \`\${issue.path}: \` : "";
    console.error(\`\${where}\${issue.message}\`);
  }
}`,
  resolveTheme: `import { designLanguages, resolveTheme } from "@spinjs/dev/theme";

const light = resolveTheme(designLanguages.minimal, "light");
const dark = resolveTheme(designLanguages.minimal, "dark");

console.log(light.values["color.primary"]); // "#1c62c2"
console.log(dark.values["color.primary"]); // "#8db9fa"`,
} as const;
