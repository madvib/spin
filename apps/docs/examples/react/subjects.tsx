import { useRef } from "react";
import { ui } from "@spinjs/runtime";
import { tokens } from "minimal-ui/tokens";
import { alert, badge, button, card, checkbox, dialog, field, fieldset, label, stat, table } from "minimal-ui/primitives";

export function FieldsetSubject() {
  return (
    <fieldset className={fieldset()}>
      <legend>Invite a teammate</legend>
      <p className={ui({ color: tokens.color.text_muted })}>
        Workspace members can edit themes and deploy previews.
      </p>
      <div className={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
        <label htmlFor="guest">Work email</label>
        <input id="guest" type="email" className={field()} placeholder="ada@acme.dev" />
      </div>
      <label className={label({})}>
        <input type="checkbox" className={checkbox({})} /> Grant admin access
      </label>
      <div role="status" className={alert({ tone: "accent" }).root}>
        <div className={alert({}).body}>
          <p className={alert({}).description}>Invites expire after 7 days.</p>
        </div>
      </div>
      <div className={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[2] })}>
        <button className={button({ tone: "primary" })} type="button">
          Send invite
        </button>
        <button className={button({ tone: "secondary" })} type="button">
          Copy link
        </button>
      </div>
      <badge className={badge({ tone: "primary" })}>Admin</badge>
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
    <table className={table({ wrap: "true" })}>
      <thead>
        <tr>
          <th>Token</th>
          <th>Sample</th>
        </tr>
      </thead>
      <tbody>
        {TOKEN_ROWS.map(([name, cls]) => (
          <tr key={name}>
            <td>{name}</td>
            <td className={cls}>{name}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function DialogSubject() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  return (
    <fieldset className={fieldset()}>
      <legend>Release to production</legend>
      <p className={ui({ color: tokens.color.text_muted })}>
        Native dialog styled by Spin tokens; Escape or Cancel closes it.
      </p>
      <button
        className={button({ tone: "primary" })}
        type="button"
        onClick={() => dialogRef.current?.showModal()}
      >
        Open dialog
      </button>
      <dialog className={dialog({}).root} ref={dialogRef}>
        <header>
          <h2>Confirm deployment</h2>
        </header>
        <p className={dialog().description}>Promote build 2.4.0 to all production regions?</p>
        <footer>
          <button className={button({ tone: "ghost" })} onClick={() => dialogRef.current?.close()}>
            Cancel
          </button>
          <button className={button({ tone: "primary" })} onClick={() => dialogRef.current?.close()}>
            Deploy now
          </button>
        </footer>
      </dialog>
    </fieldset>
  );
}

export function StatsSubject() {
  return (
    <section className={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[6] })}>
      <div
        className={ui({
          display: "flex",
          flexWrap: "wrap",
          alignItems: "start",
          gap: tokens.spacing[6],
        })}
      >
        <div className={stat().root}>
          <div className={stat().title}>Active users</div>
          <div className={stat().value}>12,480</div>
          <div className={stat({ tone: "success" }).delta}>+8.2%</div>
          <div className={stat().desc}>vs last week</div>
        </div>
        <div className={stat().root}>
          <div className={stat().title}>p95 latency</div>
          <div className={stat().value}>214 ms</div>
          <div className={stat({ tone: "success" }).delta}>-18 ms</div>
          <div className={stat().desc}>vs previous 7 days</div>
        </div>
      </div>
      <article className={card({ width: "narrow" }).root}>
        <div className={card().header}>
          <div>
            <h3 className={card().title}>Release health</h3>
            <p className={card().description}>Rolling 24 hours</p>
          </div>
          <div className={card().action}>
            <badge className={badge({ tone: "success" })}>Healthy</badge>
          </div>
        </div>
        <div className={card().content}>
          <div className={stat().root}>
            <div className={stat().title}>Error rate</div>
            <div className={stat().value}>0.42%</div>
            <div className={stat({ tone: "success" }).delta}>-0.11%</div>
            <div className={stat().desc}>vs previous 24 hours</div>
          </div>
        </div>
      </article>
    </section>
  );
}
