/**
 * Single navigation source for the docs site: top-level worlds, the
 * subgrouped `/docs/*` handbook rail, and the unified `/components/*`
 * taxonomy rail.
 */
import { icon } from "@spinjs/spinnaret/runtime";
import { COMPONENT_ICONS, UNIFIED_COMPONENT_GROUPS } from "@spinjs/components";
import { primitiveContracts } from "@spinjs/primitives/contracts";
import { primitiveElements } from "@spinjs/primitives/catalog";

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
        title: "What is Spin?",
        href: "/docs/getting-started/overview",
        summary: "What Spin provides and where to start.",
      },
      {
        title: "Quickstart",
        href: "/docs/getting-started/quickstart",
        summary: "Add Spin to a React app and build a form.",
      },
      {
        title: "How Spin Works",
        href: "/docs/getting-started/architecture",
        summary: "How themes, styles, components, and build checks work together.",
      },
      {
        title: "Design systems",
        href: "/docs/getting-started/design-systems",
        summary: "Create a theme and share it between projects.",
      },
      {
        title: "Bundler Setup",
        href: "/docs/getting-started/install",
        summary: "Set up Spin with Vite, webpack, Rollup, or another bundler.",
      },
      {
        title: "Adopting Spin",
        href: "/docs/getting-started/paths",
        summary: "Add Spin gradually to an existing app.",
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
        summary: "Choose a starting theme and customize colors, type, and spacing.",
      },
      {
        title: "Theme Files",
        href: "/docs/theme/customization",
        summary: "Edit theme values and organize palettes and spacing.",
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
        title: "Long-form content",
        href: "/docs/theme/long-form",
        summary: "Style articles, lists, and code with the prose element and named type styles.",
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
        summary: "Use utility classes backed by your theme.",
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
        title: "Patterns",
        href: "/docs/utilities/patterns",
        summary: "Name the layouts your project repeats with pattern calls.",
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
        summary: `${Object.keys(primitiveContracts).length} primitive styles for HTML elements.`,
      },
      {
        title: "Using primitives",
        href: "/docs/primitives/using",
        summary: "Style native elements and choose their variants.",
      },
      {
        title: "Custom primitives",
        href: "/docs/primitives/custom-css",
        summary: "Copy or write a stylesheet for an element.",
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
        summary: "Add a select, menu, or other interactive component.",
      },
      {
        title: "Write a .spin component",
        href: "/docs/components/spin-tutorial",
        summary: "Build a small component and use it in a page.",
      },
      {
        title: ".spin syntax",
        href: "/docs/components/spin-syntax",
        summary: "Write expressions, events, loops, actions, and slots in .spin files.",
      },
      {
        title: "Controllers",
        href: "/docs/components/controllers",
        summary: "Control a component and read its state from your app.",
      },
      {
        title: "Actions",
        href: "/docs/components/actions",
        summary: "Add reusable behavior such as focus or outside-click handling.",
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
        summary: "Run build checks and configure linting and editor support.",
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
  "/docs/primitives/prose": "/docs/theme/long-form",
  "/guide": "/docs/primitives/overview",
  "/guide/markup": "/docs/primitives/overview",
  "/guide/css": "/docs/utilities/patterns",
  "/guide/components": "/docs/components/overview",
  "/guide/machines": "/docs/components/machines",
  "/guide/install": "/docs/getting-started/install",
  "/guide/themes": "/docs/theme/overview",
  "/guide/verify": "/docs/tooling/lints",
  "/utilities": "/docs/utilities/catalog",
  "/tokens": "/docs/theme/reference",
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
  if (MACHINES.has(bare)) return COMPONENT_ICONS[bare] ?? icon("box");
  return primitiveElements().find((element) => element.name === bare)?.icon ?? icon("box");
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
