/**
 * Brand icons for TypeScript.
 *
 * GENERATED from the brand maps. Do not edit by hand.
 */
declare module "spin/icons" {
  /** Semantic icon names the brand serves. */
  export type IconName = "align-left" | "arrow-down" | "arrow-left" | "arrow-right" | "arrow-up" | "arrow-up-right" | "box" | "calendar" | "check" | "check-circle" | "chevron-down" | "chevron-left" | "chevron-right" | "chevron-up" | "clock" | "close" | "compass" | "copy" | "dots" | "download" | "edit" | "error" | "external" | "eye" | "eye-off" | "file-text" | "filter" | "heart" | "home" | "info" | "layers" | "loader-circle" | "lock" | "menu" | "minus" | "moon" | "play" | "plus" | "refresh" | "refresh-cw" | "search" | "settings" | "sparkles" | "star" | "sun" | "trash" | "upload" | "user" | "warning" | "x-circle";
  /** Glyph styles the mappings ship. */
  export type IconStyle = "filled" | "outline";
  /** One icon, one atomic class. */
  export function icon(name: IconName, opts?: { style?: IconStyle; size?: string }): string;
}
