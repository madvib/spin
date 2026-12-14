/**
 * The routes the app owns (the landings and the montage); the visual check
 * walks exactly these. Registry-derived routes are not listed here.
 */

/** One route, as the app routes on it. */
export interface AppRoute {
  /** The hash the app routes on, without the leading '#'. */
  readonly hash: string;
  /** The heading the route has to render, when it has one to render. */
  readonly expectHeading: string | null;
}

/** The route the montage lives at. */
export const MONTAGE_ROUTE = "/themes";

/** The app-owned routes; `expectHeading` is what the check reads to know a route rendered. */
export const APP_ROUTES: readonly AppRoute[] = [
  { hash: "/", expectHeading: "Primitives" },
  { hash: "/components", expectHeading: "Primitives" },
  { hash: "/utilities", expectHeading: null },
  { hash: MONTAGE_ROUTE, expectHeading: "Themes" },
];
