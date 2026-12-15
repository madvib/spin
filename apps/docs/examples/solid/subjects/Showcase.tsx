import { For } from "solid-js";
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

      <section
        class={ui({
          display: "flex",
          flexWrap: "wrap",
          alignItems: "start",
          gap: tokens.spacing[6],
        })}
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
                        <badge class={badge({ tone: status === "Healthy" ? "success" : "warning" })}>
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

        <article
          class={`${card({ width: "narrow" }).root} ${ui({
            flexGrow: 1,
            flexBasis: "20rem",
            minWidth: 0,
          })}`}
        >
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
                <input type="checkbox" class={checkbox({})} checked /> Auto-deploy on green
                checks
              </label>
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
              </div>
            </div>
          </div>
        </article>
      </section>
    </main>
  );
}
