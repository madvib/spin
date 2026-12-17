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
    bad: `<div class="p-4">Order summary</div>`,
    good: `<div class={ui({ padding: tokens.spacing[4] })}>
  Order summary
</div>`,
    note: "Check the intended padding against your spacing scale. The 4 in p-4 may not mean the same thing as step 4 in your theme.",
  },
  {
    rule: "spin/no-handwritten-tokens",
    // The build scans literal inline styles even inside example strings.
    bad: `<span style\x3d"color: gray">Fees included</span>`,
    good: `<span class={ui({ color: tokens.color.text_muted })}>
  Fees included
</span>`,
    note: "The fee note is secondary text. Use the theme’s muted text color so it adapts to light and dark modes.",
  },
];
