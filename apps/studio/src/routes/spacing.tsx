import { icon } from "studio-ui/icons";
import { createMemo, createSignal, For, Show, type JSX } from "solid-js";
import { cx, pct, ui, v } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { badge, button } from "studio-ui/primitives";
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

function stepOf(path: string): string {
  return path.split(".").slice(1).join("-");
}

const ACCENT_PATH = "color.accent";
const BORDER_STRONG_PATH = "color.border-strong";
const ROW_VALUE_CLASS = ui({
  width: tokens.spacing[12],
  flexShrink: 0,
  textAlign: "right",
  textStyle: "code",
  color: tokens.color.text_muted,
  fontVariantNumeric: "tabular-nums",
});
const COLUMN_GAP4_CLASS = ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[4],
});
const COLUMN_GAP2_CLASS = ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[2],
});
const MUTED_CLASS = ui({ color: tokens.color.text_muted });
const CODE_MUTED_CLASS = ui({ textStyle: "code", color: tokens.color.text_muted });
const CAPTION_MUTED_CLASS = ui({ textStyle: "caption", color: tokens.color.text_muted });
const ROW_CENTER_GAP2_CLASS = ui({
  display: "flex",
  alignItems: "center",
  gap: tokens.spacing[2],
});
const ROW_CENTER_WRAP_GAP2_CLASS = ui({
  display: "flex",
  alignItems: "center",
  gap: tokens.spacing[2],
  flexWrap: "wrap",
});
const LI_FIRST_CLASS = ui({ borderTopWidth: 0 });
const LI_DIVIDER_CLASS = ui({
  borderTopWidth: tokens.border.width,
  borderTopStyle: "solid",
  borderColor: tokens.color.border,
});
const ROW_CELL_BASE_CLASS = ui({
  display: "flex",
  alignItems: "center",
  gap: tokens.spacing[3],
  width: "full",
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  paddingInline: tokens.spacing[3],
  paddingBlock: tokens.spacing[2],
});
const SELECTED_ROW_CELL_CLASS = ui({
  borderColor: tokens.color.primary,
  backgroundColor: tokens.color.surface_sunken,
});
const IDLE_ROW_CELL_CLASS = ui({
  borderColor: "transparent",
  backgroundColor: "transparent",
});

export default function SpacingPage() {
  const stepRows = createMemo(() => groupTokens(activeTree(), [["spacing"]], activeMode()));
  const steps = createLockstep(() => stepRows(), "spacing");
  const breakpointRows = createMemo(() =>
    groupTokens(activeTree(), [["breakpoint"]], activeMode()),
  );
  const breakpoints = createLockstep(() => breakpointRows(), "breakpoint");
  const widest = () => Math.max(1, ...breakpoints.rows().map((row) => toPx(row.value) ?? 0));
  // Specimens paint the theme's own colour value, never a studio utility.
  const colour = (path: string): string | undefined => tokenValue(activeTree(), activeMode(), path);
  const acting = createMemo(() => actingColour(activeTree(), activeMode()));
  const upstream = () => projectTopology()?.designSystem?.name ?? "upstream";

  // Shortest first; steps the length parser cannot read sort last, with no ratio.
  const ramp = createMemo(() =>
    steps
      .rows()
      .map((row) => ({ row, px: toPx(row.value) }))
      .sort((a, b) => (a.px ?? Infinity) - (b.px ?? Infinity)),
  );
  // Track ends at twice the longest bar, leaving drag room past the widest step.
  const rampMax = () => 2 * Math.max(1, ...ramp().map((s) => s.px ?? 0));

  const [selectedPath, setSelectedPath] = createSignal<string | undefined>(undefined);
  const selected = createMemo(() => {
    const rows = ramp();
    return (
      rows.find((r) => r.row.path === selectedPath()) ??
      rows.find((r) => (r.px ?? 0) > 0) ??
      rows[0]
    );
  });
  const selectedFact = () => {
    const entry = selected();
    return entry === undefined ? "" : `Step ${stepOf(entry.row.path)}`;
  };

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
    <div class={COLUMN_GAP4_CLASS}>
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
          <p class={MUTED_CLASS}>This theme declares no spacing steps yet.</p>
        }
      >
        {(entry) => {
          const shownVal = () => steps.shown(entry().row.path, entry().row.value);
          const shownPx = () => toPx(shownVal()) ?? entry().px ?? 0;
          return (
            <div class={COLUMN_GAP4_CLASS}>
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
                  <span class={CODE_MUTED_CLASS}>{entry().row.path}</span>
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
              <div class={ROW_CENTER_WRAP_GAP2_CLASS}>
                <LinkToggle group="spacing" ratio={steps.activeRatio()} />
                <span class={CAPTION_MUTED_CLASS}>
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
                class={cx(
                  COLUMN_GAP2_CLASS,
                  ui({
                    borderTopWidth: tokens.border.width,
                    borderStyle: "solid",
                    borderColor: tokens.color.border,
                    paddingTop: tokens.spacing[3],
                  }),
                )}
              >
                <span
                  class={ui({ textStyle: "caption-emphasized", color: tokens.color.text_muted })}
                >
                  Utility classes
                </span>
                <div class={ROW_CENTER_WRAP_GAP2_CLASS}>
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
            <div class={ROW_CENTER_GAP2_CLASS}>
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
              <p class={MUTED_CLASS}>This theme declares no spacing steps yet.</p>
            }
          >
            <Frame class={ui({ minWidth: 0, padding: tokens.spacing[2] })}>
              <ul class={ui({ display: "flex", flexDirection: "column" })}>
                <For each={ramp()}>
                  {(entry, index) => {
                    const shownVal = () => steps.shown(entry.row.path, entry.row.value);
                    const shownPx = () => toPx(shownVal()) ?? entry.px;
                    const shownPxLabel = () => {
                      const px = shownPx();
                      return px === undefined ? "" : `${Math.round(px)}px`;
                    };
                    return (
                      <li class={index() === 0 ? LI_FIRST_CLASS : LI_DIVIDER_CLASS}>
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
                            class={cx(
                              ROW_CELL_BASE_CLASS,
                              selected()?.row.path === entry.row.path
                                ? SELECTED_ROW_CELL_CLASS
                                : IDLE_ROW_CELL_CLASS,
                            )}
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
                                minWidth: tokens.spacing[16],
                                flexShrink: 0,
                                whiteSpace: "nowrap",
                                textAlign: "right",
                                fontVariantNumeric: "tabular-nums",
                              })}
                            >
                              {shownVal()}
                            </code>
                            <span data-studio-chrome="" class={ROW_VALUE_CLASS}>
                              {shownPxLabel()}
                            </span>
                            <span data-studio-chrome="" class={ROW_VALUE_CLASS}>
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
          fact={selectedFact()}
          note="The selected step as a container's padding and a stack's gap."
        >
          <Show when={selected()}>
            {(entry) => (
              <StepFigures
                row={entry().row}
                fill={acting()}
                edge={colour(BORDER_STRONG_PATH)}
              />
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
          <div class={cx(COLUMN_GAP4_CLASS, ui({ paddingTop: tokens.spacing[4] }))}>
            <Show
              when={breakpoints.rows().length > 0}
              fallback={
                <p class={MUTED_CLASS}>This theme declares no breakpoints yet.</p>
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
                      const widthPct = () =>
                        Math.max(8, ((toPx(shown()) ?? 0) / widest()) * 100);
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
                              class={ui({
                                height: "full",
                                borderRadius: tokens.radius.sm,
                                backgroundColor: v("--bar-background", tokens.color.accent),
                                width: v("--bar-width", pct(0)),
                              })}
                              style={{
                                "--bar-background": colour(ACCENT_PATH) ?? "",
                                "--bar-width": `${widthPct()}%`,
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

const SPECIMEN_CARD_CLASS = ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[1],
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_sunken,
  padding: tokens.spacing[3],
});
const SPECIMEN_HEAD_CLASS = ui({
  display: "flex",
  alignItems: "center",
  justifyContent: "between",
  gap: tokens.spacing[4],
});
const FILL_CLASS = ui({
  height: tokens.spacing[6],
  width: "full",
  borderRadius: tokens.radius.sm,
  backgroundColor: v("--specimen-fill", tokens.color.accent),
});
const GAP_FILL_CLASS = ui({
  height: tokens.spacing[6],
  width: tokens.spacing[10],
  flexShrink: 0,
  borderRadius: tokens.radius.sm,
  backgroundColor: v("--specimen-fill", tokens.color.accent),
});

function FillBlock(props: { fill: string | undefined; wide: boolean }) {
  return (
    <div
      class={props.wide ? GAP_FILL_CLASS : FILL_CLASS}
      style={{ "--specimen-fill": props.fill ?? "" }}
    />
  );
}

function StepFigures(props: { row: TokenRow; fill: string | undefined; edge: string | undefined }) {
  const step = () => stepOf(props.row.path);
  return (
    <div class={COLUMN_GAP2_CLASS}>
      <div class={SPECIMEN_CARD_CLASS}>
        <div class={SPECIMEN_HEAD_CLASS}>
          <span class={ui({ textStyle: "caption-emphasized" })}>Container padding</span>
          <span class={CODE_MUTED_CLASS}>{`p-${step()}`}</span>
        </div>
        <div
          data-spin-preview=""
          class={ui({
            overflow: "hidden",
            borderRadius: tokens.radius.sm,
            borderWidth: tokens.border.width,
            borderStyle: "dashed",
            borderColor: v("--specimen-edge", tokens.color.border_strong),
            backgroundColor: tokens.color.surface,
            padding: v("--specimen-padding", tokens.spacing[3]),
          })}
          style={{
            "--specimen-edge": props.edge ?? "",
            "--specimen-padding": `var(${props.row.variable})`,
          }}
        >
          <FillBlock fill={props.fill} wide={false} />
        </div>
      </div>
      <div class={SPECIMEN_CARD_CLASS}>
        <div class={SPECIMEN_HEAD_CLASS}>
          <span class={ui({ textStyle: "caption-emphasized" })}>Stack / row gap</span>
          <span class={CODE_MUTED_CLASS}>{`gap-${step()}`}</span>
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
            gap: v("--specimen-gap", tokens.spacing[2]),
          })}
          style={{ "--specimen-gap": `var(${props.row.variable})` }}
        >
          <For each={[0, 1, 2]}>{() => <FillBlock fill={props.fill} wide={true} />}</For>
        </div>
      </div>
    </div>
  );
}
