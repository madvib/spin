// Primitives are typed calls generated from your brand's tokens; layout is ui() over token values.
// No CSS or CSS variables in authored code. Tokens are edited in Studio — tokens.json is that output.
import { ui } from "@spinjs/runtime";
import { tokens } from "minimal-ui/tokens";
import { alert, badge, button, checkbox, field, fieldset, label } from "minimal-ui/primitives";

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

export function fieldsetSubject(): HTMLElement {
  const root = el("fieldset", fieldset());
  root.append(el("legend", undefined, "Invite a teammate"));
  root.append(
    el(
      "p",
      ui({ color: tokens.color.text_muted }),
      "Workspace members can edit themes and deploy previews.",
    ),
  );
  const emailRow = el(
    "div",
    ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] }),
  );
  const emailLabel = el("label", undefined, "Work email");
  emailLabel.htmlFor = "guest";
  const email = el("input", field());
  email.id = "guest";
  email.type = "email";
  email.placeholder = "ada@acme.dev";
  emailRow.append(emailLabel, email);
  root.append(emailRow);

  const adminLabel = el("label", label({}));
  const admin = el("input", checkbox({}));
  admin.type = "checkbox";
  adminLabel.append(admin, " Grant admin access");
  root.append(adminLabel);

  const status = el("div", alert({ tone: "accent" }).root);
  status.setAttribute("role", "status");
  const statusBody = el("div", alert({}).body);
  statusBody.append(el("p", alert({}).description, "Invites expire after 7 days."));
  status.append(statusBody);
  root.append(status);

  const actions = el(
    "div",
    ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[2] }),
  );
  const send = el("button", button({ tone: "primary" }), "Send invite");
  send.type = "button";
  const copy = el("button", button({ tone: "secondary" }), "Copy link");
  copy.type = "button";
  actions.append(send, copy);
  root.append(actions);
  root.append(el("badge", badge({ tone: "primary" }), "Admin"));
  return root;
}
