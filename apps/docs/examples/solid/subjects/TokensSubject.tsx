// Spends the generated tokens module — the typed API over your brand document.
// The document is authored in Studio; this file only reads it.
import { For } from "solid-js";
import { ui } from "@spinjs/runtime";
import { tokens } from "minimal-ui/tokens";
import { table } from "minimal-ui/primitives";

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

export function TokensSubject() {
  return (
    <table class={table({ wrap: "true" })}>
      <thead>
        <tr>
          <th>Token</th>
          <th>Sample</th>
        </tr>
      </thead>
      <tbody>
        <For each={TOKEN_ROWS}>
          {([name, cls]) => (
            <tr>
              <td>{name}</td>
              <td class={cls}>{name}</td>
            </tr>
          )}
        </For>
      </tbody>
    </table>
  );
}
