import { bindSpread, ui } from "@spinjs/runtime";
import { tabs } from "@spinjs/runtime/tabs";
import { tokens } from "minimal-ui/tokens";
import { icon } from "minimal-ui/icons";
import {
  alert,
  badge,
  button,
  card,
  checkbox,
  details,
  dialog,
  field,
  label,
  radio,
  stat,
  switchInput,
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

const TAB_ITEMS = [
  { value: "overview", label: "Overview", content: "Deployments and release notes." },
  { value: "capacity", label: "Capacity", content: "Quota usage per region." },
  { value: "settings", label: "Settings", content: "Release behavior." },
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

  const tabsRoot = el("div");
  const { api: page } = tabs.createBridge(
    () => ({ items: TAB_ITEMS, defaultValue: "overview" }),
    () => tabsRoot,
    "workspace-tabs",
  );
  bindSpread(tabsRoot, () => page.Root());

  const list = el("div");
  bindSpread(list, () =>
    page.List({
      base: ui({
        display: "flex",
        flexWrap: "wrap",
        gap: tokens.spacing[1],
        borderRadius: tokens.radius.lg,
        backgroundColor: tokens.color.surface_raised,
        padding: tokens.spacing[1],
      }),
    }),
  );
  for (const row of TAB_ITEMS) {
    const trigger = el("button", undefined, row.label);
    trigger.type = "button";
    bindSpread(trigger, () =>
      page.Trigger(row, {
        base: ui({
          display: "flex",
          alignItems: "center",
          gap: tokens.spacing[2],
          borderRadius: tokens.radius.md,
          paddingInline: tokens.spacing[4],
          paddingBlock: tokens.spacing[2],
          textStyle: "body-emphasized",
          transitionProperty: "colors",
        }),
        selected: ui({
          backgroundColor: tokens.color.surface,
          boxShadow: tokens.shadow.sm,
        }),
        notSelected: ui({ color: tokens.color.text_muted }),
      }),
    );
    list.append(trigger);
  }
  tabsRoot.append(list);

  const overview = el("div");
  bindSpread(overview, () =>
    page.Content(TAB_ITEMS[0]!, {
      base: ui({
        display: "flex",
        flexWrap: "wrap",
        alignItems: "start",
        gap: tokens.spacing[6],
        marginTop: tokens.spacing[4],
      }),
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
  sideColumn.append(status, notes);
  overview.append(deploymentsCard, sideColumn);
  tabsRoot.append(overview);

  const capacityPanel = el("div");
  bindSpread(capacityPanel, () =>
    page.Content(TAB_ITEMS[1]!, {
      base: ui({
        display: "flex",
        flexDirection: "column",
        gap: tokens.spacing[4],
        marginTop: tokens.spacing[4],
      }),
    }),
  );
  for (const [region, usage, tone] of REGIONS) {
    const meterEl = document.createElement("spin-capacity-meter");
    meterEl.setAttribute("label", region);
    meterEl.setAttribute("value", String(usage));
    meterEl.setAttribute("tone", tone);
    capacityPanel.append(meterEl);
  }
  tabsRoot.append(capacityPanel);

  const settingsPanel = el("div");
  bindSpread(settingsPanel, () =>
    page.Content(TAB_ITEMS[2]!, {
      base: ui({
        display: "flex",
        flexDirection: "column",
        gap: tokens.spacing[6],
        marginTop: tokens.spacing[4],
      }),
    }),
  );

  const settingsCard = el(
    "article",
    card({ width: "narrow" }).root,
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

  const dialogEl = el("dialog", dialog({}).root);
  const deleteButton = el("button", button({ tone: "ghost" }), "Delete workspace");
  deleteButton.type = "button";
  deleteButton.addEventListener("click", () => dialogEl.showModal());
  const save = el("button", button({ tone: "primary" }), "Save changes");
  save.type = "button";
  const reset = el("button", button({ tone: "ghost" }), "Reset");
  reset.type = "button";
  const formActions = el(
    "div",
    ui({
      display: "flex",
      flexWrap: "wrap",
      gap: tokens.spacing[2],
    }),
  );
  formActions.append(save, reset, deleteButton);

  const regionSelect = el("select", field());
  regionSelect.id = "ws-region";
  for (const region of ["eu-west-1", "us-east-1", "ap-south-1"]) {
    regionSelect.append(el("option", undefined, region));
  }

  form.append(
    labeledField("ws-name", "Workspace name", textInput("ws-name", "Acme")),
    labeledField("ws-region", "Primary region", regionSelect),
    autoDeploy,
    strategy,
    notify,
    descWrap,
    formActions,
  );
  settingsBody.append(form);
  settingsCard.append(settingsHeader, settingsBody);

  const dialogHeader = el("header");
  dialogHeader.append(el("h2", undefined, "Delete this workspace?"));
  const dialogFooter = el("footer");
  const cancel = el("button", button({ tone: "ghost" }), "Cancel");
  cancel.type = "button";
  cancel.addEventListener("click", () => dialogEl.close());
  const confirm = el("button", button({ tone: "danger" }), "Delete workspace");
  confirm.type = "button";
  confirm.addEventListener("click", () => dialogEl.close());
  dialogFooter.append(cancel, confirm);
  dialogEl.append(
    dialogHeader,
    el("p", dialog().description, "Deployments and settings are removed permanently."),
    dialogFooter,
  );

  settingsPanel.append(settingsCard, dialogEl);
  tabsRoot.append(settingsPanel);
  root.append(tabsRoot);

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
