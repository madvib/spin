/**
 * Single navigation source for the docs site: top-level worlds, the
 * subgrouped `/docs/*` handbook rail, and the unified `/components/*`
 * taxonomy rail.
 */
import { COMPONENT_ICONS, UNIFIED_COMPONENT_GROUPS } from "@spinjs/components";
import { primitiveContracts, primitiveElements, PRIMITIVE_SHEETS } from "@spinjs/preset";

export interface NavLink {
  readonly title: string;
  readonly href: string;
  readonly summary?: string;
}

export interface NavGroup {
  readonly id: string;
  readonly label: string;
  readonly items: readonly NavLink[];
}

/** The top bar's worlds, with the path prefixes each one is current for. */
export const TOP_SECTIONS: readonly (NavLink & {
  readonly active: readonly string[];
})[] = [
  {
    title: "Docs",
    href: "/docs/getting-started/overview",
    active: ["/docs"],
  },
  {
    title: "Components",
    href: "/components",
    active: ["/components"],
  },
  {
    title: "Playground",
    href: "/playground",
    active: ["/playground"],
  },
  {
    title: "Studio",
    href: "/studio",
    active: ["/studio"],
  },
];

/** The `/docs/*` handbook rail, organized by topic subgroup. */
export const DOCS_GROUPS: readonly NavGroup[] = [
  {
    id: "getting-started",
    label: "Getting Started",
    items: [
      {
        title: "Why Spin",
        href: "/docs/getting-started/overview",
        summary: "A design system and portable component runtime for humans and coding agents.",
      },
      {
        title: "How Spin Works",
        href: "/docs/getting-started/architecture",
        summary:
          "How universal tokens, atomic utilities, primitives, behavior, and verification form one contract.",
      },
      {
        title: "Design systems",
        href: "/docs/getting-started/design-systems",
        summary: "The contract Spin creates first, how apps consume it, and how teams share it.",
      },
      {
        title: "Quickstart",
        href: "/docs/getting-started/quickstart",
        summary: "Go from an empty Vite + React screen to themed, verified UI.",
      },
      {
        title: "Bundler Setup",
        href: "/docs/getting-started/install",
        summary: "Wire the build once and keep the design contract in spin.ts.",
      },
      {
        title: "Adopting Spin",
        href: "/docs/getting-started/paths",
        summary:
          "Bring tokens, primitives, components, and enforcement into an existing product one layer at a time.",
      },
    ],
  },
  {
    id: "theme",
    label: "Themes & Tokens",
    items: [
      {
        title: "Themes & Tokens",
        href: "/docs/theme/overview",
        summary:
          "The design contract: languages, brands, facets, resolved themes, and the axes that compose.",
      },
      {
        title: "Theme Files",
        href: "/docs/theme/customization",
        summary:
          "Author token overrides, per-element decisions, and focused palette or density files.",
      },
      {
        title: "Colors",
        href: "/docs/theme/palettes",
        summary:
          "Semantic surfaces, actions, status colors, paired inks, and contrast-checked palettes.",
      },
      {
        title: "Typography",
        href: "/docs/theme/fonts",
        summary: "Named type styles, font loading, and hierarchy without one-off utility stacks.",
      },
      {
        title: "Light & Dark Modes",
        href: "/docs/theme/modes",
        summary: "Resolve one design for light and dark without dark: overrides or layout shift.",
      },
      {
        title: "Alternate Palettes",
        href: "/docs/theme/facets",
        summary: "Change a colorway without duplicating typography, spacing, shape, or behavior.",
      },
      {
        title: "Density",
        href: "/docs/theme/density",
        summary: "Swap the spacing scale for compact tools or spacious pages.",
      },
      {
        title: "Theme Validation",
        href: "/docs/theme/validation",
        summary: "Catch broken contrast, scales, motion, modes, and structure before the browser.",
      },
    ],
  },
  {
    id: "utilities",
    label: "Styling & Utilities",
    items: [
      {
        title: "Utility Classes",
        href: "/docs/utilities/overview",
        summary: "A familiar atomic language with a closed, theme-backed vocabulary.",
      },
      {
        title: "Layout",
        href: "/docs/utilities/layout",
        summary:
          "Spacing, sizing, responsive breakpoints, positioning, anchors, icons, and bare controls.",
      },
      {
        title: "Surfaces",
        href: "/docs/utilities/surfaces",
        summary: "Semantic color roles, borders, text tones, opacity, and scoped modes.",
      },
      {
        title: "Motion",
        href: "/docs/utilities/motion",
        summary: "Theme-backed transitions, easing, entrances, and reduced-motion protection.",
      },
      {
        title: "Shortcuts",
        href: "/docs/utilities/shortcuts",
        summary: "Name the utility compositions your project repeats in spin/shortcuts.json.",
      },
    ],
  },
  {
    id: "primitives",
    label: "Primitives",
    items: [
      {
        title: "Overview",
        href: "/docs/primitives/overview",
        summary: `${Object.keys(PRIMITIVE_SHEETS).length} styled element contracts, one explicit import manifest.`,
      },
      {
        title: "Using primitives",
        href: "/docs/primitives/using",
        summary: "Write native tags, choose closed variants, and keep layout in utilities.",
      },
      {
        title: "Custom primitives",
        href: "/docs/primitives/custom-css",
        summary: "Copy, replace, or author a stylesheet without leaving the theme contract.",
      },
      {
        title: "Prose",
        href: "/docs/primitives/prose",
        summary: "Document typography, inline modifiers, and list behavior from the theme.",
      },
    ],
  },
  {
    id: "components",
    label: "Components",
    items: [
      {
        title: "Interactive components",
        href: "/docs/components/overview",
        summary:
          "Copy, register, render, and style portable behavior without coupling it to application logic.",
      },
      {
        title: "Controllers",
        href: "/docs/components/controllers",
        summary: "The host-side API for imperative commands and reactive state across frameworks.",
      },
      {
        title: "Actions",
        href: "/docs/components/actions",
        summary: "Reusable DOM behavior with an element-scoped update and destroy lifecycle.",
      },
      {
        title: "State machines & runtime",
        href: "/docs/components/machines",
        summary: "Signals, statecharts, and defineComponent for custom interactive behavior.",
      },
    ],
  },
  {
    id: "tooling",
    label: "Tooling & Agents",
    items: [
      {
        title: "Build gate & lints",
        href: "/docs/tooling/lints",
        summary: "Production enforcement, configurable advisory rules, and the language server.",
      },
      {
        title: "MCP & coding agents",
        href: "/docs/tooling/mcp",
        summary:
          "Connect agents to real component, utility, icon, finding, issue, and Studio draft data.",
      },
    ],
  },
  {
    id: "reference",
    label: "Reference",
    items: [
      {
        title: "Token Reference",
        href: "/docs/theme/reference",
        summary:
          "Complete catalog of color roles, typography, spacing, radius, shadow, and element tokens.",
      },
      {
        title: "Utility Catalog",
        href: "/docs/utilities/catalog",
        summary: "Searchable reference of every utility class available in Spin.",
      },
      {
        title: "CLI Reference",
        href: "/docs/tooling/cli",
        summary: "Command flags, bundler plugin options, and package exports.",
      },
    ],
  },
];

/** Flat ordered list of all docs pages with their parent group label. */
export interface DocsPageEntry extends NavLink {
  readonly groupId: string;
  readonly groupLabel: string;
}

export const ALL_DOCS_PAGES: readonly DocsPageEntry[] = DOCS_GROUPS.flatMap((group) =>
  group.items.map((item) => ({
    ...item,
    groupId: group.id,
    groupLabel: group.label,
  })),
);

/** Look up a docs page entry and its previous/next neighbors by pathname. */
export function docsPageContext(pathname: string): {
  readonly current?: DocsPageEntry;
  readonly prev?: DocsPageEntry;
  readonly next?: DocsPageEntry;
} {
  const clean = pathname.replace(/\/$/, "");
  const idx = ALL_DOCS_PAGES.findIndex((entry) => entry.href === clean);
  if (idx === -1) return {};
  return {
    current: ALL_DOCS_PAGES[idx],
    prev: idx > 0 ? ALL_DOCS_PAGES[idx - 1] : undefined,
    next: idx + 1 < ALL_DOCS_PAGES.length ? ALL_DOCS_PAGES[idx + 1] : undefined,
  };
}

/** Legacy URL redirects so existing bookmarks and links resolve to `/docs/*`. */
export const LEGACY_DOCS_REDIRECTS: Readonly<Record<string, string>> = {
  "/docs": "/docs/getting-started/overview",
  "/docs/getting-started": "/docs/getting-started/overview",
  "/docs/themes": "/docs/theme/overview",
  "/docs/authoring": "/docs/components/overview",
  "/docs/tooling": "/docs/tooling/lints",
  "/start": "/docs/getting-started/overview",
  "/start/quickstart": "/docs/getting-started/quickstart",
  "/start/install": "/docs/getting-started/install",
  "/start/paths": "/docs/getting-started/paths",
  "/start/model": "/docs/getting-started/architecture",
  "/why": "/docs/getting-started/overview",
  "/themes": "/docs/theme/overview",
  "/themes/authoring": "/docs/theme/validation",
  "/themes/schema": "/docs/theme/reference",
  "/themes/languages": "/docs/theme/overview",
  "/themes/styles": "/docs/theme/customization",
  "/docs/themes/authoring": "/docs/theme/validation",
  "/docs/themes/schema": "/docs/theme/reference",
  "/docs/themes/languages": "/docs/theme/overview",
  "/docs/themes/styles": "/docs/theme/customization",
  "/guide": "/docs/primitives/overview",
  "/guide/markup": "/docs/primitives/overview",
  "/guide/css": "/docs/utilities/shortcuts",
  "/guide/components": "/docs/components/overview",
  "/guide/machines": "/docs/components/machines",
  "/guide/install": "/docs/getting-started/install",
  "/guide/themes": "/docs/theme/overview",
  "/guide/verify": "/docs/tooling/lints",
  "/utilities": "/docs/utilities/catalog",
  "/tokens": "/docs/utilities/catalog",
  "/tooling": "/docs/tooling/lints",
  "/tooling/lints": "/docs/tooling/lints",
  "/tooling/cli": "/docs/tooling/cli",
  "/tooling/mcp": "/docs/tooling/mcp",
};

export interface ComponentNavItem {
  readonly name: string;
  readonly icon: string;
  readonly href: string;
}

export interface ComponentNavGroup {
  readonly id: string;
  readonly label: string;
  readonly items: readonly ComponentNavItem[];
}

/** Tag names that resolve to the component that owns them. */
export const COMPONENT_ALIASES: Readonly<Record<string, string>> = {
  input: "field",
  textarea: "field",
  typography: "prose",
};

/** Machine members, read off the shared table's `component-` prefix. */
const MACHINES = new Set(
  UNIFIED_COMPONENT_GROUPS.flatMap((group) =>
    group.members
      .filter((member) => member.startsWith("component-"))
      .map((member) => member.slice("component-".length)),
  ),
);
function unifiedHref(member: string): string {
  const bare = member.replace(/^component-/, "");
  return MACHINES.has(bare) ? `/components/machine-${bare}` : `/components/${bare}`;
}
function unifiedIcon(member: string): string {
  const bare = member.replace(/^component-/, "");
  if (MACHINES.has(bare)) return COMPONENT_ICONS[bare] ?? "i-lucide-box";
  return primitiveElements.find((element) => element.name === bare)?.icon ?? "i-lucide-box";
}
function unifiedKnown(member: string): boolean {
  const bare = member.replace(/^component-/, "");
  return MACHINES.has(bare) || bare in primitiveContracts;
}
export const COMPONENT_GROUPS: readonly ComponentNavGroup[] = UNIFIED_COMPONENT_GROUPS.map(
  (group) => ({
    id: group.id,
    label: group.label,
    items: group.members.filter(unifiedKnown).map((member) => ({
      name: member.replace(/^component-/, ""),
      icon: unifiedIcon(member),
      href: unifiedHref(member),
    })),
  }),
).filter((group) => group.items.length > 0);
