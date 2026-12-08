/**
 * Brand icons for TypeScript, unbranded.
 *
 * The kit ships no brand: its `icon()` calls resolve against the consuming
 * project's maps at compile time, so names stay open here and close there.
 */
declare module "spin/icons" {
  /** Semantic icon names the brand serves. Open: the consumer's maps close it. */
  export type IconName = string;
  /** Glyph styles the mappings ship. */
  export type IconStyle = string;
  /** One icon, one atomic class. */
  export function icon(name: IconName, opts?: { style?: IconStyle; size?: string }): string;
}
