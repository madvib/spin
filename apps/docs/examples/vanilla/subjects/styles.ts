import { ui } from "@spinjs/spin";
import { progress } from "playground-ui/primitives";
import { tokens } from "playground-ui/tokens";

const ready = 34;
const total = 50;

export function showcaseSubject(): HTMLElement {
  const rollout = document.createElement("section");
  rollout.className = ui({
    display: "grid",
    gap: tokens.spacing[3],
    padding: tokens.spacing[5],
    borderRadius: tokens.radius.lg,
    backgroundColor: tokens.color.surface_raised,
    boxShadow: tokens.shadow.sm,
  });

  const environment = document.createElement("span");
  environment.className = ui({ textStyle: "overline", color: tokens.color.primary });
  environment.textContent = "Production";

  const title = document.createElement("h2");
  title.className = ui({ textStyle: "title", margin: 0 });
  title.textContent = "Checkout API · v2.4.0";

  const bar = document.createElement("progress");
  bar.className = progress();
  bar.setAttribute("aria-label", "Rollout progress");
  bar.value = ready;
  bar.max = total;

  const count = document.createElement("span");
  count.className = ui({ textStyle: "caption", color: tokens.color.text_muted });
  count.textContent = `${ready} of ${total} instances updated`;

  rollout.append(environment, title, bar, count);
  return rollout;
}
