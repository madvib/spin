export const PRIMITIVES_SNIPPETS = {
  entry: `/* spin/styles.css */
@import "@spinjs/dev/reset.css";
@import "@spinjs/dev/theme.css";
@import "@spinjs/dev/primitives.css";
@import "@spinjs/dev/utilities.css";`,
  appImport: `import "../spin/styles.css";`,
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
  markup: `<button type="button" class="primary s-sm">Save change</button>
<button type="button" class="secondary">Cancel</button>
<button type="button" class="ghost icon s-sm" aria-label="Refresh">
  <span class="i-lucide-refresh-cw" aria-hidden="true"></span>
</button>`,
  overrides: `<button type="button" class="primary mt-4">Save change</button>`,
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
