import { For } from "solid-js";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { alert, badge, button, card, checkbox, label, stat, table } from "minimal-ui/primitives";

export function FieldsetSubject() {
  return (
    <fieldset>
      <legend>Invite a teammate</legend>
      <p class={ui({ color: tokens.color.text_muted })}>
        Workspace members can edit themes and deploy previews.
      </p>
      <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
        <label for="guest">Work email</label>
        <input id="guest" type="email" placeholder="ada@acme.dev" />
      </div>
      <label class={label({})}>
        <input type="checkbox" class={checkbox({})} /> Grant admin access
      </label>
      <div role="status" class={alert({ tone: "accent" }).root}>
        <div class={alert({}).body}>
          <p class={alert({}).description}>Invites expire after 7 days.</p>
        </div>
      </div>
      <div class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[2] })}>
        <button class={button({ tone: "primary" })} type="button">
          Send invite
        </button>
        <button class={button({ tone: "secondary" })} type="button">
          Copy link
        </button>
      </div>
      <badge class={badge({ tone: "primary" })}>Admin</badge>
    </fieldset>
  );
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

export function DialogSubject() {
  let dialog: HTMLDialogElement | undefined;
  return (
    <fieldset>
      <legend>Release to production</legend>
      <p class={ui({ color: tokens.color.text_muted })}>
        Native dialog styled by Spin tokens; Escape or Cancel closes it.
      </p>
      <button
        class={button({ tone: "primary" })}
        type="button"
        onClick={() => dialog?.showModal()}
      >
        Open dialog
      </button>
      <dialog ref={(el) => (dialog = el)}>
        <form
          method="dialog"
          class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[4] })}
        >
          <header>
            <h2>Confirm deployment</h2>
          </header>
          <p class={ui({ color: tokens.color.text_muted })}>
            Promote build 2.4.0 to all production regions?
          </p>
          <footer>
            <button value="cancel">Cancel</button>
            <button class={button({ tone: "primary" })} value="confirm">
              Deploy now
            </button>
          </footer>
        </form>
      </dialog>
    </fieldset>
  );
}

export function StatsSubject() {
  return (
    <section class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[6] })}>
      <div
        class={ui({
          display: "flex",
          flexWrap: "wrap",
          alignItems: "start",
          gap: tokens.spacing[6],
        })}
      >
        <div class={stat().root}>
          <div class={stat().title}>Active users</div>
          <div class={stat().value}>12,480</div>
          <div class={stat({ tone: "success" }).delta}>+8.2%</div>
          <div class={stat().desc}>vs last week</div>
        </div>
        <div class={stat().root}>
          <div class={stat().title}>p95 latency</div>
          <div class={stat().value}>214 ms</div>
          <div class={stat({ tone: "success" }).delta}>-18 ms</div>
          <div class={stat().desc}>vs previous 7 days</div>
        </div>
      </div>
      <article class={card({ width: "narrow" }).root}>
        <div class={card().header}>
          <div>
            <h3 class={card().title}>Release health</h3>
            <p class={card().description}>Rolling 24 hours</p>
          </div>
          <div class={card().action}>
            <badge class={badge({ tone: "success" })}>Healthy</badge>
          </div>
        </div>
        <div class={card().content}>
          <div class={stat().root}>
            <div class={stat().title}>Error rate</div>
            <div class={stat().value}>0.42%</div>
            <div class={stat({ tone: "success" }).delta}>-0.11%</div>
            <div class={stat().desc}>vs previous 24 hours</div>
          </div>
        </div>
      </article>
    </section>
  );
}
