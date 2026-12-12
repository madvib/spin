/**
 * One row of a component's showcase.
 *
 * `name` is the label; `html` is the markup an author would write, which is
 * the only honest example there is. A row is data so it can be rendered in a
 * reference, streamed over RPC, and asserted against in a test without each
 * consumer inventing its own shape.
 */
export interface FixtureExample {
  /** What this row demonstrates, rendered as its label. */
  readonly name: string;
  /**
   * The built markup the Preview renders: the typed calls in `source`
   * already evaluated.
   */
  readonly html: string;
  /**
   * The authored snippet shown in the Code tab: the typed calls
   * (`ui({…})`, `radio({})`, …) exactly as a consumer writes them, before
   * compilation. Every row carries one so the Code view never falls back
   * to showing compiled output as if it were authored markup.
   */
  readonly source: string;
}

export type ClassDocKind = "Base" | "Variant" | "Slot" | "State" | "Element";

/** One row in a component's call & element reference table. */
export interface ClassDoc {
  /** The call (`button({})`), selection (`tone: "primary"`), slot (`card().header`), state (`checked`), or element (`<summary>`) an author writes. */
  readonly name: string;
  /** Category badge shown in the Type column. */
  readonly kind: ClassDocKind;
  /** Concise description of what this call, slot, state, or element does. */
  readonly description: string;
}
