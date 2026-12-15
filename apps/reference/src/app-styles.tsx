import { neg, rem, ui, vh } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";

export const SURFACE_LINK = ui({
  flex: 1,
  minHeight: 0,
  minWidth: 0,
  justifyContent: "center",
  whiteSpace: "nowrap",
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: "transparent",
  backgroundColor: "transparent",
  paddingInline: tokens.spacing[1],
  paddingBlock: tokens.spacing[1],
  textStyle: "caption",
  textTransform: "none",
  color: tokens.color.text_muted,
  fontStyle: "normal",
  boxShadow: "none",
  states: { hover: { borderColor: tokens.color.border_strong } },
});

/** The paint a current tile adds: strong edge, raised surface. Shared by the switch and the rail rows. */
export const CURRENT_TILE = ui({
  borderColor: tokens.color.border_strong,
  backgroundColor: tokens.color.surface_raised,
});

/** The group either switch or toggle is drawn in. */
export const SEGMENT_GROUP = ui({
  display: "flex",
  width: "full",
  minWidth: 0,
  flexShrink: 0,
  gap: tokens.spacing[1],
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  padding: tokens.spacing[1],
});

/** Rail row shared by both surfaces: full-width tile, start-aligned (button primitive centers bare controls). */
export const RAIL_LINK = ui({
  display: "flex",
  width: "full",
  alignItems: "center",
  gap: tokens.spacing[2],
  justifyContent: "start",
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: "transparent",
  backgroundColor: "transparent",
  padding: tokens.spacing[2],
  textAlign: "left",
  textStyle: "body",
  textTransform: "none",
  color: tokens.color.text_muted,
  fontStyle: "normal",
  boxShadow: "none",
  states: { hover: { backgroundColor: tokens.color.surface_raised } },
});

/** Rail group band: outranks its rows in size/weight/ink; wider air above than below. */
export const RAIL_BAND = ui({
  marginTop: tokens.spacing[4],
  marginBottom: tokens.spacing[2],
  display: "flex",
  alignItems: "center",
  gap: tokens.spacing[2],
  paddingInline: tokens.spacing[2],
  paddingBlock: tokens.spacing[1],
  textStyle: "body-emphasized",
  textTransform: "none",
  states: { first: { marginTop: 0 } },
});

/** Rail list heading: outranks group bands (three rail levels, three sizes). */
export const RAIL_HEAD = ui({
  marginBottom: tokens.spacing[2],
  display: "flex",
  alignItems: "center",
  gap: tokens.spacing[2],
  paddingInline: tokens.spacing[2],
  paddingTop: tokens.spacing[3],
  textStyle: "heading",
  textTransform: "none",
  states: { first: { marginTop: 0 } },
});

/** What the rail says when the search has left it nothing to say. */
export const RAIL_EMPTY = ui({
  paddingInline: tokens.spacing[2],
  paddingBlock: tokens.spacing[1],
  textStyle: "caption",
  color: tokens.color.text_muted,
});

/** Glyph beside a page title: muted, theme-sized. */
export const TITLE_ICON = ui({
  marginTop: tokens.spacing[1],
  flexShrink: 0,
  color: tokens.color.text_muted,
});

/** Section sub-heading: theme step, never smaller than items under it. */
export const SUBHEAD = ui({
  marginTop: tokens.spacing[8],
  marginBottom: tokens.spacing[2],
  textTransform: "none",
  states: { first: { marginTop: 0 } },
});

/** Rail search field chrome; the input strips its own (see SEARCH_INPUT). */
export const SEARCH_FIELD = ui({
  display: "flex",
  minWidth: 0,
  flexDirection: "row",
  alignItems: "center",
  gap: tokens.spacing[2],
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.field,
  paddingInline: tokens.spacing[2],
  paddingBlock: tokens.spacing[1],
  textStyle: "caption",
});
// Invariant: input inside SEARCH_FIELD drops its own border/padding/height — the field supplies all three.
export const SEARCH_INPUT = ui({
  width: "full",
  minHeight: 0,
  borderColor: "transparent",
  backgroundColor: "transparent",
  padding: 0,
  textStyle: "caption",
});

/** The quiet way out of a specimen: a link-shaped button. */
export const QUIET_BUTTON = ui({
  alignSelf: "start",
  display: "inline-flex",
  minHeight: 0,
  alignItems: "center",
  gap: tokens.spacing[1],
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: "transparent",
  backgroundColor: "transparent",
  paddingInline: tokens.spacing[2],
  paddingBlock: tokens.spacing[1],
  textStyle: "code",
  textTransform: "none",
  color: tokens.color.text_muted,
  fontStyle: "normal",
  boxShadow: "none",
  states: { hover: { borderColor: tokens.color.border_strong } },
});

/** Specimen panel: grows to content; padding stays at the page step. */
export const SPECIMEN_PANEL = ui({
  minHeight: tokens.spacing[16],
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "dashed",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
  padding: tokens.spacing[6],
  boxShadow: tokens.shadow.sm,
});

/** The measure a specimen's content is set at. */
export const SPECIMEN_MEASURE = ui({ maxWidth: tokens.breakpoint.md });

/** The measure and ink of page prose. */
export const PROSE = ui({ maxWidth: tokens.breakpoint.md, color: tokens.color.text_muted });

/** Rail/section label truncated to one line. */
export const TRUNC_LABEL = ui({
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

/** Muted code text (kind labels, counts). */
export const MUTED_CODE = ui({ textStyle: "code", color: tokens.color.text_muted });

/** Count pinned to a row's trailing edge. */
export const COUNT_BADGE = ui({
  marginInlineStart: "auto",
  flexShrink: 0,
  textStyle: "code",
  color: tokens.color.text_muted,
});

/** Rail: sticky/full-height at sm+, stacked bounded block below (list scrolls inside). */
export const RAIL_NAV = ui({
  position: { base: "relative", sm: "sticky" },
  top: 0,
  display: "flex",
  height: { base: "auto", sm: vh(100) },
  maxHeight: { base: vh(60), sm: vh(100) },
  width: { base: "full", sm: rem(16) },
  flexShrink: 0,
  flexDirection: "column",
  borderInlineEndWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
});
/** The sticky header chrome: brand row, theme row, pulled to the rail's edges. */
export const APP_HEADER = ui({
  position: "sticky",
  top: 0,
  zIndex: tokens.z_index.dropdown,
  marginInline: neg(tokens.spacing[4]),
  marginTop: neg(tokens.spacing[4]),
  marginBottom: tokens.spacing[2],
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[1],
  borderBottomWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
  paddingInline: tokens.spacing[4],
  paddingBlock: tokens.spacing[2],
});


