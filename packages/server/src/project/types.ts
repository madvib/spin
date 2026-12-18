/**
 * In-process shapes, never validated and never on the wire; everything a
 * procedure takes or answers lives in `./schema.ts`.
 */

/**
 * Resolved from `loadSpinIntegration(root)` and the `spin/` conventions,
 * never from build configuration text — answering must not run a build.
 */
export interface ProjectConfiguration {
  readonly themesDir: string;
  readonly componentsDir: string;
  readonly prefix: string | null;
}
