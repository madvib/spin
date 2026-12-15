/**
 * Code snippets for the Themes subgroup (`/docs/theme/*`).
 */
export const THEMES_SNIPPETS = {
  studioConfig: `// spin.ts — auto-discovered by Vite, lints, LSP, Studio, and MCP
import spin from "@spinjs/dev/design-system";

export default spin({ brand: "minimal" });`,
  sparseExtends: `{
  "$extends": "minimal",
  "modes": ["light", "dark"],
  "color": {
    "primary": { "$value": "#2563eb" }
  }
}`,
  composedAxes: `<html data-theme="minimal" data-palette="catppuccin" data-spacing="compact" data-mode="dark">
  <!-- Compact spacing and dark Catppuccin colors for the whole page. -->
</html>`,
  nestedFacets: `<div data-theme="minimal" data-spacing="compact">
  <!-- This sidebar keeps the page colors but uses less space. -->
  <aside>…</aside>
  <aside data-palette="catppuccin" data-mode="dark">
    <!-- Only this panel uses Catppuccin in dark mode. -->
  </aside>
</div>`,
  composedSubtree: `<div data-palette="catppuccin" data-spacing="compact" data-mode="dark" class={ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[4],
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
  padding: tokens.spacing[4],
})}>
  <strong>Release pipeline</strong>
  <p class={ui({ color: tokens.color.text_muted })}>Compact spacing and dark Catppuccin colors on this panel only.</p>
  <div class={ui({
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: tokens.spacing[4],
  })}>
    <button type="button" class={button({ tone: "primary" })}>Promote build</button>
    <button type="button" class={button()}>Compare diff</button>
  </div>
</div>`,
  paletteFacet: `{
  "modes": ["light", "dark"],
  "color": {
    "$type": "color",
    "surface": { "$value": "#eff1f5", "$modes": { "dark": "#1e1e2e" } },
    "surface-raised": { "$value": "#e6e9ef", "$modes": { "dark": "#313244" } },
    "text": { "$value": "#4c4f69", "$modes": { "dark": "#cdd6f4" } },
    "primary": { "$value": "#8839ef", "$modes": { "dark": "#cba6f7" } },
    "on-primary": { "$value": "#ffffff", "$modes": { "dark": "#11111b" } }
  }
}`,
  spacingFacet: `{
  "spacing": {
    "$type": "dimension",
    "1": { "$value": "0.1875rem" },
    "2": { "$value": "0.375rem" },
    "3": { "$value": "0.5rem" },
    "4": { "$value": "0.75rem" },
    "6": { "$value": "1rem" }
  }
}`,
  brandLayers: `spin.ts                     # App integration (project root, auto-discovered)
spin/
  index.ts                 # createDesignSystem(manifest) — embedded design system
  manifest.gen.ts          # Generated from the brand files below
  reference.json           # Optional global scale overrides (color ramps, spacing steps)
  acme/
    brand.json             # Brand definition: { "name": "acme" }
    tokens.json            # Every token override: "$extends", faces, type styles, palette, shape
    themes/
      catppuccin.palette.json  # Optional palette facet (data-palette="catppuccin")
      compact.spacing.json     # Optional spacing facet (data-spacing="compact")
  icons/
    <name>.svg             # Saved icon glyphs`,
  compositeStyle: `{
  "font": {
    "style": {
      "heading": {
        "$type": "typography",
        "$value": {
          "family": "{font.family.heading}",
          "size": "{font.size.lg}",
          "weight": "{font.weight.semibold}",
          "tracking": "{font.tracking.tight}",
          "leading": "{font.leading.snug}"
        }
      }
    }
  }
}`,
  typeAlias: `{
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
import base from "@acme/base-design";
import manifest from "./manifest.gen.ts";

export default createDesignSystem(manifest, {
  extends: base,
  prefix: "acme",
});`,
  bundlerPlugin: `// apps/web/spin.ts — auto-discovered by Vite, lints, LSP, Studio, and MCP
import designSystem from "@acme/design";

export default designSystem({
  brand: "acme",
  include: ["src/**", "!src/legacy/**"],
});

// vite.config.ts stays tool wiring only: plugins: [spin.vite()]`,
  modeToken: `{
  "$description": "Editorial palette with warm paper and crimson ink.",
  "modes": ["light", "dark"],
  "color": {
    "$type": "color",
    "neutral": {
      "50": { "$value": "#fbfaf8", "$modes": { "dark": "#141413" } },
      "900": { "$value": "#18181b", "$modes": { "dark": "#f4f4f0" } }
    },
    "surface": { "$value": "{color.neutral.50}" },
    "text": { "$value": "{color.neutral.900}" },
    "primary": {
      "$value": "#c8102e",
      "$modes": { "dark": "#ff5a63" }
    },
    "on-primary": { "$value": "#ffffff" }
  }
}`,
  subtreeMode: `<div class={ui({
  display: "grid",
  gap: tokens.spacing[4],
  gridTemplateColumns: { base: 1, md: 2 },
})}>
  <article class={panel().root} data-theme="minimal" data-mode="light">
    <h3>Light Container</h3>
    <p class={ui({
      textStyle: "caption",
      color: tokens.color.text_muted,
    })}>Rendered with data-mode="light".</p>
    <button class={button({ tone: "primary" })}>Primary Action</button>
  </article>

  <article class={panel().root} data-theme="minimal" data-mode="dark">
    <h3>Dark Subtree</h3>
    <p class={ui({
      textStyle: "caption",
      color: tokens.color.text_muted,
    })}>Only this panel uses dark mode.</p>
    <button class={button({ tone: "primary" })}>Primary Action</button>
  </article>
</div>`,
  pickers: `<!-- Copy a ready-made control into your app: -->
<!-- npx spin component copy mode-picker basic -->

<script type="module">
  // Or drive the mode directly — Spin reads data-mode on <html>:
  document.documentElement.dataset.mode = "dark";
</script>`,
  webFonts: `{
  "$extensions": {
    "spin": {
      "fonts": [
        {
          "family": "Fraunces",
          "src": "url(https://cdn.jsdelivr.net/fontsource/fonts/fraunces:vf@latest/latin-wght-normal.woff2) format(\\"woff2\\")",
          "weight": "300 900",
          "style": "normal",
          "display": "swap"
        },
        {
          "family": "Plus Jakarta Sans",
          "src": "url(/fonts/plus-jakarta-sans.woff2) format(\\"woff2\\")",
          "weight": "400 700",
          "style": "normal",
          "display": "swap"
        }
      ]
    }
  },
  "font": {
    "family": {
      "$type": "fontFamily",
      "heading": { "$value": ["Fraunces", "Georgia", "serif"] },
      "sans": { "$value": ["Plus Jakarta Sans", "system-ui", "sans-serif"] }
    }
  }
}`,
  elementOverride: `{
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
  cliAnalyze: `# Lint source files with the spin rules, then inspect themes directly
npx oxlint .

npx spin brand list
npx spin brand analyze
npx spin brand analyze acme`,
  validateTheme: `import { readFileSync } from "node:fs";
import { validateTheme } from "@spinjs/dev/theme";

const text = readFileSync("spin/default/tokens.json", "utf8");
const report = validateTheme(text, { modes: ["light", "dark"] });

if (!report.valid) {
  for (const issue of report.issues) {
    console.error(\`\${issue.path}: \${issue.message}\`);
  }
}`,
  resolveTheme: `import {
  indexTree,
  parseTokens,
  resolveAliases,
  resolveTheme,
  editorialLanguage,
  designLanguages,
} from "@spinjs/dev/theme";

// 1. Resolve every token to its final string value in a mode:
const dark = resolveTheme(editorialLanguage, "dark");
console.log(dark.values["color.primary"]); // "#ff5a63"
console.log(dark.values["color.surface"]); // "#0c0c0b"

// 2. Non-throwing parse + alias resolution when you need $type or $modes metadata:
const parsed = parseTokens(designLanguages.minimal);
if (parsed.ok) {
  const index = indexTree(resolveAliases(parsed.tree).tree);
  const primary = index.leaves["color.primary"];
  console.log(primary?.type, primary?.value, primary?.modes);
}`,
} as const;
