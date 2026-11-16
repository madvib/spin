export const PRIMITIVES_SNIPPETS = {
  entry: `import "spin/styles.css";`,
  allOff: `spin.vite({ primitives: false })`,
  staged: `spin.vite({
  // Enable Spin's element styles only for the tags you have migrated
  primitives: ["button", "badge", "card", "dialog"],
})`,
  markup: `<button type="button" class="primary s-sm">Save change</button>
<button type="button" class="secondary">Cancel</button>
<button type="button" class="ghost icon s-sm" aria-label="Refresh">
  <span class="i-lucide-refresh-cw" aria-hidden="true"></span>
</button>`,
  variantAttribute: `<button type="button" variant="primary">Save change</button>`,
  overrides: `<button type="button" class="primary mt-4">Save change</button>`,
  customSheet: `/* spin/primitives/button.css */
button:where(:not([role])) {
  @apply inline-flex min-h-control gap-2 type-label rounded-control;
  color: var(--color-text);
}

button.primary {
  @apply bg-primary text-on-primary border-primary;
}`,
  customSheetNewRoot: `/* spin/primitives/callout.css — a new primitive */
.callout {
  @apply rounded-surface border bg-surface-raised p-4 type-body;
}`,
  configDir: `// spin/config.json
{ "primitivesDir": "spin/primitives" }`,
  rejected: `button {
  color: #7c3aed;           /* hard-coded color */
  padding: 12px;            /* hard-coded size */
  outline: none !important; /* overrides everything */
}`,
} as const;
