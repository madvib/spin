import { icon } from "studio-ui/icons";
// Data only (no JSX/Solid): read by the app, tests, and scripts.
type ChromePlace = "mark" | "concern" | "foot";

/** One route, and what the studio knows about it. */
export interface StudioRoute {
  readonly path: string;
  /** The chrome's tooltip. */
  readonly label: string;
  /** The chrome's glyph, as a whole utility class — the scanner reads source. */
  readonly icon: string;
  /** One plain-words line under the label in the navigation card. */
  readonly description: string;
  /** Absent means the route is served but the chrome does not offer it. */
  readonly place?: ChromePlace;
  /** Token path prefixes this route's editor owns, so a readout can link to it. */
  readonly owns?: readonly (readonly string[])[];
  /**
   * Children as patterns joined onto `path`, `""` being the index. A pattern
   * with an open segment matches but is never navigated to directly.
   */
  readonly children?: readonly string[];
}

/** Every navigable route, in chrome order. */
export const ROUTES = [
  {
    path: "/",
    label: "Overview",
    icon: icon("loader-pinwheel"),
    description: "Project dashboard: active brand, token groups, components, and diagnostics",
    place: "mark",
  },
  {
    path: "/brand",
    label: "Brand",
    icon: icon("layers"),
    description: "Brand identity, parent design language, authored layers, and facets",
    place: "concern",
  },
  {
    path: "/tokens",
    label: "Tokens",
    icon: icon("palette"),
    description: "Color, type, spacing, style, motion, and icon tokens",
    place: "concern",
    owns: [["color"], ["font"], ["icon"], ["motion"], ["spacing"], ["breakpoint"], ["radius"], ["shadow"], ["z-index"], ["opacity"], ["border"], ["focus"]],
    children: ["", "/colors", "/type", "/type/faces", "/type/styles", "/type/ramps", "/icons", "/motion", "/spacing", "/style"],
  },
  {
    path: "/components",
    label: "Components",
    icon: icon("layout-dashboard"),
    description: "Primitives and machine components",
    place: "concern",
    children: ["", "/:name"],
  },
  {
    path: "/diagnostics",
    label: "Diagnostics",
    icon: icon("list-checks"),
    description: "Theme contract checks, source lints, and shortcut opportunities",
    place: "concern",
  },
  {
    path: "/inbox",
    label: "Inbox",
    icon: icon("inbox"),
    description: "Annotated UI issues queued for coding agents",
  },
  {
    path: "/preferences",
    label: "Preferences",
    icon: icon("settings"),
    description: "Project wiring and studio behavior",
    place: "foot",
  },
  {
    path: "/init",
    label: "Set up your design system",
    icon: icon("sparkles"),
    description: "The setup sequence: preset, colors, type, icons, primitives, tools",
  },
] as const satisfies readonly StudioRoute[];

function requiredRoute(path: string): StudioRoute {
  const route = ROUTES.find((candidate) => candidate.path === path);
  if (route === undefined) throw new Error(`no route at "${path}" in the route table`);
  return route;
}

/** Legacy paths -> current routes, derived from the table's token children. */
export const REDIRECTS: Readonly<Record<string, string>> = (() => {
  const tokens = requiredRoute("/tokens");
  const at = (child: string): string => `${tokens.path}${child}`;
  const redirects: Record<string, string> = {
    "/themes": at("/colors"),
    "/themes/type": at("/type/styles"),
    "/findings": requiredRoute("/diagnostics").path,
    "/type": at("/type/styles"),
  };
  for (const child of tokens.children ?? []) {
    if (child === "" || child === "/type") continue;
    redirects[`/themes${child}`] = at(child);
    if (!child.slice(1).includes("/")) redirects[child] = at(child);
  }
  return redirects;
})();

/** Every path the studio can be told to go to, for links and for gates. */
export const ROUTE_PATHS: readonly string[] = ROUTES.map((route) => route.path);

/** Every child pattern joined onto its route's path; open segments left open. */
export const CHILD_PATHS: readonly string[] = ROUTES.flatMap((route) =>
  ("children" in route ? route.children ?? [] : []).map((child) =>
    `${route.path}${child}`
  )
);

/** One route's path, as a type — so a router path cannot drift from the table. */
export type RoutePath = (typeof ROUTES)[number]["path"];

function claimedAt(place: ChromePlace): readonly StudioRoute[] {
  return ROUTES.filter((route) => "place" in route && route.place === place);
}

/** The single route at a place; claiming it twice (or never) is an error. */
function chromeAt(place: ChromePlace): StudioRoute {
  const claimed = claimedAt(place);
  if (claimed.length === 0) {
    throw new Error(
      `no route is placed at "${place}" in the chrome — one of the entries has to set place: "${place}"`,
    );
  }
  if (claimed.length > 1) {
    throw new Error(
      `the chrome's "${place}" is claimed by ${
        claimed.map((route) => route.path).join(" and ")
      } — a place in the chrome is one route`,
    );
  }
  return claimed[0]!;
}

/** The rail's mark: the link back to the overview. */
export const MARK: StudioRoute = chromeAt("mark");

/** The rail's concerns, in the order the rail offers them. */
export const CONCERNS: readonly StudioRoute[] = claimedAt("concern");
