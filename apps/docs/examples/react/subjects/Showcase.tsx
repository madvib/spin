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

const DEPLOYMENTS: readonly (readonly [string, string, string, string])[] = [
  ["v2.4.0", "eu-west-1", "Healthy", "12m ago"],
  ["v2.3.9", "us-east-1", "Healthy", "2h ago"],
  ["v2.3.8", "ap-south-1", "Paused", "1d ago"],
  ["v2.3.7", "eu-west-1", "Healthy", "2d ago"],
];

export default function App() {
  return (
    <main
      className={ui({
        display: "flex",
        flexDirection: "column",
        gap: tokens.spacing[6],
        padding: tokens.spacing[6],
        backgroundColor: tokens.color.surface,
        color: tokens.color.text,
        minWidth: 0,
      })}
    >
      <header
        className={ui({
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "between",
          gap: tokens.spacing[3],
        })}
      >
        <div
          className={ui({
            display: "flex",
            alignItems: "center",
            gap: tokens.spacing[3],
            minWidth: 0,
          })}
        >
          <span
            className={ui({
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: tokens.color.primary,
              color: tokens.color.on_primary,
              borderRadius: tokens.radius.md,
              padding: tokens.spacing[2],
            })}
          >
            <i className={icon("settings", { size: "sm" })} />
          </span>
          <div>
            <div className={ui({ textStyle: "title" })}>Acme Workspace</div>
            <div className={ui({ color: tokens.color.text_muted, textStyle: "caption" })}>
              Production · all regions healthy
            </div>
          </div>
        </div>
        <div
          className={ui({
            display: "flex",
            alignItems: "center",
            gap: tokens.spacing[2],
          })}
        >
          <button type="button" className={button({ tone: "ghost" })} aria-label="Search">
            <i className={icon("search", { size: "sm" })} />
          </button>
          <button type="button" className={button({ tone: "ghost" })} aria-label="Alerts">
            <i className={icon("check", { size: "sm" })} />
          </button>
          <button type="button" className={button({ tone: "primary" })}>
            <i className={icon("plus", { size: "sm" })} />
            New deployment
          </button>
        </div>
      </header>

      <section
        className={ui({
          display: "flex",
          flexWrap: "wrap",
          gap: tokens.spacing[6],
        })}
      >
        <div className={stat().root}>
          <div className={stat().title}>Active users</div>
          <div className={stat().value}>12,480</div>
          <div className={stat({ tone: "success" }).delta}>+8.2%</div>
          <div className={stat().desc}>vs last week</div>
        </div>
        <div className={stat().root}>
          <div className={stat().title}>p95 latency</div>
          <div className={stat().value}>214 ms</div>
          <div className={stat({ tone: "success" }).delta}>-18 ms</div>
          <div className={stat().desc}>vs previous 7 days</div>
        </div>
        <div className={stat().root}>
          <div className={stat().title}>Error rate</div>
          <div className={stat().value}>0.42%</div>
          <div className={stat({ tone: "success" }).delta}>-0.11%</div>
          <div className={stat().desc}>vs previous 24 hours</div>
        </div>
      </section>

      <section
        className={ui({
          display: "flex",
          flexWrap: "wrap",
          alignItems: "start",
          gap: tokens.spacing[6],
        })}
      >
        <article
          className={`${card().root} ${ui({
            flexGrow: 1,
            flexBasis: "30rem",
            minWidth: 0,
          })}`}
        >
          <div className={card().header}>
            <div>
              <h3 className={card().title}>Recent deployments</h3>
              <p className={card().description}>Latest releases across regions</p>
            </div>
            <div className={card().action}>
              <badge className={badge({ tone: "success" })}>Live</badge>
            </div>
          </div>
          <div className={card().content}>
            <table className={table({ wrap: "true" })}>
              <thead>
                <tr>
                  <th>Version</th>
                  <th>Region</th>
                  <th>Status</th>
                  <th>Age</th>
                </tr>
              </thead>
              <tbody>
                {DEPLOYMENTS.map(([version, region, status, age]) => (
                  <tr key={version}>
                    <td>{version}</td>
                    <td>{region}</td>
                    <td>
                      <badge
                        className={badge({ tone: status === "Healthy" ? "success" : "warning" })}
                      >
                        {status}
                      </badge>
                    </td>
                    <td>{age}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <article
          className={`${card({ width: "narrow" }).root} ${ui({
            flexGrow: 1,
            flexBasis: "20rem",
            minWidth: 0,
          })}`}
        >
          <div className={card().header}>
            <div>
              <h3 className={card().title}>Release settings</h3>
              <p className={card().description}>How new builds reach production</p>
            </div>
          </div>
          <div className={card().content}>
            <div
              className={ui({
                display: "flex",
                flexDirection: "column",
                gap: tokens.spacing[4],
              })}
            >
              <div
                className={ui({
                  display: "flex",
                  flexDirection: "column",
                  gap: tokens.spacing[1],
                })}
              >
                <label htmlFor="ws-name">Workspace name</label>
                <input id="ws-name" type="text" className={field()} defaultValue="Acme" />
              </div>
              <div
                className={ui({
                  display: "flex",
                  flexDirection: "column",
                  gap: tokens.spacing[1],
                })}
              >
                <label htmlFor="ws-region">Primary region</label>
                <select id="ws-region" className={field()} defaultValue="eu-west-1">
                  <option>eu-west-1</option>
                  <option>us-east-1</option>
                  <option>ap-south-1</option>
                </select>
              </div>
              <label className={label({})}>
                <input type="checkbox" className={checkbox({})} defaultChecked /> Auto-deploy on
                green checks
              </label>
              <div
                className={ui({
                  display: "flex",
                  flexWrap: "wrap",
                  gap: tokens.spacing[2],
                })}
              >
                <button type="button" className={button({ tone: "primary" })}>
                  Save changes
                </button>
                <button type="button" className={button({ tone: "ghost" })}>
                  Reset
                </button>
              </div>
            </div>
          </div>
        </article>
      </section>
    </main>
  );
}
