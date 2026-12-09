/**
 * The lints page's specimens: one bad/good pair per rule.
 *
 * Beside the page rather than in it so the snippets gate can import the
 * pairs without executing the page's Solid tree: the gate runs each bad
 * specimen through the real rules and each good specimen to silence, so
 * the page can never show a finding that does not fire or a remedy that
 * does not fix.
 */
export const PAIRS: readonly {
  rule: string;
  bad: string;
  good: string;
  note: string;
}[] = [
  {
    rule: "spin/closed-vocabulary",
    bad: `<div class="type-caption p-13">Quarterly revenue</div>`,
    good: `<div class="type-caption p-4">Quarterly revenue</div>`,
    note:
      "p-13 is not a declared spacing step — it emits no CSS. The fix names a declared step.",
  },
  {
    rule: "spin/no-handwritten-tokens",
    bad: `<span style="color: #2563eb">Pinned blue</span>`,
    good: `<span class="text-primary">Pinned blue</span>`,
    note:
      "Spend the token through a utility instead of setting theme-owned properties by hand.",
  },
];
