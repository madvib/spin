/**
 * Spin's shipped primitive definitions, for design-system authors.
 *
 * A design system adopts defaults by re-exporting from here, customizes
 * by vendoring (copy), or opts out by absence. Application code never
 * imports this subpath — the plugin rejects it outside a design
 * system's own files, because primitives are design-owned: app code
 * imports them from its design system package.
 */
export * from "@spinjs/primitives";
