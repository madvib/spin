// Primitives are typed calls generated from your brand's tokens; layout is ui() over token values.
// No CSS or CSS variables in authored code. Tokens are edited in Studio — tokens.json is that output.
import { ui } from "@spinjs/runtime";
import { tokens } from "minimal-ui/tokens";
import { alert, badge, button, checkbox, field, fieldset, label } from "minimal-ui/primitives";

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
