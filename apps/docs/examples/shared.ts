/**
 * The subjects every framework renders.
 *
 * One markup builder per subject, not per framework: the point of the matrix is
 * that the same Spin vocabulary works under vanilla DOM, Solid, React, Vue,
 * and Svelte. Framework entries differ only in how they put this string on the
 * page. The builders spend the vocabulary the way app code does — `ui()` for
 * layout, primitive calls for controls — because the playground builds with
 * the 0.4 compiler, which generates styles from calls, not class strings.
 *
 * Primitives only. A machine tag would need the component compiler in every
 * framework build; machines are the docs page's subject, mounted there by the
 * gallery.
 */
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { badge, button, table } from "minimal-ui/primitives";

export type Subject = "fieldset" | "tokens" | "dialog";

export const SUBJECTS: readonly Subject[] = ["fieldset", "tokens", "dialog"];

const FIELDSET = `
<fieldset>
  <legend>Invite a teammate</legend>
  <p class="${ui({ color: tokens.color.text_muted })}">Workspace members can edit themes and deploy previews.</p>
  <div class="${ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}">
    <label for="guest">Work email</label>
    <input id="guest" type="email" placeholder="ada@acme.dev" />
  </div>
  <div class="${ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[2] })}">
    <button class="${button({ tone: "primary" })}" type="button">Send invite</button>
    <button class="${button({ tone: "secondary" })}" type="button">Copy link</button>
  </div>
  <badge class="${badge({ tone: "primary" })}">Admin</badge>
</fieldset>`;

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

const TOKENS = `
<table class="${table({ wrap: "true" })}">
  <thead>
    <tr><th>Token</th><th>Sample</th></tr>
  </thead>
  <tbody>
${TOKEN_ROWS.map(([name, cls]) => `    <tr><td>${name}</td><td class="${cls}">${name}</td></tr>`).join("\n")}
  </tbody>
</table>`;

const DIALOG = `
<fieldset>
  <legend>Release to production</legend>
  <p class="${ui({ color: tokens.color.text_muted })}">Native dialog styled by Spin tokens; Escape or Cancel closes it.</p>
  <button
    class="${button({ tone: "primary" })}"
    type="button"
    onclick="this.closest('fieldset').querySelector('dialog').showModal()"
  >
    Open dialog
  </button>
  <dialog>
    <form method="dialog" class="${ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[4] })}">
      <header>
        <h2>Confirm deployment</h2>
      </header>
      <p class="${ui({ color: tokens.color.text_muted })}">Promote build 2.4.0 to all production regions?</p>
      <footer>
        <button value="cancel">Cancel</button>
        <button class="${button({ tone: "primary" })}" value="confirm">Deploy now</button>
      </footer>
    </form>
  </dialog>
</fieldset>`;

export const SUBJECT_HTML: Readonly<Record<Subject, string>> = {
  fieldset: FIELDSET,
  tokens: TOKENS,
  dialog: DIALOG,
};
