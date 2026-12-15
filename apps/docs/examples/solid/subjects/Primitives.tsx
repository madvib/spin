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

export default function App() {
  return (
    <article class={card({}).root}>
      <div class={card().header}>
        <h3 class={card().title}>Ship v2.4.0</h3>
        <span class={card().action}>
          <span class={badge({ tone: "success" })}>Staging</span>
        </span>
      </div>
      <div class={card().content}>
        <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3] })}>
          <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
            <label for="release-version" class={label({})}>
              Version
            </label>
            <input id="release-version" class={field({})} value="2.4.0" />
          </div>
          <label
            class={ui({
              display: "flex",
              alignItems: "center",
              gap: tokens.spacing[2],
              textStyle: "body",
            })}
          >
            <input type="checkbox" role="switch" class={switchInput({})} checked />
            Auto-deploy on green CI
          </label>
          <details class={details().root}>
            <summary>What is in this release</summary>
            <div class={details().content}>
              <div class={details().inner}>
                Token-driven primitives, a regenerated token sheet, and dialog focus fixes.
              </div>
            </div>
          </details>
        </div>
      </div>
      <div class={card().footer}>
        <button type="button" class={button({ tone: "secondary" })}>
          Save draft
        </button>
        <button type="button" class={button({ tone: "primary" })}>
          Release
        </button>
      </div>
    </article>
  );
}
