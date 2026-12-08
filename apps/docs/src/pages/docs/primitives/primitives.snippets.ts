export const PRIMITIVES_SNIPPETS = {
  entry: `/* spin/styles.css */
@import "@spinjs/dev/reset.css";
@import "@spinjs/dev/theme.css";
@import "@spinjs/dev/primitives.css";
@import "@spinjs/dev/utilities.css";`,
  appImport: `import "spin/styles.css";`,
  allOff: `/* spin/styles.css — omit primitives.css to leave native tags unstyled */
@import "@spinjs/dev/reset.css";
@import "@spinjs/dev/theme.css";
@import "@spinjs/dev/utilities.css";`,
  classMode: `/* spin/styles.css — class-based opt-in (<button class="button">) */
@import "@spinjs/dev/reset.css";
@import "@spinjs/dev/theme.css";
@import "@spinjs/dev/primitives/class.css";
@import "@spinjs/dev/utilities.css";`,
  staged: `/* spin/styles.css — opt in one primitive at a time */
@import "@spinjs/dev/reset.css";
@import "@spinjs/dev/theme.css";
@import "@spinjs/dev/primitives/button.css";
@import "@spinjs/dev/primitives/badge.css";
@import "@spinjs/dev/primitives/field.css";
@import "@spinjs/dev/utilities.css";`,
  markup: `<button type="button" class={button({ tone: "primary", size: "sm" })}>Save change</button>
<button type="button" class={button({ tone: "secondary" })}>Cancel</button>
<button type="button" class={button({ tone: "ghost", size: "sm" })} aria-label="Refresh">
  <span class="i-lucide-refresh-cw" aria-hidden="true"></span>
</button>`,
  overrides: `<button type="button" class={cx(button({ tone: "primary" }), ui({ marginTop: tokens.spacing[4] }))}>Save change</button>`,
  form: `<form class="flex max-w-prose flex-col gap-4">
    <label><span>Service name</span><input type="text" value="checkout-api"></label>
    <label><span>Target</span><select aria-label="Target"><option>production</option><option>staging</option></select></label>
    <label><span>Reason</span><textarea rows="2" placeholder="Why are you rolling back?"></textarea></label>
    <div class="flex flex-wrap gap-2">
      <button type="submit" class={button({ tone: "primary" })}>Deploy</button>
      <button type="button" class={button({ tone: "secondary" })}>Save draft</button>
    </div>
  </form>`,
  validity: `<label><span>Version</span><input type="text" aria-invalid="true" value="v4.12.0-rc1"></label>`,
  listCmd: `npx spin primitive list`,
  copyCmd: `npx spin primitive copy button`,
  customSheet: `/* spin/primitives/button.css */
:where(button:not([role])) {
  @apply inline-flex min-h-control gap-2 type-label rounded-control;
  color: var(--color-text);

  &.primary {
    @apply bg-primary text-on-primary border-primary;
  }
}`,
  customSheetNewRoot: `/* spin/primitives/callout.css — a new custom primitive */
.callout {
  @apply rounded-surface border bg-surface-raised p-4 type-body;
}`,
  rejected: `button {
  color: #7c3aed;           /* hard-coded color */
  padding: 12px;            /* hard-coded size */
  outline: none !important; /* overrides everything */
}`,
} as const;
