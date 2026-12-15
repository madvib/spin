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

const METRICS: readonly (readonly [string, string])[] = [
  ["Deploys this week", "18"],
  ["Median roll-out", "4m 12s"],
  ["Failed releases", "0"],
];

const SWATCHES = [
  ["primary", tokens.color.primary],
  ["accent", tokens.color.accent],
  ["success", tokens.color.success],
  ["warning", tokens.color.warning],
  ["danger", tokens.color.danger],
] as const;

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
      states: { hover: { borderColor: tokens.color.border_strong } },
    }),
  );
  root.append(
    el(
      "span",
      ui({ textStyle: "overline", color: tokens.color.text_muted }),
      "Tokens, not classes",
    ),
    el(
      "h2",
      ui({ textStyle: "heading", margin: 0 }),
      "One card, styled entirely from the theme",
    ),
    el(
      "p",
      ui({ textStyle: "body", color: tokens.color.text_muted, margin: 0 }),
      "Everything below — type ramp, spacing scale, radii, shadows, ink — is spent from tokens through ui(). Switch the theme above and the same code re-skins.",
    ),
  );

  const metrics = el("div", ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[8] }));
  for (const [label, value] of METRICS) {
    const block = el(
      "div",
      ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] }),
    );
    block.append(
      el("span", ui({ textStyle: "display" }), value),
      el("span", ui({ textStyle: "caption", color: tokens.color.text_muted }), label),
    );
    metrics.append(block);
  }
  root.append(metrics);

  const progressWrap = el(
    "div",
    ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] }),
  );
  const track = el(
    "div",
    ui({
      height: tokens.spacing[2],
      backgroundColor: tokens.color.surface,
      borderRadius: tokens.radius.full,
      overflow: "hidden",
    }),
  );
  track.append(
    el(
      "div",
      ui({
        height: "100%",
        width: "68%",
        backgroundColor: tokens.color.primary,
        borderRadius: tokens.radius.full,
      }),
    ),
  );
  progressWrap.append(
    track,
    el(
      "span",
      ui({ textStyle: "caption", color: tokens.color.text_muted }),
      "Roll-out progress",
    ),
  );
  root.append(progressWrap);

  const swatches = el("div", ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[4] }));
  for (const [name, token] of SWATCHES) {
    const cell = el(
      "div",
      ui({
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: tokens.spacing[1],
      }),
    );
    cell.append(
      el(
        "span",
        ui({
          width: tokens.spacing[8],
          height: tokens.spacing[8],
          borderRadius: tokens.radius.md,
          backgroundColor: token,
        }),
      ),
      el("span", ui({ textStyle: "caption", color: tokens.color.text_muted }), name),
    );
    swatches.append(cell);
  }
  root.append(swatches);

  return root;
}
