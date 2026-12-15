import { ui } from "@spinjs/runtime";
import { tokens } from "minimal-ui/tokens";
import { alert, badge, button, card, checkbox, dialog, field, fieldset, label, stat, table } from "minimal-ui/primitives";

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

export function dialogSubject(): HTMLElement {
  const root = el("fieldset", fieldset());
  root.append(el("legend", undefined, "Release to production"));
  root.append(
    el(
      "p",
      ui({ color: tokens.color.text_muted }),
      "Native dialog styled by Spin tokens; Escape or Cancel closes it.",
    ),
  );
  const dialogEl = el("dialog", dialog({}).root);
  const open = el("button", button({ tone: "primary" }), "Open dialog");
  open.type = "button";
  open.addEventListener("click", () => dialogEl.showModal());
  root.append(open);

  const header = el("header");
  header.append(el("h2", undefined, "Confirm deployment"));
  const footer = el("footer");
  const cancel = el("button", button({ tone: "ghost" }), "Cancel");
  cancel.type = "button";
  cancel.addEventListener("click", () => dialogEl.close());
  const deploy = el("button", button({ tone: "primary" }), "Deploy now");
  deploy.type = "button";
  deploy.addEventListener("click", () => dialogEl.close());
  footer.append(cancel, deploy);
  dialogEl.append(
    header,
    el("p", dialog().description, "Promote build 2.4.0 to all production regions?"),
    footer,
  );
  root.append(dialogEl);
  return root;
}

function statBlock(title: string, value: string, delta: string, desc: string): HTMLElement {
  const root = el("div", stat().root);
  root.append(
    el("div", stat().title, title),
    el("div", stat().value, value),
    el("div", stat({ tone: "success" }).delta, delta),
    el("div", stat().desc, desc),
  );
  return root;
}

export function statsSubject(): HTMLElement {
  const root = el(
    "section",
    ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[6] }),
  );
  const row = el(
    "div",
    ui({ display: "flex", flexWrap: "wrap", alignItems: "start", gap: tokens.spacing[6] }),
  );
  row.append(
    statBlock("Active users", "12,480", "+8.2%", "vs last week"),
    statBlock("p95 latency", "214 ms", "-18 ms", "vs previous 7 days"),
  );
  root.append(row);

  const article = el("article", card({ width: "narrow" }).root);
  const header = el("div", card().header);
  const titles = el("div");
  titles.append(
    el("h3", card().title, "Release health"),
    el("p", card().description, "Rolling 24 hours"),
  );
  const action = el("div", card().action);
  action.append(el("badge", badge({ tone: "success" }), "Healthy"));
  header.append(titles, action);
  const content = el("div", card().content);
  content.append(statBlock("Error rate", "0.42%", "-0.11%", "vs previous 24 hours"));
  article.append(header, content);
  root.append(article);
  return root;
}
