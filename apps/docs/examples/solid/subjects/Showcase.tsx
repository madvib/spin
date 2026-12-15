import { For, onCleanup } from "solid-js";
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

export default function App() {
  let dialogEl: HTMLDialogElement | undefined;
  let rootEl!: HTMLDivElement;
  const { api: page, dispose } = tabs.createBridge(
    () => ({ items: TAB_ITEMS, defaultValue: "overview" }),
    () => rootEl,
    "workspace-tabs",
  );
  onCleanup(dispose);
  return (
    <main
      class={ui({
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
        class={ui({
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "between",
          gap: tokens.spacing[3],
        })}
      >
        <div
          class={ui({
            display: "flex",
            alignItems: "center",
            gap: tokens.spacing[3],
            minWidth: 0,
          })}
        >
          <span
            class={ui({
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: tokens.color.primary,
              color: tokens.color.on_primary,
              borderRadius: tokens.radius.md,
              padding: tokens.spacing[2],
            })}
          >
            <i class={icon("settings", { size: "sm" })} />
          </span>
          <div>
            <div class={ui({ textStyle: "title" })}>Acme Workspace</div>
            <div class={ui({ color: tokens.color.text_muted, textStyle: "caption" })}>
              Production · all regions healthy
            </div>
          </div>
        </div>
        <div
          class={ui({
            display: "flex",
            alignItems: "center",
            gap: tokens.spacing[2],
          })}
        >
          <button type="button" class={button({ tone: "ghost" })} aria-label="Search">
            <i class={icon("search", { size: "sm" })} />
          </button>
          <button type="button" class={button({ tone: "ghost" })} aria-label="Alerts">
            <i class={icon("check", { size: "sm" })} />
          </button>
          <button type="button" class={button({ tone: "primary" })}>
            <i class={icon("plus", { size: "sm" })} />
            New deployment
          </button>
        </div>
      </header>

      <section
        class={ui({
          display: "flex",
          flexWrap: "wrap",
          gap: tokens.spacing[6],
        })}
      >
        <div class={stat().root}>
          <div class={stat().title}>Active users</div>
          <div class={stat().value}>12,480</div>
          <div class={stat({ tone: "success" }).delta}>+8.2%</div>
          <div class={stat().desc}>vs last week</div>
        </div>
        <div class={stat().root}>
          <div class={stat().title}>p95 latency</div>
          <div class={stat().value}>214 ms</div>
          <div class={stat({ tone: "success" }).delta}>-18 ms</div>
          <div class={stat().desc}>vs previous 7 days</div>
        </div>
        <div class={stat().root}>
          <div class={stat().title}>Error rate</div>
          <div class={stat().value}>0.42%</div>
          <div class={stat({ tone: "success" }).delta}>-0.11%</div>
          <div class={stat().desc}>vs previous 24 hours</div>
        </div>
      </section>

      <div ref={rootEl} {...page.Root()}>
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
          <For each={TAB_ITEMS}>
            {(row) => (
              <button
                ref={(el) =>
                  bindSpread(el, () =>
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
                  )
                }
              >
                {row.label}
              </button>
            )}
          </For>
        </div>

        <div
          ref={(el) =>
            bindSpread(el, () =>
              page.Content(TAB_ITEMS[0]!, {
                base: ui({
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "start",
                  gap: tokens.spacing[6],
                  marginTop: tokens.spacing[4],
                }),
              }),
            )
          }
        >
          <article
            class={`${card().root} ${ui({
              flexGrow: 1,
              flexBasis: "30rem",
              minWidth: 0,
            })}`}
          >
            <div class={card().header}>
              <div>
                <h3 class={card().title}>Recent deployments</h3>
                <p class={card().description}>Latest releases across regions</p>
              </div>
              <div class={card().action}>
                <badge class={badge({ tone: "success" })}>Live</badge>
              </div>
            </div>
            <div class={card().content}>
              <table class={table({ wrap: "true" })}>
                <thead>
                  <tr>
                    <th>Version</th>
                    <th>Region</th>
                    <th>Status</th>
                    <th>Age</th>
                  </tr>
                </thead>
                <tbody>
                  <For each={DEPLOYMENTS}>
                    {([version, region, status, age]) => (
                      <tr>
                        <td>{version}</td>
                        <td>{region}</td>
                        <td>
                          <badge
                            class={badge({
                              tone: status === "Healthy" ? "success" : "warning",
                            })}
                          >
                            {status}
                          </badge>
                        </td>
                        <td>{age}</td>
                      </tr>
                    )}
                  </For>
                </tbody>
              </table>
            </div>
          </article>

          <div
            class={ui({
              display: "flex",
              flexDirection: "column",
              gap: tokens.spacing[4],
              flexGrow: 1,
              flexBasis: "20rem",
              minWidth: 0,
            })}
          >
            <div role="status" class={alert({ tone: "accent" }).root}>
              <div class={alert({}).body}>
                <p class={alert({}).description}>
                  Canary analysis passes. Promote when ready.
                </p>
              </div>
            </div>
            <details class={details().root}>
              <summary>Release notes</summary>
              <div class={details().content}>
                <div class={details().inner}>
                  <p class={ui({ textStyle: "body" })}>
                    Rolled out at 09:14 UTC. 12 of 12 health checks passed in 48 seconds.
                  </p>
                </div>
              </div>
            </details>
          </div>
        </div>

        <div
          ref={(el) =>
            bindSpread(el, () =>
              page.Content(TAB_ITEMS[1]!, {
                base: ui({
                  display: "flex",
                  flexDirection: "column",
                  gap: tokens.spacing[4],
                  marginTop: tokens.spacing[4],
                }),
              }),
            )
          }
        >
          <For each={REGIONS}>
            {([region, usage, tone]) => (
              <spin-capacity-meter label={region} value={usage} tone={tone} />
            )}
          </For>
        </div>

        <div
          ref={(el) =>
            bindSpread(el, () =>
              page.Content(TAB_ITEMS[2]!, {
                base: ui({
                  display: "flex",
                  flexDirection: "column",
                  gap: tokens.spacing[6],
                  marginTop: tokens.spacing[4],
                }),
              }),
            )
          }
        >
          <article class={card({ width: "narrow" }).root}>
            <div class={card().header}>
              <div>
                <h3 class={card().title}>Release settings</h3>
                <p class={card().description}>How new builds reach production</p>
              </div>
            </div>
            <div class={card().content}>
              <div
                class={ui({
                  display: "flex",
                  flexDirection: "column",
                  gap: tokens.spacing[4],
                })}
              >
                <div
                  class={ui({
                    display: "flex",
                    flexDirection: "column",
                    gap: tokens.spacing[1],
                  })}
                >
                  <label for="ws-name">Workspace name</label>
                  <input id="ws-name" type="text" class={field()} value="Acme" />
                </div>
                <div
                  class={ui({
                    display: "flex",
                    flexDirection: "column",
                    gap: tokens.spacing[1],
                  })}
                >
                  <label for="ws-region">Primary region</label>
                  <select id="ws-region" class={field()}>
                    <option selected>eu-west-1</option>
                    <option>us-east-1</option>
                    <option>ap-south-1</option>
                  </select>
                </div>
                <label class={label({})}>
                  <input type="checkbox" role="switch" class={switchInput({})} checked />
                  Auto-deploy on green checks
                </label>
                <div
                  class={ui({
                    display: "flex",
                    flexDirection: "column",
                    gap: tokens.spacing[1],
                  })}
                >
                  <span>Rollout strategy</span>
                  <label class={label({})}>
                    <input type="radio" name="rollout" class={radio({})} checked /> Canary first
                  </label>
                  <label class={label({})}>
                    <input type="radio" name="rollout" class={radio({})} /> All regions at once
                  </label>
                </div>
                <label class={label({})}>
                  <input type="checkbox" class={checkbox({})} checked /> Notify #releases on
                  promotion
                </label>
                <div
                  class={ui({
                    display: "flex",
                    flexDirection: "column",
                    gap: tokens.spacing[1],
                  })}
                >
                  <label for="ws-desc">Description</label>
                  <input
                    id="ws-desc"
                    type="text"
                    class={`${field()} ${ui({
                      borderColor: tokens.color.semantic.error,
                    })}`}
                    aria-invalid="true"
                    value="Acme Inc (duplicate)"
                  />
                  <span
                    class={ui({
                      color: tokens.color.semantic.error,
                      textStyle: "caption",
                    })}
                  >
                    That name is taken.
                  </span>
                </div>
                <div
                  class={ui({
                    display: "flex",
                    flexWrap: "wrap",
                    gap: tokens.spacing[2],
                  })}
                >
                  <button type="button" class={button({ tone: "primary" })}>
                    Save changes
                  </button>
                  <button type="button" class={button({ tone: "ghost" })}>
                    Reset
                  </button>
                  <button
                    type="button"
                    class={button({ tone: "ghost" })}
                    onClick={() => dialogEl?.showModal()}
                  >
                    Delete workspace
                  </button>
                </div>
              </div>
            </div>
          </article>

          <dialog class={dialog({}).root} ref={(el) => (dialogEl = el)}>
            <header>
              <h2>Delete this workspace?</h2>
            </header>
            <p class={dialog().description}>
              Deployments and settings are removed permanently.
            </p>
            <footer>
              <button class={button({ tone: "ghost" })} onClick={() => dialogEl?.close()}>
                Cancel
              </button>
              <button
                class={button({ tone: "danger" })}
                onClick={() => dialogEl?.close()}
              >
                Delete workspace
              </button>
            </footer>
          </dialog>
        </div>
      </div>

      <footer
        class={ui({
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: tokens.spacing[2],
        })}
      >
        <span class={ui({ color: tokens.color.text_muted, textStyle: "caption" })}>
          Badge tones
        </span>
        <badge class={badge({ tone: "primary" })}>Primary</badge>
        <badge class={badge({ tone: "secondary" })}>Secondary</badge>
        <badge class={badge({ tone: "neutral" })}>Neutral</badge>
        <badge class={badge({ tone: "accent" })}>Accent</badge>
        <badge class={badge({ tone: "success" })}>Success</badge>
        <badge class={badge({ tone: "warning" })}>Warning</badge>
        <badge class={badge({ tone: "danger" })}>Danger</badge>
        <span
          class={ui({
            display: "flex",
            alignItems: "center",
            gap: tokens.spacing[3],
            marginInlineStart: tokens.spacing[4],
            color: tokens.color.text_muted,
          })}
        >
          <i class={icon("search", { size: "sm" })} />
          <i class={icon("search", { size: "md" })} />
          <i class={icon("search", { size: "lg" })} />
        </span>
      </footer>
    </main>
  );
}
