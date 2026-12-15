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
    <article className={card({}).root}>
      <div className={card().header}>
        <h3 className={card().title}>Ship v2.4.0</h3>
        <span className={card().action}>
          <span className={badge({ tone: "success" })}>Staging</span>
        </span>
      </div>
      <div className={card().content}>
        <div
          className={ui({
            display: "flex",
            flexDirection: "column",
            gap: tokens.spacing[3],
          })}
        >
          <div
            className={ui({
              display: "flex",
              flexDirection: "column",
              gap: tokens.spacing[2],
            })}
          >
            <label htmlFor="release-version" className={label({})}>
              Version
            </label>
            <input id="release-version" className={field({})} defaultValue="2.4.0" />
          </div>
          <label
            className={ui({
              display: "flex",
              alignItems: "center",
              gap: tokens.spacing[2],
              textStyle: "body",
            })}
          >
            <input type="checkbox" role="switch" className={switchInput({})} defaultChecked />
            Auto-deploy on green CI
          </label>
          <details className={details().root}>
            <summary>What is in this release</summary>
            <div className={details().content}>
              <div className={details().inner}>
                Token-driven primitives, a regenerated token sheet, and dialog focus fixes.
              </div>
            </div>
          </details>
        </div>
      </div>
      <div className={card().footer}>
        <button type="button" className={button({ tone: "secondary" })}>
          Save draft
        </button>
        <button type="button" className={button({ tone: "primary" })}>
          Release
        </button>
      </div>
    </article>
  );
}
