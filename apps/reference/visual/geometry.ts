/**
 * Geometry claims measured in the browser against theme-named values.
 * `geometryAudit` serialises helpers + claim functions into the tab via composition below.
 */

import type { GeometryClaim } from "@spin/check";

/** Claims each route is held to. */
const CLAIMS_BY_ROUTE: Record<string, readonly string[]> = {
  "/themes": ["no-horizontal-overflow"],
  "/components/table": ["striped-rows", "no-horizontal-overflow"],
  "/components/avatar": ["avatar-group-overlap", "avatar-square", "no-horizontal-overflow"],
  "/components/join": ["join-seam", "join-heights", "no-horizontal-overflow"],
  "/components/card": ["card-parts", "card-header", "card-actions", "no-horizontal-overflow"],
  "/components/details": ["details-stable", "nested-content-not-clipped", "no-horizontal-overflow"],
  "/components/checkbox": ["checkbox-square", "no-horizontal-overflow"],
  "/components/switch": ["switch-track", "no-horizontal-overflow"],
  "/components/field": ["form-controls-align", "no-horizontal-overflow"],
  "/components/label": ["inline-search-group", "no-horizontal-overflow"],
  "/components/component-angle-slider": ["angle-slider-geometry", "no-horizontal-overflow"],
};

/** The claims a route is held to; every route fits, every component paints. */
export function geometryClaimsFor(hash: string): readonly string[] {
  const explicit = CLAIMS_BY_ROUTE[hash];
  const claims: string[] = explicit === undefined ? [] : [...explicit];
  const component = hash.startsWith("/components/");
  if (component && !claims.includes("specimen-paints")) {
    claims.push("specimen-paints", "no-orphan-scrim");
  }
  if (component && !claims.includes("no-overlap")) claims.push("no-overlap");
  for (const claim of [
    "control-tiers",
    "scroller-containment",
    "spacing-rhythm",
    "top-layer-closed",
  ]) {
    // Utilities routes demonstrate overflow and clipping on purpose.
    if (claim === "scroller-containment" && hash.startsWith("/utilities")) continue;
    if (!claims.includes(claim)) claims.push(claim);
  }
  if (component && explicit === undefined) {
    claims.push("primitive-controls-paint", "no-giant-capsules");
  }
  if (!claims.includes("no-horizontal-overflow")) {
    claims.push("no-horizontal-overflow");
  }
  return claims;
}

import { geometryHelpers } from "./geometry-helpers.ts";
import { claimAvatarSquare, claimAvatarGroupOverlap, claimJoinSeam, claimStripedRows, claimCardHeader, claimCardActions } from "./geometry-claims-a.ts";
import { claimDetailsStable, claimJoinHeights, claimCardParts, claimCheckboxSquare, claimSwitchTrack } from "./geometry-claims-b.ts";
import { claimSpecimenPaints, claimNoOrphanScrim, claimTopLayerClosed } from "./geometry-claims-c.ts";
import { claimFormControlsAlign, claimInlineSearchGroup, claimNoGiantCapsules, claimNestedContentNotClipped } from "./geometry-claims-d.ts";
import { claimAngleSliderGeometry, claimPrimitiveControlsPaint, claimNoHorizontalOverflow, claimNoOverlap } from "./geometry-claims-e.ts";
import { claimControlTiers, claimScrollerContainment, claimSpacingRhythm } from "./geometry-claims-f.ts";

function auditMain(options: {
  readonly claims: readonly string[];
}): readonly GeometryClaim[] {
  const ctx = geometryHelpers();
  claimAvatarSquare(ctx, options.claims);
  claimAvatarGroupOverlap(ctx, options.claims);
  claimJoinSeam(ctx, options.claims);
  claimStripedRows(ctx, options.claims);
  claimCardHeader(ctx, options.claims);
  claimCardActions(ctx, options.claims);
  claimDetailsStable(ctx, options.claims);
  claimJoinHeights(ctx, options.claims);
  claimCardParts(ctx, options.claims);
  claimCheckboxSquare(ctx, options.claims);
  claimSwitchTrack(ctx, options.claims);
  claimSpecimenPaints(ctx, options.claims);
  claimNoOrphanScrim(ctx, options.claims);
  claimTopLayerClosed(ctx, options.claims);
  claimFormControlsAlign(ctx, options.claims);
  claimInlineSearchGroup(ctx, options.claims);
  claimNoGiantCapsules(ctx, options.claims);
  claimNestedContentNotClipped(ctx, options.claims);
  claimAngleSliderGeometry(ctx, options.claims);
  claimPrimitiveControlsPaint(ctx, options.claims);
  claimNoHorizontalOverflow(ctx, options.claims);
  claimNoOverlap(ctx, options.claims);
  claimControlTiers(ctx, options.claims);
  claimScrollerContainment(ctx, options.claims);
  claimSpacingRhythm(ctx, options.claims);
  return ctx.claims;
}

const auditMainSource = auditMain.toString();
const composed = (): string =>
  `(() => { ${[geometryHelpers, claimAvatarSquare, claimAvatarGroupOverlap, claimJoinSeam, claimStripedRows, claimCardHeader, claimCardActions, claimDetailsStable, claimJoinHeights, claimCardParts, claimCheckboxSquare, claimSwitchTrack, claimSpecimenPaints, claimNoOrphanScrim, claimTopLayerClosed, claimFormControlsAlign, claimInlineSearchGroup, claimNoGiantCapsules, claimNestedContentNotClipped, claimAngleSliderGeometry, claimPrimitiveControlsPaint, claimNoHorizontalOverflow, claimNoOverlap, claimControlTiers, claimScrollerContainment, claimSpacingRhythm].map((fn) => fn.toString()).join("\n")}\nreturn ${auditMainSource}; })()`;

export const geometryAudit = Object.assign(auditMain, { toString: composed });
