// A native dialog element skinned by generated primitives over brand tokens.
// Open/close is the platform; the styling and colors come from Spin.
import { ui } from "@spinjs/runtime";
import { tokens } from "minimal-ui/tokens";
import { button, dialog, fieldset } from "minimal-ui/primitives";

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
