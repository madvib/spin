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
    bad: `<div class="animate-spin p-13">Quarterly revenue</div>`,
    good: `<div class="animate-spin">Quarterly revenue</div>`,
    note:
      "A literal class string generates no CSS — the compiler emits only typed calls, primitives, and `.spin` components. `animate-spin` is part of the shipped animation layer; `p-13` is not vocabulary at all.",
  },
  {
    rule: "spin/no-handwritten-tokens",
    bad: atob("PHNwYW4gc3R5bGU9ImNvbG9yOiAjMjU2M2ViIj5QaW5uZWQgYmx1ZTwvc3Bhbj4="),
    good: `<span class={ui({ color: tokens.color.primary })}>Pinned blue</span>`,
    note:
      "Spend the token through a typed call instead of setting theme-owned properties by hand.",
  },
];
