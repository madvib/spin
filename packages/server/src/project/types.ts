/**
 * The shapes the project's operations read and answer with, never validated.
 *
 * These stay here because they never cross the wire: a project's own
 * directories and prefix are resolved in-process from the integration the
 * project declares and the conventions it holds. Everything a procedure
 * takes or answers lives in `./schema.ts` as the valibot schema that IS the
 * shape — the contract composes, never re-declares.
 */

/**
 * The local directories and moniker a project's build reads.
 *
 * Resolved from `loadSpinIntegration(root)` and the `spin/` conventions,
 * never from a build configuration's text: a configuration is a module, and
 * answering a question about a class must not run a build.
 */
export interface ProjectConfiguration {
  /** The directory the project's themes live in. */
  readonly themesDir: string;
  /** The directory the project's components live in. */
  readonly componentsDir: string;
  /** The component prefix declared by the integration, or null when unset. */
  readonly prefix: string | null;
}
