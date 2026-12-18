// Single navigation source for the docs site.
import { PRIMITIVES } from "@spinjs/primitives/definitions";

export interface NavLink {
  readonly title: string;
  readonly href: string;
  readonly summary?: string;
}

export interface NavGroup {
  readonly id: string;
  readonly label: string;
  readonly sections: readonly {
    readonly label?: string;
    readonly items: readonly NavLink[];
  }[];
}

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
  ...(import.meta.env?.DEV
    ? [
        {
          title: "Playground",
          href: "/playground",
          active: ["/playground"],
        },
      ]
    : []),

];

export const TYPED_PRIMITIVE_COUNT = PRIMITIVES.length;

export const WHY_SPIN = {
  title: "Why Spin?",
  href: "/docs/getting-started/overview",
  summary: "Spin is a UI framework that gives coding agents tools built around your project’s design tokens and components.",
} as const;

export const DOCS_GROUPS: readonly NavGroup[] = [
  {
    id: "getting-started",
    label: "Getting Started",
    sections: [
      {
        items: [
          WHY_SPIN,
          {
            title: "Quickstart",
            href: "/docs/getting-started/quickstart",
            summary: "Set up Spin in an app and try a working control styled by your brand.",
          },
          {
            title: "Your design system",
            href: "/docs/getting-started/design-systems",
            summary: "Understand what your app imports and what you can share across projects.",
          },
          {
            title: "Working with agents",
            href: "/docs/tooling/mcp",
            summary: "Connect your agent to Spin, give it feedback on a running app, and verify the fix.",
          },
          {
            title: "Adopting Spin",
            href: "/docs/getting-started/paths",
            summary: "Add Spin to an existing app without replacing its framework, build, or component library.",
          },
        ],
      },
    ],
  },
  {
    id: "concepts",
    label: "Concepts",
    sections: [
      {
        items: [
          {
            title: "How Spin Works",
            href: "/docs/getting-started/architecture",
            summary: "Follow a design decision from the theme through the build to the browser.",
          },
          {
            title: "Themes & Tokens",
            href: "/docs/theme/overview",
            summary: "How brands, palettes, and modes determine the values of your tokens.",
          },
          {
            title: "Styling with ui()",
            href: "/docs/utilities/overview",
            summary: "Use theme values to style an element and arrange a page.",
          },
          {
            title: "Primitives",
            href: "/docs/primitives/overview",
            summary: `How ${TYPED_PRIMITIVE_COUNT} typed primitives style native HTML elements.`,
          },
          {
            title: "Components",
            href: "/docs/components/overview",
            summary: "How interactive components work and what you own when you copy one.",
          },
          {
            title: "State machines & runtime",
            href: "/docs/components/machines",
            summary: "How a component turns input into state changes, DOM updates and events your app can use.",
          },
        ],
      },
    ],
  },
  {
    id: "guides",
    label: "Guides",
    sections: [
      {
        label: "Project setup",
        items: [
          {
            title: "Bundler Setup",
            href: "/docs/getting-started/install",
            summary: "Connect the Spin plugin to your existing build.",
          },
          {
            title: "Build checks & lints",
            href: "/docs/tooling/lints",
            summary: "Diagnose a failed build and configure your linter and editor.",
          },
        ],
      },
      {
        label: "Theming",
        items: [
          {
            title: "Colors",
            href: "/docs/theme/palettes",
            summary: "Choose background and text colors that work together in light and dark mode.",
          },
          {
            title: "Typography",
            href: "/docs/theme/fonts",
            summary: "Load fonts and choose styles for headings, labels, and body text.",
          },
          {
            title: "Light & Dark Modes",
            href: "/docs/theme/modes",
            summary: "Switch modes without changing your markup or flashing the wrong theme.",
          },
          {
            title: "Alternate Palettes",
            href: "/docs/theme/facets",
            summary: "Change colors without duplicating typography, spacing, shape, or behavior.",
          },
          {
            title: "Density",
            href: "/docs/theme/density",
            summary: "Switch between compact and spacious layouts.",
          },
          {
            title: "Theme Validation",
            href: "/docs/theme/validation",
            summary: "Catch contrast, scale, motion, mode, and structure issues before the browser.",
          },
        ],
      },
      {
        label: "Styling",
        items: [
          {
            title: "Layout",
            href: "/docs/utilities/layout",
            summary: "Spacing, sizing, responsive breakpoints, positioning, anchors, icons, and bare controls.",
          },
          {
            title: "Surfaces",
            href: "/docs/utilities/surfaces",
            summary: "Surface layers, borders, text colors, transparency, and scoped modes.",
          },
          {
            title: "Motion",
            href: "/docs/utilities/motion",
            summary: "Theme durations and easing, transitions, named animations, and reduced-motion protection.",
          },
          {
            title: "Patterns",
            href: "/docs/utilities/patterns",
            summary: "Stack, Row, Grid and Box for repeated layouts, with theme-scale props and responsive maps.",
          },
          {
            title: "Long-form content",
            href: "/docs/theme/long-form",
            summary: "Style articles, lists, figures, and code with the prose element and named type styles.",
          },
        ],
      },
      {
        label: "Component authoring",
        items: [
          {
            title: "Using primitives",
            href: "/docs/primitives/using",
            summary: "Apply primitives to native elements, choose their options, and compose them with layout.",
          },
          {
            title: "Custom primitives",
            href: "/docs/primitives/custom-css",
            summary: "Define your own primitive or copy a shipped definition to customize it.",
          },
          {
            title: "Write a .spin component",
            href: "/docs/components/spin-tutorial",
            summary: "Build a component and use it in a page.",
          },
          {
            title: "Actions",
            href: "/docs/components/actions",
            summary: "Add reusable behavior such as focus or outside-click handling.",
          },
        ],
      },
    ],
  },
  {
    id: "reference",
    label: "Reference",
    sections: [
      {
        items: [
          {
            title: "Theme Files",
            href: "/docs/theme/customization",
            summary: "Edit theme values and organize palettes and spacing.",
          },
          {
            title: "Token Reference",
            href: "/docs/theme/reference",
            summary: "Color roles, typography, spacing, radius, shadow, and element tokens.",
          },
          {
            title: "Utility Catalog",
            href: "/docs/utilities/catalog",
            summary: "Search the properties, style controls and state keys you can pass to ui().",
          },
          {
            title: ".spin syntax",
            href: "/docs/components/spin-syntax",
            summary: "Setup script, part spreads, expressions, events, loops and slots in .spin files.",
          },
          {
            title: "Element API",
            href: "/docs/components/element-api",
            summary: "Call a component's commands and follow its events from React, Vue, Svelte, or vanilla.",
          },
          {
            title: "CLI Reference",
            href: "/docs/tooling/cli",
            summary: "Commands, init flags, bundler plugin options, and published package subpaths.",
          },
        ],
      },
    ],
  },
];

export interface DocsPageEntry extends NavLink {
  readonly groupId: string;
  readonly groupLabel: string;
}

export const ALL_DOCS_PAGES: readonly DocsPageEntry[] = DOCS_GROUPS.flatMap((group) =>
  group.sections.flatMap(({ items }) =>
    items.map((item) => ({
      ...item,
      groupId: group.id,
      groupLabel: group.label,
    })),
  ),
);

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

export function pageTitle(title: string): string {
  return `${title} · Spin Docs`;
}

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

