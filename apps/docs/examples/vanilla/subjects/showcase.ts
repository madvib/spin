import { ui } from "@spinjs/runtime";
import { tokens } from "minimal-ui/tokens";
import { icon } from "minimal-ui/icons";
import {
  badge,
  button,
  card,
  checkbox,
  field,
  label,
  stat,
  table,
} from "minimal-ui/primitives";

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

function glyph(name: string, size: "sm" | "md"): HTMLElement {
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

  const settingsCard = el(
    "article",
    `${card({ width: "narrow" }).root} ${ui({
      flexGrow: 1,
      flexBasis: "20rem",
      minWidth: 0,
    })}`,
  );
  const settingsHeader = el("div", card().header);
  const settingsTitles = el("div");
  settingsTitles.append(
    el("h3", card().title, "Release settings"),
    el("p", card().description, "How new builds reach production"),
  );
  settingsHeader.append(settingsTitles);
  const settingsBody = el("div", card().content);
  const form = el(
    "div",
    ui({
      display: "flex",
      flexDirection: "column",
      gap: tokens.spacing[4],
    }),
  );
  const nameInput = el("input", field());
  nameInput.id = "ws-name";
  nameInput.type = "text";
  nameInput.value = "Acme";
  const regionSelect = el("select", field());
  regionSelect.id = "ws-region";
  for (const region of ["eu-west-1", "us-east-1", "ap-south-1"]) {
    regionSelect.append(el("option", undefined, region));
  }
  const autoDeploy = el("label", label({}));
  const autoCheckbox = el("input", checkbox({}));
  autoCheckbox.type = "checkbox";
  autoCheckbox.checked = true;
  autoDeploy.append(autoCheckbox, " Auto-deploy on green checks");
  const formActions = el(
    "div",
    ui({
      display: "flex",
      flexWrap: "wrap",
      gap: tokens.spacing[2],
    }),
  );
  const save = el("button", button({ tone: "primary" }), "Save changes");
  save.type = "button";
  const reset = el("button", button({ tone: "ghost" }), "Reset");
  reset.type = "button";
  formActions.append(save, reset);
  form.append(
    labeledField("ws-name", "Workspace name", nameInput),
    labeledField("ws-region", "Primary region", regionSelect),
    autoDeploy,
    formActions,
  );
  settingsBody.append(form);
  settingsCard.append(settingsHeader, settingsBody);

  content.append(deploymentsCard, settingsCard);
  root.append(content);
  return root;
}
