// Spends the generated tokens module — the typed API over your brand document.
// The document is authored in Studio; this file only reads it.
import { ui } from "@spinjs/runtime";
import { tokens } from "minimal-ui/tokens";
import { table } from "minimal-ui/primitives";

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls?: string,
  text?: string,
): HTMLElementTagNameMap[K];
function el(tag: string, cls?: string, text?: string): HTMLElement {
  const node = document.createElement(tag);
  if (cls !== undefined) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

const TOKEN_ROWS: readonly (readonly [string, string])[] = [
  ["primary", ui({ backgroundColor: tokens.color.primary, color: tokens.color.on_primary })],
  ["surface", ui({ backgroundColor: tokens.color.surface })],
  [
    "success",
    ui({
      backgroundColor: tokens.color.semantic.success,
      color: tokens.color.on_semantic_success,
    }),
  ],
  [
    "warning",
    ui({
      backgroundColor: tokens.color.semantic.warning,
      color: tokens.color.on_semantic_warning,
    }),
  ],
  [
    "error",
    ui({ backgroundColor: tokens.color.semantic.error, color: tokens.color.on_semantic_error }),
  ],
  ["accent", ui({ backgroundColor: tokens.color.accent, color: tokens.color.on_accent })],
];

export function tokensSubject(): HTMLElement {
  const root = el("table", table({ wrap: "true" }));
  const headRow = el("tr");
  headRow.append(el("th", undefined, "Token"), el("th", undefined, "Sample"));
  const head = el("thead");
  head.append(headRow);
  const body = el("tbody");
  for (const [name, cls] of TOKEN_ROWS) {
    const row = el("tr");
    row.append(el("td", undefined, name), el("td", cls, name));
    body.append(row);
  }
  root.append(head, body);
  return root;
}
