/**
 * The spin element vocabulary for solid2, for TypeScript.
 *
 * FROZEN from the primitives manifest beside it. Do not edit by hand.
 *
 * Reference alongside `elements.d.ts`: the DOM map there, this module
 * here, and the framework's own templates typecheck.
 */
export {};

/** What every spin element accepts: the element's own attributes. */
interface SpinElementAttributes {
  class?: string;
  id?: string;
  role?: string;
  title?: string;
  children?: unknown;
  hidden?: boolean;
  open?: boolean;
  disabled?: boolean;
  [attribute: string]: unknown;
}

declare module "@solidjs/web/jsx-runtime" {
  namespace JSX {
    interface IntrinsicElements {
      "alert": SpinElementAttributes;
      "badge": SpinElementAttributes;
      "breadcrumbs": SpinElementAttributes;
      "card": SpinElementAttributes;
      "card-action": SpinElementAttributes;
      "card-content": SpinElementAttributes;
      "card-description": SpinElementAttributes;
      "card-figure": SpinElementAttributes;
      "card-footer": SpinElementAttributes;
      "card-header": SpinElementAttributes;
      "card-title": SpinElementAttributes;
      "checkbox": SpinElementAttributes;
      "field": SpinElementAttributes;
      "icon": SpinElementAttributes;
      "join": SpinElementAttributes;
      "panel": SpinElementAttributes;
      "prose": SpinElementAttributes;
      "radio": SpinElementAttributes;
      "range": SpinElementAttributes;
      "skeleton": SpinElementAttributes;
      "stat": SpinElementAttributes;
      "swatch": SpinElementAttributes;
      "tooltip": SpinElementAttributes;
    }
  }
}
