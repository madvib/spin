import { useEffect, useRef } from "react";
import { bindSpread, ui } from "@spinjs/runtime";
import { tabs } from "@spinjs/runtime/tabs";
import { tokens } from "minimal-ui/tokens";
import { icon } from "minimal-ui/icons";
import {
  alert,
  badge,
  button,
  card,
  checkbox,
  details,
  dialog,
  field,
  label,
  radio,
  stat,
  switchInput,
  table,
} from "minimal-ui/primitives";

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

const TAB_ITEMS = [
  { value: "overview", label: "Overview", content: "Deployments and release notes." },
  { value: "capacity", label: "Capacity", content: "Quota usage per region." },
  { value: "settings", label: "Settings", content: "Release behavior." },
];

type TabsBridge = ReturnType<typeof tabs.createBridge>;

export default function App() {
  const rootRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bridgeRef = useRef<TabsBridge | null>(null);
  if (bridgeRef.current === null) {
    bridgeRef.current = tabs.createBridge(
      () => ({ items: TAB_ITEMS, defaultValue: "overview" }),
      () => rootRef.current ?? document.createElement("div"),
      "workspace-tabs",
    );
  }
  const page = bridgeRef.current.api;
  useEffect(() => () => bridgeRef.current?.dispose(), []);

  const bindTrigger = (row: (typeof TAB_ITEMS)[number]) => (el: HTMLButtonElement | null) => {
    if (el === null) return undefined;
    return bindSpread(el, () =>
      page.Trigger(row, {
        base: ui({
          display: "flex",
          alignItems: "center",
          gap: tokens.spacing[2],
          borderRadius: tokens.radius.md,
          paddingInline: tokens.spacing[4],
          paddingBlock: tokens.spacing[2],
          textStyle: "body-emphasized",
          transitionProperty: "colors",
        }),
        selected: ui({
          backgroundColor: tokens.color.surface,
          boxShadow: tokens.shadow.sm,
        }),
        notSelected: ui({ color: tokens.color.text_muted }),
      }),
    );
  };

  const bindContent =
    (index: number, base: string) => (el: HTMLDivElement | null) => {
      if (el === null) return undefined;
      return bindSpread(el, () => page.Content(TAB_ITEMS[index]!, { base }));
    };
  const overviewBase = ui({
    display: "flex",
    flexWrap: "wrap",
    alignItems: "start",
    gap: tokens.spacing[6],
    marginTop: tokens.spacing[4],
  });
  const columnBase = ui({
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacing[4],
    marginTop: tokens.spacing[4],
  });
  const settingsBase = ui({
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacing[6],
    marginTop: tokens.spacing[4],
  });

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

      <div ref={rootRef} {...page.Root()}>
        <div
          {...page.List({
            base: ui({
              display: "flex",
              flexWrap: "wrap",
              gap: tokens.spacing[1],
              borderRadius: tokens.radius.lg,
              backgroundColor: tokens.color.surface_raised,
              padding: tokens.spacing[1],
            }),
          })}
        >
          {TAB_ITEMS.map((row) => (
            <button key={row.value} ref={bindTrigger(row)} type="button">
              {row.label}
            </button>
          ))}
        </div>

        <div ref={bindContent(0, overviewBase)}>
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
          </div>
        </div>

        <div ref={bindContent(1, columnBase)}>
          {REGIONS.map(([region, usage, tone]) => (
            <spin-capacity-meter key={region} label={region} value={usage} tone={tone} />
          ))}
        </div>

        <div ref={bindContent(2, settingsBase)}>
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
                    <input type="radio" name="rollout" className={radio({})} /> All regions at
                    once
                  </label>
                </div>
                <label className={label({})}>
                  <input type="checkbox" className={checkbox({})} defaultChecked /> Notify
                  #releases on promotion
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
                    gap: tokens.spacing[2],
                  })}
                >
                  <button type="button" className={button({ tone: "primary" })}>
                    Save changes
                  </button>
                  <button type="button" className={button({ tone: "ghost" })}>
                    Reset
                  </button>
                  <button
                    type="button"
                    className={button({ tone: "ghost" })}
                    onClick={() => dialogRef.current?.showModal()}
                  >
                    Delete workspace
                  </button>
                </div>
              </div>
            </div>
          </article>

          <dialog className={dialog({}).root} ref={dialogRef}>
            <header>
              <h2>Delete this workspace?</h2>
            </header>
            <p className={dialog().description}>
              Deployments and settings are removed permanently.
            </p>
            <footer>
              <button
                className={button({ tone: "ghost" })}
                onClick={() => dialogRef.current?.close()}
              >
                Cancel
              </button>
              <button
                className={button({ tone: "danger" })}
                onClick={() => dialogRef.current?.close()}
              >
                Delete workspace
              </button>
            </footer>
          </dialog>
        </div>
      </div>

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
