/**
 * Spin's shipped primitive definitions, for design-system authors.
 *
 * A design system adopts defaults by re-exporting from here, customizes
 * by vendoring (copy), or opts out by absence. Application code never
 * imports this subpath — the plugin rejects it outside a design
 * system's own files, because primitives are design-owned: app code
 * imports them from its design system package.
 */
export { alert } from "@spinjs/primitives";
export { badge } from "@spinjs/primitives";
export { breadcrumbs } from "@spinjs/primitives";
export { button } from "@spinjs/primitives";
export { card } from "@spinjs/primitives";
export { checkbox } from "@spinjs/primitives";
export { details } from "@spinjs/primitives";
export { dialog } from "@spinjs/primitives";
export { field } from "@spinjs/primitives";
export { fieldGroup } from "@spinjs/primitives";
export { fieldset } from "@spinjs/primitives";
export { hide } from "@spinjs/primitives";
export { hr } from "@spinjs/primitives";
export { join } from "@spinjs/primitives";
export { kbd } from "@spinjs/primitives";
export { label } from "@spinjs/primitives";
export { loader } from "@spinjs/primitives";
export { meter } from "@spinjs/primitives";
export { panel } from "@spinjs/primitives";
export { progress } from "@spinjs/primitives";
export { prose } from "@spinjs/primitives";
export { radio } from "@spinjs/primitives";
export { range } from "@spinjs/primitives";
export { skeleton } from "@spinjs/primitives";
export { scrollArea } from "@spinjs/primitives";
export { stat } from "@spinjs/primitives";
export { swatch } from "@spinjs/primitives";
export { switchInput } from "@spinjs/primitives";
export { table } from "@spinjs/primitives";
