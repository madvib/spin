export const PRIMITIVES_SNIPPETS = {
  appImport: `import "acme-ui/styles.css";`,
  typed: `import { button } from "acme-ui/primitives";

export const save = button({ tone: "primary", size: "sm" });`,
  markup: `<button type="button" class={button({ tone: "primary", size: "sm" })}>Save change</button>
<button type="button" class={button({ tone: "secondary" })}>Cancel</button>
<button type="button" class={button({ tone: "ghost", size: "sm" })} aria-label="Refresh">
  <span class={icon("refresh", { size: "sm" })} aria-hidden="true"></span>
</button>`,
  overrides: `<button type="button" class={cx(button({ tone: "primary" }), ui({ marginTop: tokens.spacing[4] }))}>Save change</button>`,
  form: `<form class={ui({
  display: "flex",
  maxWidth: tokens.breakpoint.md,
  flexDirection: "column",
  gap: tokens.spacing[4],
})}>
    <label><span>Service name</span><input type="text" class={field()} value="checkout-api" /></label>
    <label><span>Target</span><select aria-label="Target" class={field()}><option>production</option><option>staging</option></select></label>
    <label><span>Reason</span><textarea class={field()} rows={2} placeholder="Why are you rolling back?"></textarea></label>
    <div class={ui({
      display: "flex",
      flexWrap: "wrap",
      gap: tokens.spacing[2],
    })}>
      <button type="submit" class={button({ tone: "primary" })}>Deploy</button>
      <button type="button" class={button({ tone: "secondary" })}>Save draft</button>
    </div>
  </form>`,
  validity: `<label><span>Version</span><input type="text" class={field()} aria-invalid="true" value="v4.12.0-rc1" /></label>`,
  customTyped: `// spin/primitives/callout.primitive.ts
import { tokens } from "acme-ui/tokens";
import { definePrimitive } from "@spinjs/runtime";

export const callout = definePrimitive("callout", {
  base: {
    borderRadius: tokens.radius.surface,
    backgroundColor: tokens.color.surface_raised,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    padding: tokens.spacing[4],
    textStyle: "body",
  },
  variants: {
    tone: {
      quiet: { backgroundColor: tokens.color.surface },
      loud: { backgroundColor: tokens.color.primary, color: tokens.color.on_primary },
    },
  },
});`,
  listCmd: `npx spin primitive list`,
  copyCmd: `npx spin primitive copy button`,
} as const;
