/**
 * Brand icons for TypeScript.
 *
 * GENERATED from the brand maps. Do not edit by hand.
 */
declare module "spin/icons" {
  /** Semantic icon names the brand serves. */
  export type IconName = "activity" | "arrow-down" | "arrow-left" | "arrow-right" | "arrow-up" | "arrow-up-right" | "box" | "calendar" | "check" | "check-circle" | "chevron-down" | "chevron-left" | "chevron-right" | "chevron-up" | "clock" | "close" | "code" | "contrast" | "copy" | "corner-down-left" | "dots" | "download" | "edit" | "ellipsis-vertical" | "eraser" | "error" | "external" | "eye" | "eye-off" | "file-code" | "filter" | "heart" | "home" | "inbox" | "info" | "layers" | "layout-dashboard" | "layout-grid" | "link-2" | "list-checks" | "loader-pinwheel" | "lock" | "menu" | "minus" | "monitor" | "moon" | "palette" | "panel-left" | "panel-right" | "pipette" | "play" | "plus" | "redo-2" | "refresh" | "refresh-cw" | "repeat" | "rotate-cw" | "ruler" | "save" | "search" | "settings" | "shapes" | "shield-alert" | "shield-check" | "sliders-horizontal" | "sparkles" | "square" | "square-mouse-pointer" | "square-play" | "star" | "sun" | "swatch-book" | "trash" | "type" | "undo-2" | "unlink" | "upload" | "user" | "warning" | "x-circle";
  /** Glyph styles the mappings ship. */
  export type IconStyle = "filled" | "outline";
  /** One icon, one atomic class. */
  export function icon(name: IconName, opts?: { style?: IconStyle; size?: string }): string;
}
