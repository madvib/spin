import { ui } from "@spinjs/runtime";
import { tokens } from "playground-ui/tokens";
import { icon } from "playground-ui/icons";
import {
  alert,
  badge,
  button,
  card,
  checkbox,
  details,
  field,
  label,
  radio,
  stat,
  switchInput,
  table,
} from "playground-ui/primitives";

const DEPLOYMENTS: readonly (readonly [string, string, string, string])[] = [
  ["v2.4.0", "eu-west-1", "Healthy", "12m ago"],
  ["v2.3.9", "us-east-1", "Healthy", "2h ago"],
  ["v2.3.8", "ap-south-1", "Paused", "1d ago"],
  ["v2.3.7", "eu-west-1", "Healthy", "2d ago"],
];

const REGIONS: readonly (readonly [string, number, "ok" | "warn" | "bad"])[] = [
  ["eu-west-1", 82, "ok"],
  ["us-east-1", 91, "warn"],
  ["ap-south-1", 97, "bad"],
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
                        className={badge({
                          tone: status === "Healthy" ? "success" : "warning",
                        })}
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

        <div
          className={ui({
            display: "flex",
            flexDirection: "column",
            gap: tokens.spacing[4],
            flexGrow: 1,
            flexBasis: "20rem",
            minWidth: 0,
          })}
        >
          <div role="status" className={alert({ tone: "accent" }).root}>
            <div className={alert({}).body}>
              <p className={alert({}).description}>
                Canary analysis passes. Promote when ready.
              </p>
            </div>
          </div>
          <details className={details().root}>
            <summary>Release notes</summary>
            <div className={details().content}>
              <div className={details().inner}>
                <p className={ui({ textStyle: "body" })}>
                  Rolled out at 09:14 UTC. 12 of 12 health checks passed in 48 seconds.
                </p>
              </div>
            </div>
          </details>
          <article className={card().root}>
            <div className={card().header}>
              <div>
                <h3 className={card().title}>Capacity</h3>
                <p className={card().description}>Quota usage per region</p>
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
                {REGIONS.map(([region, usage, tone]) => (
                  <playground-capacity-meter key={region} label={region} value={usage} tone={tone} />
                ))}
              </div>
            </div>
          </article>
        </div>
      </section>

      <article className={card({ width: "narrow" }).root}>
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
            <playground-select label="Primary region" />
            <label className={label({})}>
              <input
                type="checkbox"
                role="switch"
                className={switchInput({})}
                defaultChecked
              />
              Auto-deploy on green checks
            </label>
            <div
              className={ui({
                display: "flex",
                flexDirection: "column",
                gap: tokens.spacing[1],
              })}
            >
              <span>Rollout strategy</span>
              <label className={label({})}>
                <input type="radio" name="rollout" className={radio({})} defaultChecked />{" "}
                Canary first
              </label>
              <label className={label({})}>
                <input type="radio" name="rollout" className={radio({})} /> All regions at once
              </label>
            </div>
            <label className={label({})}>
              <input type="checkbox" className={checkbox({})} defaultChecked /> Notify #releases
              on promotion
            </label>
            <div
              className={ui({
                display: "flex",
                flexDirection: "column",
                gap: tokens.spacing[1],
              })}
            >
              <label htmlFor="ws-desc">Description</label>
              <input
                id="ws-desc"
                type="text"
                className={`${field()} ${ui({
                  borderColor: tokens.color.semantic.error,
                })}`}
                aria-invalid="true"
                defaultValue="Acme Inc (duplicate)"
              />
              <span
                className={ui({
                  color: tokens.color.semantic.error,
                  textStyle: "caption",
                })}
              >
                That name is taken.
              </span>
            </div>
            <div
              className={ui({
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: tokens.spacing[2],
              })}
            >
              <button type="button" className={button({ tone: "primary" })}>
                Save changes
              </button>
              <button type="button" className={button({ tone: "ghost" })}>
                Reset
              </button>
              <playground-dialog />
            </div>
          </div>
        </div>
      </article>

      <footer
        className={ui({
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: tokens.spacing[2],
        })}
      >
        <span className={ui({ color: tokens.color.text_muted, textStyle: "caption" })}>
          Badge tones
        </span>
        <badge className={badge({ tone: "primary" })}>Primary</badge>
        <badge className={badge({ tone: "secondary" })}>Secondary</badge>
        <badge className={badge({ tone: "neutral" })}>Neutral</badge>
        <badge className={badge({ tone: "accent" })}>Accent</badge>
        <badge className={badge({ tone: "success" })}>Success</badge>
        <badge className={badge({ tone: "warning" })}>Warning</badge>
        <badge className={badge({ tone: "danger" })}>Danger</badge>
        <span
          className={ui({
            display: "flex",
            alignItems: "center",
            gap: tokens.spacing[3],
            marginInlineStart: tokens.spacing[4],
            color: tokens.color.text_muted,
          })}
        >
          <i className={icon("search", { size: "sm" })} />
          <i className={icon("search", { size: "md" })} />
          <i className={icon("search", { size: "lg" })} />
        </span>
      </footer>
    </main>
  );
}
