/**
 * The spin element vocabulary, for TypeScript — every framework, and none.
 *
 * FROZEN from the primitives manifest beside it. Do not edit by hand.
 *
 * The DOM map every framework reads. Each framework's own module
 * augmentation ships beside it (`elements-react.d.ts` and company):
 * reference this file and your framework's, and nothing else.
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

declare global {
  interface HTMLElementTagNameMap {
    "alert": HTMLElement;
    "badge": HTMLElement;
    "breadcrumbs": HTMLElement;
    "card": HTMLElement;
    "card-action": HTMLElement;
    "card-content": HTMLElement;
    "card-description": HTMLElement;
    "card-figure": HTMLElement;
    "card-footer": HTMLElement;
    "card-header": HTMLElement;
    "card-title": HTMLElement;
    "checkbox": HTMLElement;
    "field": HTMLElement;
    "icon": HTMLElement;
    "join": HTMLElement;
    "panel": HTMLElement;
    "prose": HTMLElement;
    "radio": HTMLElement;
    "range": HTMLElement;
    "skeleton": HTMLElement;
    "stat": HTMLElement;
    "swatch": HTMLElement;
    "tooltip": HTMLElement;
  }
}
