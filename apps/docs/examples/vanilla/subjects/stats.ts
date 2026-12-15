// Layout and type are ui() objects over spacing/type tokens; stat and card are generated primitives.
// The same markup restyles with every design language, palette, and mode.
import { ui } from "@spinjs/runtime";
import { tokens } from "minimal-ui/tokens";
import { badge, card, stat } from "minimal-ui/primitives";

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
