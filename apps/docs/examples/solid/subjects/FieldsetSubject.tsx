// Primitives are typed calls generated from your brand's tokens; layout is ui() over token values.
// No CSS or CSS variables in authored code. Tokens are edited in Studio — tokens.json is that output.
import { ui } from "@spinjs/runtime";
import { tokens } from "minimal-ui/tokens";
import { alert, badge, button, checkbox, field, fieldset, label } from "minimal-ui/primitives";

export function FieldsetSubject() {
  return (
    <fieldset class={fieldset()}>
      <legend>Invite a teammate</legend>
      <p class={ui({ color: tokens.color.text_muted })}>
        Workspace members can edit themes and deploy previews.
      </p>
      <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
        <label for="guest">Work email</label>
        <input id="guest" type="email" class={field()} placeholder="ada@acme.dev" />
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
