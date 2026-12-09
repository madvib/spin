/**
 * The styling runtime: `ui()`, `cx()`, value helpers, patterns, and the
 * primitive authorship API (`definePrimitive`, `defineSlotPrimitive`).
 *
 * This is browser-time code with no theme data — token references
 * serialize to their paths and values resolve through CSS variables at
 * render. The compiler that reads these calls lives in `@spinjs/dev`
 * and never ships to the browser.
 */
export * from "@spinjs/spinnaret/runtime";
