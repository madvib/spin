import { ui } from "@spinjs/runtime";
import { tokens } from "playground-ui/tokens";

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
  const root = el(
    "section",
    ui({
      display: "flex",
      flexDirection: "column",
      gap: tokens.spacing[4],
      padding: tokens.spacing[6],
      backgroundColor: tokens.color.surface_raised,
      borderWidth: tokens.border.width,
      borderStyle: "solid",
      borderColor: tokens.color.border,
      borderRadius: tokens.radius.lg,
      boxShadow: tokens.shadow.sm,
    }),
  );
  root.append(
    el(
      "span",
      ui({ textStyle: "overline", color: tokens.color.text_muted }),
      "Machine-backed component",
    ),
    el("h2", ui({ textStyle: "heading", margin: 0 }), "The dialog is a .spin component"),
    el(
      "p",
      ui({ textStyle: "body", color: tokens.color.text_muted, margin: 0 }),
      "playground-ui vendors dialog.spin: a dialog machine with declared props, registered as the playground-dialog element. The host renders the element and sets props — focus trapping, Escape and scroll-locking live in the machine, not in vanilla JS.",
    ),
  );
  const dialog = document.createElement("playground-dialog");
  dialog.setAttribute("title", "Delete this workspace?");
  dialog.setAttribute("description", "Deployments and settings are removed permanently.");
  dialog.setAttribute("trigger", "Delete workspace");
  dialog.setAttribute("confirm", "Delete workspace");
  root.append(dialog);
  return root;
}
