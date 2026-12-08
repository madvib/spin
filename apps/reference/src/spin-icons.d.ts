/**
 * Brand icons for TypeScript.
 *
 * GENERATED from the brand maps. Do not edit by hand.
 */
declare module "spin/icons" {
  /** Semantic icon names the brand serves. */
  export type IconName = "arrow-down" | "arrow-left" | "arrow-right" | "arrow-up" | "calendar" | "check" | "check-circle" | "chevron-down" | "chevron-left" | "chevron-right" | "chevron-up" | "clock" | "close" | "cog" | "copy" | "dots" | "download" | "edit" | "error" | "external" | "eye" | "eye-off" | "filter" | "heart" | "home" | "info" | "lock" | "logo" | "menu" | "minus" | "moon" | "plus" | "refresh" | "search" | "settings" | "star" | "sun" | "trash" | "upload" | "user" | "warning" | "x-circle";
  /** Glyph styles the mappings ship. */
  export type IconStyle = "filled" | "outline";
  /** One icon, one atomic class. */
  export function icon(name: IconName, opts?: { style?: IconStyle; size?: string }): string;
}
