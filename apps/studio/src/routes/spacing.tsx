import { icon } from "spin/icons";
import { createMemo, createSignal, For, Show, type JSX } from "solid-js";
import ValueInput from "../components/demos/ValueInput.tsx";
import ScaleBar from "../components/demos/ScaleBar.tsx";
import LinkToggle from "../components/demos/LinkToggle.tsx";
import { WorkbenchShell, type WorkbenchTab } from "../components/WorkbenchShell.tsx";
import { Frame, Section, TokenLine } from "../components/Concern.tsx";

import { actingColour, tokenValue } from "../lib/overview.ts";
import { groupTokens, toPx } from "../lib/tokens.ts";
import type { TokenRow } from "../lib/tokens.ts";
import { activeMode, activeTree, projectTopology, activeThemeWritable } from "../lib/store.ts";
import { TokenGroupNav } from "./themes.tsx";
import { createLockstep } from "../lib/lockstep.ts";
/** Spacing — the scale as one ramp, and each step as padding and gap. */

/** `spacing.4` → `4`, the suffix every spacing utility spends. */
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { badge, button } from "@spinjs/primitives";
function stepOf(path: string): string {
  return path.split(".").slice(1).join("-");
}

export default function SpacingPage() {
  const stepRows = createMemo(() => groupTokens(activeTree(), [["spacing"]], activeMode()));
  const steps = createLockstep(() => stepRows(), "spacing");
  const breakpointRows = createMemo(() =>
    groupTokens(activeTree(), [["breakpoint"]], activeMode()),
  );
  const breakpoints = createLockstep(() => breakpointRows(), "breakpoint");
  const widest = () => Math.max(1, ...breakpoints.rows().map((row) => toPx(row.value) ?? 0));
  /**
   * The theme's own value for a colour, in the mode being shown.
   *
   * The specimens are painted with the value rather than with a utility: a
   * specimen shows the theme's colour, and a utility paints whatever the
   * studio's own sheet happens to say.
   */
  const colour = (path: string): string | undefined => tokenValue(activeTree(), activeMode(), path);
  const acting = createMemo(() => actingColour(activeTree(), activeMode()));
  const upstream = () => projectTopology()?.designSystem?.name ?? "upstream";

  // The ramp, shortest bar first: the order is the comparison, and a step
  // the length parser cannot read still has to appear — at the end, where
  // its row simply claims no ratio.
  const ramp = createMemo(() =>
    steps
      .rows()
      .map((row) => ({ row, px: toPx(row.value) }))
      .sort((a, b) => (a.px ?? Infinity) - (b.px ?? Infinity)),
  );
  // Where the track ends: twice the longest bar, so the widest step sits at
  // half of it and a drag has somewhere to go.
  const rampMax = () => 2 * Math.max(16, ...ramp().map((s) => s.px ?? 0));

  const [selectedPath, setSelectedPath] = createSignal<string | undefined>(undefined);
  const selected = createMemo(() => {
    const rows = ramp();
    return (
      rows.find((r) => r.row.path === selectedPath()) ??
      rows.find((r) => (r.px ?? 0) > 0) ??
      rows[0]
    );
  });

  /** This step over the one before it: the ratio the scale is made of. */
  const ratioAt = (index: number): string => {
    const rows = ramp();
    const prev = rows[index - 1]?.px;
    const px = rows[index]?.px;
    if (prev === undefined || px === undefined || prev <= 0) return "";
    return `${Number((px / prev).toFixed(2))}×`;
  };
  const ratioFor = (path: string): string => {
    const index = ramp().findIndex((entry) => entry.row.path === path);
    return index < 0 ? "" : ratioAt(index);
  };

  const inspector = (): JSX.Element => (
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[4] })}>
      <Show when={!activeThemeWritable()}>
        <div
          class={ui({
            borderRadius: tokens.radius.md,
            borderWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            backgroundColor: tokens.color.surface_sunken,
            padding: tokens.spacing[2],
            textStyle: "caption",
            color: tokens.color.text_muted,
          })}
          data-testid="upstream-readonly-notice"
        >
          Upstream tokens from {upstream()} are read-only here.
        </div>
      </Show>
      <Show
        when={selected()}
        fallback={
          <p class={ui({ color: tokens.color.text_muted })}>
            This theme declares no spacing steps yet.
          </p>
        }
      >
        {(entry) => {
          const shownVal = () => steps.shown(entry().row.path, entry().row.value);
          const shownPx = () => toPx(shownVal()) ?? entry().px ?? 0;
          return (
            <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[4] })}>
              <div
                class={ui({
                  display: "flex",
                  alignItems: "baseline",
                  justifyContent: "between",
                  gap: tokens.spacing[2],
                })}
              >
                <div
                  class={ui({ display: "flex", alignItems: "baseline", gap: tokens.spacing[2] })}
                >
                  <span class={ui({ textStyle: "body-emphasized" })}>
                    Step {stepOf(entry().row.path)}
                  </span>
                  <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
                    {entry().row.path}
                  </span>
                </div>
                <badge
                  class={cx(
                    badge({ tone: "primary" }),
                    ui({ flexShrink: 0, fontVariantNumeric: "tabular-nums" }),
                  )}
                >
                  {Math.round(shownPx())}px
                </badge>
              </div>
              <div
                class={ui({
                  display: "flex",
                  alignItems: "center",
                  gap: tokens.spacing[2],
                  flexWrap: "wrap",
                })}
              >
                <LinkToggle group="spacing" ratio={steps.activeRatio()} />
                <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
                  {ratioFor(entry().row.path) || "—"} over the previous step
                </span>
              </div>
              <div data-studio-chrome="">
                <ValueInput
                  value={entry().row.value}
                  type={entry().row.type}
                  onCommit={(value) => steps.commit(entry().row.path, value)}
                  group={steps.rows().map((row) => row.value)}
                  variable={entry().row.variable}
                  label={entry().row.path}
                  onPreview={(value) => steps.preview(entry().row.path, value)}
                  onCancel={steps.abandon}
                  proposed={shownVal()}
                />
              </div>
              <div
                class={ui({
                  display: "flex",
                  flexDirection: "column",
                  gap: tokens.spacing[2],
                  borderTopWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  paddingTop: tokens.spacing[3],
                })}
              >
                <span
                  class={ui({ textStyle: "caption-emphasized", color: tokens.color.text_muted })}
                >
                  Utility classes
                </span>
                <div
                  class={ui({
                    display: "flex",
                    alignItems: "center",
                    gap: tokens.spacing[2],
                    flexWrap: "wrap",
                  })}
                >
                  <code class={ui({ textStyle: "code" })}>.p-{stepOf(entry().row.path)}</code>
                  <code class={ui({ textStyle: "code" })}>.gap-{stepOf(entry().row.path)}</code>
                </div>
              </div>
            </div>
          );
        }}
      </Show>
    </div>
  );

  const tabs: readonly WorkbenchTab[] = [
    {
      id: "inspector",
      label: "Inspector",
      icon: icon("sliders-horizontal"),
      content: inspector,
    },
  ];

  return (
    <WorkbenchShell
      leftTitle="Token groups"
      rightTitle="Spacing inspector"
      showViewportBar={true}
      left={<TokenGroupNav />}
      rightTabs={tabs}
    >
      <div
        class={ui({
          display: "flex",
          flexDirection: "column",
          gap: tokens.spacing[8],
          minWidth: 0,
        })}
      >
        <header
          class={ui({
            display: "flex",
            flexDirection: "column",
            gap: tokens.spacing[2],
            borderBottomWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            paddingBottom: tokens.spacing[3],
          })}
        >
          <div
            class={ui({
              display: "flex",
              alignItems: "center",
              justifyContent: "between",
              gap: tokens.spacing[4],
            })}
          >
            <h1 class={ui({ textStyle: "display" })}>Spacing</h1>
            <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
              <badge class={cx(badge({ tone: "primary" }), ui({ flexShrink: 0 }))}>
                {activeMode()}
              </badge>
              <Show when={!activeThemeWritable()}>
                <badge
                  class={cx(badge({ tone: "neutral" }), ui({ flexShrink: 0 }))}
                  data-testid="upstream-readonly"
                >
                  App → {upstream()} · read-only
                </badge>
              </Show>
            </div>
          </div>
          <p class={ui({ color: tokens.color.text_muted })}>
            One ramp, one origin. Select a step to spend it as padding and gap; the inspector holds
            its editor and the ratio that made it.
          </p>
        </header>

        <Section
          title="Scale"
          fact={`${steps.rows().length} steps`}
          info="Click any step to inspect its applied padding and gap specimens; drag a bar or use −/+ to adjust."
          note="Every bar shares one track, so the staircase reads as one decision."
        >
          <Show
            when={steps.rows().length > 0}
            fallback={
              <p class={ui({ color: tokens.color.text_muted })}>
                This theme declares no spacing steps yet.
              </p>
            }
          >
            <Frame class={ui({ minWidth: 0, padding: tokens.spacing[2] })}>
              <ul class={ui({ display: "flex", flexDirection: "column" })}>
                <For each={ramp()}>
                  {(entry, index) => {
                    const shownVal = () => steps.shown(entry.row.path, entry.row.value);
                    const shownPx = () => toPx(shownVal()) ?? entry.px;
                    return (
                      <li
                        class={
                          index() === 0
                            ? ui({ borderTopWidth: 0 })
                            : ui({
                                borderTopWidth: tokens.border.width,
                                borderTopStyle: "solid",
                                borderColor: tokens.color.border,
                              })
                        }
                      >
                        <button
                          type="button"
                          class={cx(
                            button({ tone: "bare" }),
                            ui({ width: "full", userSelect: "none" }),
                          )}
                          aria-pressed={selected()?.row.path === entry.row.path}
                          onClick={() => setSelectedPath(entry.row.path)}
                        >
                          <span
                            class={
                              selected()?.row.path === entry.row.path
                                ? ui({
                                    display: "flex",
                                    alignItems: "center",
                                    gap: tokens.spacing[3],
                                    width: "full",
                                    borderRadius: tokens.radius.md,
                                    borderWidth: tokens.border.width,
                                    borderStyle: "solid",
                                    borderColor: tokens.color.primary,
                                    backgroundColor: tokens.color.surface_sunken,
                                    paddingInline: tokens.spacing[3],
                                    paddingBlock: tokens.spacing[2],
                                  })
                                : ui({
                                    display: "flex",
                                    alignItems: "center",
                                    gap: tokens.spacing[3],
                                    width: "full",
                                    borderRadius: tokens.radius.md,
                                    borderWidth: tokens.border.width,
                                    borderStyle: "solid",
                                    borderColor: "transparent",
                                    paddingInline: tokens.spacing[3],
                                    paddingBlock: tokens.spacing[2],
                                  })
                            }
                          >
                            <span
                              data-studio-chrome=""
                              class={ui({
                                width: tokens.spacing[8],
                                flexShrink: 0,
                                textStyle: "caption-emphasized",
                              })}
                            >
                              {stepOf(entry.row.path)}
                            </span>
                            <span
                              data-studio-chrome=""
                              class={ui({
                                width: tokens.spacing[24],
                                flexShrink: 0,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                                textStyle: "code",
                                color: tokens.color.text_muted,
                              })}
                            >
                              {entry.row.path}
                            </span>
                            <span data-studio-specimen="" class={ui({ minWidth: 0, flex: 1 })}>
                              <ScaleBar
                                fill={acting()}
                                variable={entry.row.variable}
                                px={entry.px}
                                maxPx={rampMax()}
                                onCommit={(rem) => steps.commit(entry.row.path, rem)}
                                onPreview={(rem) => steps.preview(entry.row.path, rem)}
                                onCancel={steps.abandon}
                              />
                            </span>
                            <code
                              data-studio-chrome=""
                              class={ui({
                                width: tokens.spacing[16],
                                flexShrink: 0,
                                textAlign: "right",
                                fontVariantNumeric: "tabular-nums",
                              })}
                            >
                              {shownVal()}
                            </code>
                            <span
                              data-studio-chrome=""
                              class={ui({
                                width: tokens.spacing[12],
                                flexShrink: 0,
                                textAlign: "right",
                                textStyle: "code",
                                color: tokens.color.text_muted,
                                fontVariantNumeric: "tabular-nums",
                              })}
                            >
                              {shownPx() !== undefined ? `${Math.round(shownPx()!)}px` : ""}
                            </span>
                            <span
                              data-studio-chrome=""
                              class={ui({
                                width: tokens.spacing[12],
                                flexShrink: 0,
                                textAlign: "right",
                                textStyle: "code",
                                color: tokens.color.text_muted,
                                fontVariantNumeric: "tabular-nums",
                              })}
                            >
                              {ratioAt(index())}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  }}
                </For>
              </ul>
            </Frame>
          </Show>
        </Section>

        <Section
          title="Applied specimens"
          fact={selected() ? `Step ${stepOf(selected()!.row.path)}` : ""}
          note="The selected step as a container's padding and a stack's gap."
        >
          <Show when={selected()}>
            {(entry) => (
              <StepFigures row={entry().row} fill={acting()} edge={colour("color.border-strong")} />
            )}
          </Show>
        </Section>

        <details class={ui({ padding: tokens.spacing[4] })} id="spacing-breakpoints">
          <summary class={ui({ cursor: "pointer", textStyle: "label" })}>
            Breakpoints
            <span
              class={ui({
                marginInlineStart: tokens.spacing[2],
                textStyle: "caption",
                color: tokens.color.text_muted,
              })}
            >
              {breakpoints.rows().length} widths · viewport min-widths
            </span>
          </summary>
          <div
            class={ui({
              display: "flex",
              flexDirection: "column",
              gap: tokens.spacing[4],
              paddingTop: tokens.spacing[4],
            })}
          >
            <Show
              when={breakpoints.rows().length > 0}
              fallback={
                <p class={ui({ color: tokens.color.text_muted })}>
                  This theme declares no breakpoints yet.
                </p>
              }
            >
              <Frame
                class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[4] })}
              >
                <div
                  data-studio-specimen=""
                  class={ui({
                    display: "flex",
                    flexDirection: "column",
                    gap: tokens.spacing[2],
                    borderRadius: tokens.radius.md,
                    borderWidth: tokens.border.width,
                    borderStyle: "solid",
                    borderColor: tokens.color.border,
                    backgroundColor: tokens.color.surface_sunken,
                    padding: tokens.spacing[4],
                  })}
                >
                  <For each={breakpoints.rows()}>
                    {(row) => {
                      const shown = () => breakpoints.shown(row.path, row.value);
                      const pct = () => Math.max(8, ((toPx(shown()) ?? 0) / widest()) * 100);
                      return (
                        <div
                          class={ui({
                            display: "flex",
                            alignItems: "center",
                            gap: tokens.spacing[3],
                          })}
                        >
                          <span
                            class={ui({
                              width: tokens.spacing[10],
                              flexShrink: 0,
                              textStyle: "caption-emphasized",
                            })}
                          >
                            {row.path.split(".").pop()}
                          </span>
                          <div
                            class={ui({
                              height: tokens.spacing[4],
                              minWidth: 0,
                              flex: 1,
                              overflow: "hidden",
                              borderRadius: tokens.radius.sm,
                              backgroundColor: tokens.color.surface,
                            })}
                          >
                            <div
                              class={ui({ height: "full", borderRadius: tokens.radius.sm })}
                              style={{
                                background: colour("color.accent"),
                                width: `${pct()}%`,
                              }}
                            />
                          </div>
                          <span
                            class={ui({
                              width: tokens.spacing[16],
                              flexShrink: 0,
                              textAlign: "right",
                              textStyle: "code",
                              color: tokens.color.text_muted,
                              fontVariantNumeric: "tabular-nums",
                            })}
                          >
                            {shown()}
                          </span>
                        </div>
                      );
                    }}
                  </For>
                </div>
                <ul class={ui({ display: "flex", flexDirection: "column" })}>
                  <For each={breakpoints.rows()}>
                    {(row) => (
                      <TokenLine
                        path={row.path}
                        utility={`${row.path.split(".").pop()}:*`}
                        editor={
                          <ValueInput
                            value={row.value}
                            type={row.type}
                            onCommit={(value) => breakpoints.commit(row.path, value)}
                            group={breakpoints.rows().map((r) => r.value)}
                            variable={row.variable}
                            label={row.path}
                            onPreview={(value) => breakpoints.preview(row.path, value)}
                            onCancel={breakpoints.abandon}
                            proposed={breakpoints.shown(row.path, row.value)}
                          />
                        }
                      />
                    )}
                  </For>
                </ul>
              </Frame>
            </Show>
          </div>
        </details>
      </div>
    </WorkbenchShell>
  );
}

function StepFigures(props: { row: TokenRow; fill: string | undefined; edge: string | undefined }) {
  const step = () => stepOf(props.row.path);
  return (
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
      <div
        class={ui({
          display: "flex",
          flexDirection: "column",
          gap: tokens.spacing[1],
          borderRadius: tokens.radius.md,
          borderWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          backgroundColor: tokens.color.surface_sunken,
          padding: tokens.spacing[3],
        })}
      >
        <div
          class={ui({
            display: "flex",
            alignItems: "center",
            justifyContent: "between",
            gap: tokens.spacing[4],
          })}
        >
          <span class={ui({ textStyle: "caption-emphasized" })}>Container padding</span>
          <span
            class={ui({ textStyle: "code", color: tokens.color.text_muted })}
          >{`p-${step()}`}</span>
        </div>
        <div
          data-spin-preview=""
          class={ui({
            overflow: "hidden",
            borderRadius: tokens.radius.sm,
            borderWidth: tokens.border.width,
            borderStyle: "dashed",
            borderColor: tokens.color.border,
            backgroundColor: tokens.color.surface,
          })}
          style={{
            "border-color": props.edge,
            padding: `var(${props.row.variable})`,
          }}
        >
          <div
            class={ui({ height: tokens.spacing[6], width: "full", borderRadius: tokens.radius.sm })}
            style={{ background: props.fill }}
          />
        </div>
      </div>
      <div
        class={ui({
          display: "flex",
          flexDirection: "column",
          gap: tokens.spacing[1],
          borderRadius: tokens.radius.md,
          borderWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          backgroundColor: tokens.color.surface_sunken,
          padding: tokens.spacing[3],
        })}
      >
        <div
          class={ui({
            display: "flex",
            alignItems: "center",
            justifyContent: "between",
            gap: tokens.spacing[4],
          })}
        >
          <span class={ui({ textStyle: "caption-emphasized" })}>Stack / row gap</span>
          <span
            class={ui({ textStyle: "code", color: tokens.color.text_muted })}
          >{`gap-${step()}`}</span>
        </div>
        <div
          data-spin-preview=""
          class={ui({
            display: "flex",
            alignItems: "center",
            overflow: "hidden",
            borderRadius: tokens.radius.sm,
            borderWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            backgroundColor: tokens.color.surface,
            padding: tokens.spacing[2],
          })}
          style={{ gap: `var(${props.row.variable})` }}
        >
          <div
            class={ui({
              height: tokens.spacing[6],
              width: tokens.spacing[10],
              flexShrink: 0,
              borderRadius: tokens.radius.sm,
            })}
            style={{ background: props.fill }}
          />
          <div
            class={ui({
              height: tokens.spacing[6],
              width: tokens.spacing[10],
              flexShrink: 0,
              borderRadius: tokens.radius.sm,
            })}
            style={{ background: props.fill }}
          />
          <div
            class={ui({
              height: tokens.spacing[6],
              width: tokens.spacing[10],
              flexShrink: 0,
              borderRadius: tokens.radius.sm,
            })}
            style={{ background: props.fill }}
          />
        </div>
      </div>
    </div>
  );
}
