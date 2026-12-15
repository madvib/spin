import { ui } from "@spinjs/runtime";
import { tokens } from "playground-ui/tokens";
import { icon } from "playground-ui/icons";
import {
  alert,
  badge,
  button,
  card,
  checkbox,
  details,
  field,
  label,
  radio,
  stat,
  switchInput,
  table,
} from "playground-ui/primitives";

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

function glyph(name: string, size: "sm" | "md" | "lg"): HTMLElement {
  return el("i", icon(name, { size }));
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

const DEPLOYMENTS: readonly (readonly [string, string, string, string])[] = [
  ["v2.4.0", "eu-west-1", "Healthy", "12m ago"],
  ["v2.3.9", "us-east-1", "Healthy", "2h ago"],
  ["v2.3.8", "ap-south-1", "Paused", "1d ago"],
  ["v2.3.7", "eu-west-1", "Healthy", "2d ago"],
];

const REGIONS: readonly (readonly [string, number, string])[] = [
  ["eu-west-1", 82, "ok"],
  ["us-east-1", 91, "warn"],
  ["ap-south-1", 97, "bad"],
];

function deploymentRow([version, region, status, age]: readonly [string, string, string, string]): HTMLElement {
  const row = el("tr");
  const statusCell = el("td");
  statusCell.append(
    el("badge", badge({ tone: status === "Healthy" ? "success" : "warning" }), status),
  );
  row.append(
    el("td", undefined, version),
    el("td", undefined, region),
    statusCell,
    el("td", undefined, age),
  );
  return row;
}

function labeledField(id: string, caption: string, control: HTMLElement): HTMLElement {
  const wrap = el(
    "div",
    ui({
      display: "flex",
      flexDirection: "column",
      gap: tokens.spacing[1],
    }),
  );
  const captionEl = el("label", undefined, caption);
  captionEl.htmlFor = id;
  wrap.append(captionEl, control);
  return wrap;
}

function textInput(id: string, value: string): HTMLInputElement {
  const input = el("input", field());
  input.id = id;
  input.type = "text";
  input.value = value;
  return input;
}

function cardShell(title: string, description: string, body: HTMLElement): HTMLElement {
  const cardEl = el("article", card().root);
  const header = el("div", card().header);
  const titles = el("div");
  titles.append(el("h3", card().title, title), el("p", card().description, description));
  header.append(titles);
  const content = el("div", card().content);
  content.append(body);
  cardEl.append(header, content);
  return cardEl;
}

export function showcaseSubject(): HTMLElement {
  const root = el(
    "main",
    ui({
      display: "flex",
      flexDirection: "column",
      gap: tokens.spacing[6],
      padding: tokens.spacing[6],
      backgroundColor: tokens.color.surface,
      color: tokens.color.text,
      minWidth: 0,
    }),
  );

  const header = el(
    "header",
    ui({
      display: "flex",
      flexWrap: "wrap",
      alignItems: "center",
      justifyContent: "between",
      gap: tokens.spacing[3],
    }),
  );
  const brand = el(
    "div",
    ui({
      display: "flex",
      alignItems: "center",
      gap: tokens.spacing[3],
      minWidth: 0,
    }),
  );
  const mark = el(
    "span",
    ui({
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: tokens.color.primary,
      color: tokens.color.on_primary,
      borderRadius: tokens.radius.md,
      padding: tokens.spacing[2],
    }),
  );
  mark.append(glyph("settings", "sm"));
  const wordmark = el("div");
  wordmark.append(
    el("div", ui({ textStyle: "title" }), "Acme Workspace"),
    el(
      "div",
      ui({ color: tokens.color.text_muted, textStyle: "caption" }),
      "Production · all regions healthy",
    ),
  );
  brand.append(mark, wordmark);

  const actions = el(
    "div",
    ui({
      display: "flex",
      alignItems: "center",
      gap: tokens.spacing[2],
    }),
  );
  const search = el("button", button({ tone: "ghost" }));
  search.type = "button";
  search.setAttribute("aria-label", "Search");
  search.append(glyph("search", "sm"));
  const alerts = el("button", button({ tone: "ghost" }));
  alerts.type = "button";
  alerts.setAttribute("aria-label", "Alerts");
  alerts.append(glyph("check", "sm"));
  const create = el("button", button({ tone: "primary" }), "New deployment");
  create.type = "button";
  create.prepend(glyph("plus", "sm"));
  actions.append(search, alerts, create);
  header.append(brand, actions);
  root.append(header);

  const statsRow = el(
    "section",
    ui({
      display: "flex",
      flexWrap: "wrap",
      gap: tokens.spacing[6],
    }),
  );
  statsRow.append(
    statBlock("Active users", "12,480", "+8.2%", "vs last week"),
    statBlock("p95 latency", "214 ms", "-18 ms", "vs previous 7 days"),
    statBlock("Error rate", "0.42%", "-0.11%", "vs previous 24 hours"),
  );
  root.append(statsRow);

  const content = el(
    "section",
    ui({
      display: "flex",
      flexWrap: "wrap",
      alignItems: "start",
      gap: tokens.spacing[6],
    }),
  );

  const deploymentsCard = el(
    "article",
    `${card().root} ${ui({
      flexGrow: 1,
      flexBasis: "30rem",
      minWidth: 0,
    })}`,
  );
  const depHeader = el("div", card().header);
  const depTitles = el("div");
  depTitles.append(
    el("h3", card().title, "Recent deployments"),
    el("p", card().description, "Latest releases across regions"),
  );
  const depAction = el("div", card().action);
  depAction.append(el("badge", badge({ tone: "success" }), "Live"));
  depHeader.append(depTitles, depAction);
  const depBody = el("div", card().content);
  const depTable = el("table", table({ wrap: "true" }));
  const headRow = el("tr");
  for (const caption of ["Version", "Region", "Status", "Age"]) {
    headRow.append(el("th", undefined, caption));
  }
  const head = el("thead");
  head.append(headRow);
  const body = el("tbody");
  for (const row of DEPLOYMENTS) body.append(deploymentRow(row));
  depTable.append(head, body);
  depBody.append(depTable);
  deploymentsCard.append(depHeader, depBody);

  const sideColumn = el(
    "div",
    ui({
      display: "flex",
      flexDirection: "column",
      gap: tokens.spacing[4],
      flexGrow: 1,
      flexBasis: "20rem",
      minWidth: 0,
    }),
  );
  const status = el("div", alert({ tone: "accent" }).root);
  status.setAttribute("role", "status");
  const statusBody = el("div", alert({}).body);
  statusBody.append(
    el("p", alert({}).description, "Canary analysis passes. Promote when ready."),
  );
  status.append(statusBody);
  const notes = el("details", details().root);
  notes.append(el("summary", undefined, "Release notes"));
  const notesContent = el("div", details().content);
  const notesInner = el("div", details().inner);
  notesInner.append(
    el(
      "p",
      ui({ textStyle: "body" }),
      "Rolled out at 09:14 UTC. 12 of 12 health checks passed in 48 seconds.",
    ),
  );
  notesContent.append(notesInner);
  notes.append(notesContent);

  const capacityBody = el(
    "div",
    ui({
      display: "flex",
      flexDirection: "column",
      gap: tokens.spacing[4],
    }),
  );
  for (const [region, usage, tone] of REGIONS) {
    const meterEl = document.createElement("playground-capacity-meter");
    meterEl.setAttribute("label", region);
    meterEl.setAttribute("value", String(usage));
    meterEl.setAttribute("tone", tone);
    capacityBody.append(meterEl);
  }
  const capacityCard = cardShell("Capacity", "Quota usage per region", capacityBody);
  sideColumn.append(status, notes, capacityCard);
  content.append(deploymentsCard, sideColumn);
  root.append(content);

  const settingsBody = el(
    "div",
    ui({
      display: "flex",
      flexDirection: "column",
      gap: tokens.spacing[4],
    }),
  );
  const regionSelect = document.createElement("playground-select");
  regionSelect.setAttribute("label", "Primary region");

  const autoDeploy = el("label", label({}));
  const autoCheckbox = el("input", switchInput({}));
  autoCheckbox.type = "checkbox";
  autoCheckbox.setAttribute("role", "switch");
  autoCheckbox.checked = true;
  autoDeploy.append(autoCheckbox, " Auto-deploy on green checks");

  const strategy = el(
    "div",
    ui({
      display: "flex",
      flexDirection: "column",
      gap: tokens.spacing[1],
    }),
  );
  strategy.append(el("span", undefined, "Rollout strategy"));
  for (const [caption, checked] of [
    ["Canary first", true],
    ["All regions at once", false],
  ] as const) {
    const option = el("label", label({}));
    const radioInput = el("input", radio({}));
    radioInput.type = "radio";
    radioInput.name = "rollout";
    radioInput.checked = checked;
    option.append(radioInput, ` ${caption}`);
    strategy.append(option);
  }

  const notify = el("label", label({}));
  const notifyCheckbox = el("input", checkbox({}));
  notifyCheckbox.type = "checkbox";
  notifyCheckbox.checked = true;
  notify.append(notifyCheckbox, " Notify #releases on promotion");

  const descWrap = el(
    "div",
    ui({
      display: "flex",
      flexDirection: "column",
      gap: tokens.spacing[1],
    }),
  );
  const descLabel = el("label", undefined, "Description");
  descLabel.htmlFor = "ws-desc";
  const descInput = el(
    "input",
    `${field()} ${ui({ borderColor: tokens.color.semantic.error })}`,
  );
  descInput.id = "ws-desc";
  descInput.type = "text";
  descInput.value = "Acme Inc (duplicate)";
  descInput.setAttribute("aria-invalid", "true");
  descWrap.append(
    descLabel,
    descInput,
    el(
      "span",
      ui({ color: tokens.color.semantic.error, textStyle: "caption" }),
      "That name is taken.",
    ),
  );

  const save = el("button", button({ tone: "primary" }), "Save changes");
  save.type = "button";
  const reset = el("button", button({ tone: "ghost" }), "Reset");
  reset.type = "button";
  const dialogEl = document.createElement("playground-dialog");
  const formActions = el(
    "div",
    ui({
      display: "flex",
      flexWrap: "wrap",
      alignItems: "center",
      gap: tokens.spacing[2],
    }),
  );
  formActions.append(save, reset, dialogEl);

  settingsBody.append(
    labeledField("ws-name", "Workspace name", textInput("ws-name", "Acme")),
    regionSelect,
    autoDeploy,
    strategy,
    notify,
    descWrap,
    formActions,
  );
  const settingsCard = cardShell("Release settings", "How new builds reach production", settingsBody);
  settingsCard.className = card({ width: "narrow" }).root;
  root.append(settingsCard);

  const footer = el(
    "footer",
    ui({
      display: "flex",
      flexWrap: "wrap",
      alignItems: "center",
      gap: tokens.spacing[2],
    }),
  );
  footer.append(
    el(
      "span",
      ui({ color: tokens.color.text_muted, textStyle: "caption" }),
      "Badge tones",
    ),
  );
  for (const [tone, caption] of [
    ["primary", "Primary"],
    ["secondary", "Secondary"],
    ["neutral", "Neutral"],
    ["accent", "Accent"],
    ["success", "Success"],
    ["warning", "Warning"],
    ["danger", "Danger"],
  ] as const) {
    footer.append(el("badge", badge({ tone }), caption));
  }
  const iconRow = el(
    "span",
    ui({
      display: "flex",
      alignItems: "center",
      gap: tokens.spacing[3],
      marginInlineStart: tokens.spacing[4],
      color: tokens.color.text_muted,
    }),
  );
  iconRow.append(glyph("search", "sm"), glyph("search", "md"), glyph("search", "lg"));
  footer.append(iconRow);
  root.append(footer);

  return root;
}
