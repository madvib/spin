/**
 * The design-system surface for TypeScript, unbranded.
 *
 * The kit ships no brand: `spin/tokens` and `spin/primitives` resolve
 * against the consuming project's design system at compile time, so
 * token paths stay open here and close there.
 */
declare module "spin/tokens" {
  /** One token reference: CSS resolves it through its custom property. */
  export interface TokenRef {
    readonly token: string;
  }
  /** Every token by nested path. Open: the consumer's themes close it. */
  export interface Tokens {
    readonly [path: string]: any;
  }
  export const tokens: Tokens;
}

declare module "spin/primitives" {
  /** A primitive recipe call: variant map in, class string out. */
  export type PrimitiveFn = (args?: Record<string, unknown>) => string & Record<string, string>;
  export const alert: PrimitiveFn;
  export const badge: PrimitiveFn;
  export const breadcrumbs: PrimitiveFn;
  export const button: PrimitiveFn;
  export const card: PrimitiveFn;
  export const checkbox: PrimitiveFn;
  export const details: PrimitiveFn;
  export const dialog: PrimitiveFn;
  export const field: PrimitiveFn;
  export const fieldset: PrimitiveFn;
  export const hide: PrimitiveFn;
  export const hr: PrimitiveFn;
  export const join: PrimitiveFn;
  export const kbd: PrimitiveFn;
  export const label: PrimitiveFn;
  export const meter: PrimitiveFn;
  export const panel: PrimitiveFn;
  export const progress: PrimitiveFn;
  export const prose: PrimitiveFn;
  export const radio: PrimitiveFn;
  export const range: PrimitiveFn;
  export const skeleton: PrimitiveFn;
  export const stat: PrimitiveFn;
  export const swatch: PrimitiveFn;
  export const switchInput: PrimitiveFn;
  export const table: PrimitiveFn;
  export const tooltip: PrimitiveFn;
}
