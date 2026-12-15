import { ui } from "@spinjs/runtime";
import { tokens } from "playground-ui/tokens";
import {
  badge,
  button,
  card,
  details,
  field,
  label,
  switchInput,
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

export function showcaseSubject(): HTMLElement {
  const root = el("article", card({}).root);

  const header = el("div", card().header);
  const action = el("span", card().action);
  action.append(el("span", badge({ tone: "success" }), "Staging"));
  header.append(el("h3", card().title, "Ship v2.4.0"), action);
  root.append(header);

  const content = el("div", card().content);
  const stack = el(
    "div",
    ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3] }),
  );
  const fieldWrap = el(
    "div",
    ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] }),
  );
  const versionLabel = el("label", label({}), "Version");
  versionLabel.htmlFor = "release-version";
  const versionInput = el("input", field({}));
  versionInput.id = "release-version";
  versionInput.value = "2.4.0";
  fieldWrap.append(versionLabel, versionInput);
  stack.append(fieldWrap);

  const switchRow = el(
    "label",
    ui({
      display: "flex",
      alignItems: "center",
      gap: tokens.spacing[2],
      textStyle: "body",
    }),
  );
  const switchEl = el("input", switchInput({}));
  switchEl.type = "checkbox";
  switchEl.setAttribute("role", "switch");
  switchEl.checked = true;
  switchRow.append(switchEl, document.createTextNode("Auto-deploy on green CI"));
  stack.append(switchRow);

  const disclosure = el("details", details().root);
  const disclosureContent = el("div", details().content);
  disclosureContent.append(
    el(
      "div",
      details().inner,
      "Token-driven primitives, a regenerated token sheet, and dialog focus fixes.",
    ),
  );
  disclosure.append(el("summary", undefined, "What is in this release"), disclosureContent);
  stack.append(disclosure);

  content.append(stack);
  root.append(content);

  const footer = el("div", card().footer);
  const save = el("button", button({ tone: "secondary" }), "Save draft");
  save.type = "button";
  const release = el("button", button({ tone: "primary" }), "Release");
  release.type = "button";
  footer.append(save, release);
  root.append(footer);

  return root;
}
