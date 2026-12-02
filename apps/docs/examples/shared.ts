/**
 * The subjects every framework renders.
 *
 * One markup string per subject, not per framework: the point of the matrix is
 * that the same Spin vocabulary works under vanilla DOM, Solid, React, Vue,
 * and Svelte. Framework entries differ only in how they put this string on the
 * page.
 *
 * Primitives only. A machine tag would need the component compiler in every
 * framework build; machines are the docs page's subject, mounted there by the
 * gallery.
 */
export type Subject = "fieldset" | "tokens" | "dialog";

export const SUBJECTS: readonly Subject[] = ["fieldset", "tokens", "dialog"];

const FIELDSET = `
<fieldset>
  <legend>Invite a teammate</legend>
  <p class="text-muted">Workspace members can edit themes and deploy previews.</p>
  <div class="flex flex-col gap-1">
    <label for="guest">Work email</label>
    <input id="guest" type="email" placeholder="ada@acme.dev" />
  </div>
  <div class="flex flex-wrap gap-2">
    <button class="primary" type="button">Send invite</button>
    <button class="ghost" type="button">Copy link</button>
  </div>
  <badge class="badge-primary">Admin</badge>
</fieldset>`;

const TOKENS = `
<table class="striped">
  <thead>
    <tr><th>Token</th><th>Sample</th></tr>
  </thead>
  <tbody>
    <tr><td>primary</td><td class="bg-primary text-on-primary">primary</td></tr>
    <tr><td>surface</td><td class="bg-surface">surface</td></tr>
    <tr><td>success</td><td class="bg-semantic-success text-on-semantic-success">success</td></tr>
    <tr><td>warning</td><td class="bg-semantic-warning text-on-semantic-warning">warning</td></tr>
    <tr><td>error</td><td class="bg-semantic-error text-on-semantic-error">error</td></tr>
    <tr><td>accent</td><td class="bg-accent text-on-accent">accent</td></tr>
  </tbody>
</table>`;

const DIALOG = `
<fieldset>
  <legend>Release to production</legend>
  <p class="text-muted">Native dialog styled by Spin tokens; Escape or Cancel closes it.</p>
  <button
    class="primary"
    type="button"
    onclick="this.closest('fieldset').querySelector('dialog').showModal()"
  >
    Open dialog
  </button>
  <dialog>
    <form method="dialog" class="flex flex-col gap-4">
      <header>
        <h2>Confirm deployment</h2>
      </header>
      <p class="text-muted">Promote build 2.4.0 to all production regions?</p>
      <footer>
        <button value="cancel">Cancel</button>
        <button class="primary" value="confirm">Deploy now</button>
      </footer>
    </form>
  </dialog>
</fieldset>`;

export const SUBJECT_HTML: Readonly<Record<Subject, string>> = {
  fieldset: FIELDSET,
  tokens: TOKENS,
  dialog: DIALOG,
};
