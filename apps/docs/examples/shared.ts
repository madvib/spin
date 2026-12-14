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
import { alert, badge, button, card, checkbox, label, stat, table } from "minimal-ui/primitives";

export type Subject = "fieldset" | "tokens" | "dialog" | "stats";

export const SUBJECTS: readonly Subject[] = ["fieldset", "tokens", "dialog", "stats"];

const FIELDSET = `
<fieldset>
  <legend>Invite a teammate</legend>
  <p class="${ui({ color: tokens.color.text_muted })}">Workspace members can edit themes and deploy previews.</p>
  <div class="${ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}">
    <label for="guest">Work email</label>
    <input id="guest" type="email" placeholder="ada@acme.dev" />
  </div>
  <label class="${label({})}"><input type="checkbox" class="${checkbox({})}"> Grant admin access</label>
  <div role="status" class="${alert({ tone: "accent" }).root}">
    <div class="${alert({}).body}">
      <p class="${alert({}).description}">Invites expire after 7 days.</p>
    </div>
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

const STATS = `
<section class="${ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[6] })}">
  <div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "start", gap: tokens.spacing[6] })}">
    <div class="${stat().root}">
      <div class="${stat().title}">Active users</div>
      <div class="${stat().value}">12,480</div>
      <div class="${stat({ tone: "success" }).delta}">+8.2%</div>
      <div class="${stat().desc}">vs last week</div>
    </div>
    <div class="${stat().root}">
      <div class="${stat().title}">p95 latency</div>
      <div class="${stat().value}">214 ms</div>
      <div class="${stat({ tone: "success" }).delta}">-18 ms</div>
      <div class="${stat().desc}">vs previous 7 days</div>
    </div>
  </div>
  <article class="${card({ width: "narrow" }).root}">
    <div class="${card().header}">
      <div>
        <h3 class="${card().title}">Release health</h3>
        <p class="${card().description}">Rolling 24 hours</p>
      </div>
      <div class="${card().action}"><badge class="${badge({ tone: "success" })}">Healthy</badge></div>
    </div>
    <div class="${card().content}">
      <div class="${stat().root}">
        <div class="${stat().title}">Error rate</div>
        <div class="${stat().value}">0.42%</div>
        <div class="${stat({ tone: "success" }).delta}">-0.11%</div>
        <div class="${stat().desc}">vs previous 24 hours</div>
      </div>
    </div>
  </article>
</section>`;

export const SUBJECT_HTML: Readonly<Record<Subject, string>> = {
  fieldset: FIELDSET,
  tokens: TOKENS,
  dialog: DIALOG,
  stats: STATS,
};
