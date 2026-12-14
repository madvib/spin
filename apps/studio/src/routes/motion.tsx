import { createEffect, createMemo, createSignal, For, onCleanup, Show } from "solid-js";
import { withShares } from "../../spin/machines/motion-stage/motion-stage.state.ts";
import type { MotionLane } from "../../spin/machines/motion-stage/motion-stage.state.ts";
import ValueInput from "../components/demos/ValueInput.tsx";
import LinkToggle from "../components/demos/LinkToggle.tsx";
import { ConcernPage, Frame, Section, TokenLine } from "../components/Concern.tsx";
import {
  bezierY,
  durationMs,
  easingControlPoints,
  easingUtility,
  easingValue,
} from "../lib/motion.ts";
import { durationUtility, tokenValue } from "../lib/overview.ts";
import { groupTokens } from "../lib/tokens.ts";
import type { TokenRow } from "../lib/tokens.ts";
import { activeMode, activeTree } from "../lib/store.ts";
import { editToken } from "../lib/editing.ts";
import { createLockstep } from "../lib/lockstep.ts";
import { paintPreview } from "../lib/preview.ts";

import { cx, rem, ui, mul, v } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { button } from "spin/primitives";

/** Durations raced under one shared easing; easings over one shared duration. */
const CHART = 128;
const MARGIN = 12;
const MIN_PERIOD_MS = 50;
const HOLD_MS = 500;
const FALLBACK_MS = 400;
const CHART_WIDTH = rem(20);
const LIST_MIN_WIDTH = rem(14);
const STROKE_HAIRLINE = 1;
const STROKE_CURVE = 2;
const STROKE_ACTIVE = 3;
const HANDLE_RADIUS = 6;
const PLAYHEAD_RADIUS = 4;
const GUIDE_DASH = "3 3";
const LEGEND_WIDTH = 20;
const LEGEND_HEIGHT = 8;
const MIDPOINT = 0.5;

// Dash, not hue, tells easings apart in the shared chart.
const DASH = ["", "4 3", "1 3", "6 3 1 3"];

const PANEL = ui({
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
});
const AXIS_LINE = ui({ stroke: v("--chart-axis", tokens.color.border) });
const GUIDE_LINE = ui({ stroke: v("--chart-guide", tokens.color.border_strong) });
const CURVE_LINE = ui({ stroke: v("--chart-curve", tokens.color.text) });
const ACTIVE_CURVE_LINE = ui({ stroke: v("--chart-ink", tokens.color.accent) });
const HANDLE_PAINT = ui({
  fill: v("--chart-surface", tokens.color.surface),
  stroke: v("--chart-ink", tokens.color.accent),
  cursor: "grab",
});
const PLAYHEAD_FILL = ui({ fill: v("--chart-ink", tokens.color.accent) });
const LANE_ROW = ui({
  display: "flex",
  width: "full",
  minWidth: 0,
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "between",
  gap: tokens.spacing[2],
  paddingInline: tokens.spacing[2],
  paddingBlock: tokens.spacing[2],
});
const LANE_ACTIVE = ui({
  borderColor: tokens.color.accent,
  backgroundColor: tokens.color.surface,
});
const LANE_IDLE = ui({ borderColor: "transparent" });
const LOOP_SHELL = ui({
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  paddingInline: tokens.spacing[2],
  paddingBlock: tokens.spacing[1],
  textStyle: "caption",
});

/** Clamped to the unit square: x is time, y is progress, both 0…1. */
function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n));
}

interface Lane {
  path: string;
  utility: string;
  value: string;
  type: string;
  variable: string;
  points?: [number, number, number, number];
}

function lanesFor(
  rows: readonly TokenRow[],
  utility: (path: string) => string,
  withCurve: boolean,
): Lane[] {
  return rows.map((row) => ({
    path: row.path,
    utility: utility(row.path),
    value: row.value,
    type: row.type,
    variable: row.variable,
    points: withCurve ? easingControlPoints(row.value) : undefined,
  }));
}

// Lane rows keep object identity across edits: the stage element projects
// them out of Solid's tree, so a fresh identity would replace nodes.
function Stage(props: {
  id: string;
  lanes: Lane[];
  durationOf: (lane: Lane) => string | undefined;
  easingOf: (lane: Lane) => string | undefined;
  onEdit: (path: string, value: string) => boolean;
  onPreview?: (path: string, value: string) => void;
  onCancel?: () => void;
  shown?: (path: string, committed: string) => string;
}) {
  const bare = (name: string | undefined): string =>
    (name ?? "").replace(/^var\(/, "").replace(/\)$/, "");
  const rowCache = new Map<string, Lane>();
  const stableLanes = (lanes: readonly Lane[]): readonly Lane[] => {
    const next: Lane[] = [];
    const seen = new Set<string>();
    for (const lane of lanes) {
      seen.add(lane.path);
      const prev = rowCache.get(lane.path);
      const same =
        prev !== undefined &&
        prev.utility === lane.utility &&
        prev.value === lane.value &&
        prev.type === lane.type &&
        prev.variable === lane.variable &&
        ((prev.points === undefined && lane.points === undefined) ||
          (prev.points !== undefined &&
            lane.points !== undefined &&
            prev.points.every((n, i) => n === lane.points?.[i])));
      if (same) {
        next.push(prev);
      } else {
        rowCache.set(lane.path, lane);
        next.push(lane);
      }
    }
    for (const key of [...rowCache.keys()]) {
      if (!seen.has(key)) rowCache.delete(key);
    }
    return next;
  };
  const motionLanes = (): MotionLane[] =>
    withShares(
      stableLanes(props.lanes).map((lane, index) => ({
        id: `${props.id}-${index}`,
        path: lane.path,
        utility: lane.utility,
        value: lane.value,
        durationMs: durationMs(lane.value) ?? 1,
        variable: lane.variable,
        durationVar: bare(props.durationOf(lane) ?? lane.variable),
        easingVar: bare(props.easingOf(lane) ?? lane.variable),
      })),
    );
  return (
    <studio-motion-stage prop:lanes={motionLanes()}>
      <For each={props.lanes.map((lane) => lane.path)}>
        {(path, index) => {
          const lane = () => props.lanes.find((row) => row.path === path) ?? props.lanes[index()]!;
          return (
            <div slot={`${props.id}-${index()}`}>
              <ValueInput
                value={lane().value}
                type={lane().type}
                onCommit={(value) => props.onEdit(lane().path, value)}
                group={props.lanes.map((other) => other.value)}
                variable={lane().variable}
                label={lane().path}
                onPreview={
                  props.onPreview === undefined
                    ? undefined
                    : (value) => props.onPreview?.(lane().path, value)
                }
                onCancel={props.onCancel}
                proposed={props.shown?.(lane().path, lane().value)}
              />
            </div>
          );
        }}
      </For>
    </studio-motion-stage>
  );
}
function EasingChart(props: {
  lanes: Lane[];
  ink: string | undefined;
  axis: string | undefined;
  guide: string | undefined;
  curve: string | undefined;
  surface: string | undefined;
  onEdit: (path: string, value: string) => boolean;
  running: boolean;
  periodMs: number;
}) {
  const [selected, setSelected] = createSignal<string | undefined>(undefined);
  const active = () => {
    const chosen = props.lanes.find((lane) => lane.path === selected());
    // Default to the standard easing: linear's handles sit on the diagonal.
    return (
      chosen ??
      props.lanes.find((lane) => lane.utility.endsWith("standard")) ??
      props.lanes.find((lane) => lane.points !== undefined)
    );
  };
  const [drag, setDrag] = createSignal<
    { path: string; points: [number, number, number, number] } | undefined
  >(undefined);
  const [grabbed, setGrabbed] = createSignal<1 | 2 | undefined>(undefined);
  /** A lane's points as they stand: mid-drag, the dragged curve's proposal. */
  const pointsOf = (lane: Lane): [number, number, number, number] | undefined => {
    const current = drag();
    return current?.path === lane.path ? current.points : lane.points;
  };
  const activePoints = () => {
    const lane = active();
    return lane === undefined ? undefined : pointsOf(lane);
  };

  let svg: SVGSVGElement | undefined;
  let clear: (() => void) | undefined;
  onCleanup(() => clear?.());

  const moveHandle = (event: PointerEvent) => {
    const which = grabbed();
    const lane = active();
    if (which === undefined || lane === undefined || lane.points === undefined) {
      return;
    }
    const rect = svg?.getBoundingClientRect();
    if (rect === undefined || rect.width <= 0 || rect.height <= 0) return;
    const span = CHART + 2 * MARGIN;
    const vx = ((event.clientX - rect.left) / rect.width) * span - MARGIN;
    const vy = ((event.clientY - rect.top) / rect.height) * span - MARGIN;
    const x = clamp01(vx / CHART);
    const y = clamp01((CHART - vy) / CHART);
    const next: [number, number, number, number] = [...lane.points];
    if (which === 1) {
      next[0] = x;
      next[1] = y;
    } else {
      next[2] = x;
      next[3] = y;
    }
    setDrag({ path: lane.path, points: next });
    clear?.();
    clear = paintPreview({ [lane.variable]: easingValue(next) });
  };

  const releaseHandle = (event: PointerEvent) => {
    if (event.currentTarget instanceof Element) {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    }
    const moved = drag();
    setGrabbed(undefined);
    setDrag(undefined);
    clear?.();
    clear = undefined;
    if (moved !== undefined) {
      props.onEdit(moved.path, easingValue(moved.points));
    }
  };

  // Playhead x is linear time; y is the eased progress at that time.
  const [t, setT] = createSignal(0);
  createEffect(() => {
    if (!props.running) {
      setT(0);
      return;
    }
    const period = Math.max(MIN_PERIOD_MS, props.periodMs);
    const start = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const within = (now - start) % (period + HOLD_MS);
      setT(Math.min(1, within / period));
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    onCleanup(() => cancelAnimationFrame(raf));
  });

  const at = (x: number, y: number) => `${x * CHART} ${CHART - y * CHART}`;
  const handleAt = (x: number, y: number) => ({
    cx: x * CHART,
    cy: CHART - y * CHART,
  });
  const guideLine = (x1: number, y1: number, x: number, y: number) => (
    <line
      x1={x1}
      y1={y1}
      x2={handleAt(x, y).cx}
      y2={handleAt(x, y).cy}
      class={GUIDE_LINE}
      stroke-dasharray={GUIDE_DASH}
      stroke-width={STROKE_HAIRLINE}
    />
  );
  const grabHandle = (which: 1 | 2) => (event: PointerEvent) => {
    event.preventDefault();
    setGrabbed(which);
    if (event.currentTarget instanceof Element) {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }
  };
  const handleCircle = (which: 1 | 2, x: number, y: number) => (
    <circle
      {...handleAt(x, y)}
      r={HANDLE_RADIUS}
      class={HANDLE_PAINT}
      stroke-width={STROKE_CURVE}
      onPointerDown={grabHandle(which)}
      onPointerMove={moveHandle}
      onPointerUp={releaseHandle}
      onPointerCancel={releaseHandle}
    />
  );

  return (
    <div
      class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}
      style={{
        "--chart-axis": props.axis,
        "--chart-guide": props.guide,
        "--chart-curve": props.curve,
        "--chart-ink": props.ink,
        "--chart-surface": props.surface,
      }}
    >
      <div
        class={ui({
          display: "flex",
          flexWrap: "wrap",
          alignItems: "start",
          gap: tokens.spacing[4],
        })}
      >
        <svg
          ref={svg}
          viewBox={`${-MARGIN} ${-MARGIN} ${CHART + 2 * MARGIN} ${CHART + 2 * MARGIN}`}
          class={cx(
            PANEL,
            ui({
              width: CHART_WIDTH,
              maxWidth: "full",
              aspectRatio: 1,
              flexShrink: 0,
              touchAction: "none",
              backgroundColor: tokens.color.surface_sunken,
            }),
          )}
          role="img"
          aria-label="every easing this theme declares, drawn on one chart; the selected curve carries draggable control points"
        >
          <line
            x1={0}
            y1={CHART}
            x2={CHART}
            y2={CHART}
            class={AXIS_LINE}
            stroke-width={STROKE_HAIRLINE}
          />
          <line
            x1={0}
            y1={0}
            x2={0}
            y2={CHART}
            class={AXIS_LINE}
            stroke-width={STROKE_HAIRLINE}
          />
          <For each={props.lanes}>
            {(lane, index) => (
              <Show when={pointsOf(lane)}>
                {(points) => (
                  <path
                    d={`M ${at(0, 0)} C ${at(points()[0], points()[1])} ${at(
                      points()[2],
                      points()[3],
                    )} ${at(1, 1)}`}
                    class={active()?.path === lane.path ? ACTIVE_CURVE_LINE : CURVE_LINE}
                    stroke-dasharray={DASH[index() % DASH.length]}
                    stroke-width={
                      active()?.path === lane.path ? STROKE_ACTIVE : STROKE_CURVE
                    }
                    fill="none"
                  />
                )}
              </Show>
            )}
          </For>
          <Show when={activePoints()}>
            {(points) => (
                <>
                  {guideLine(0, CHART, points()[0], points()[1])}
                  {guideLine(CHART, 0, points()[2], points()[3])}
                  {handleCircle(1, points()[0], points()[1])}
                  {handleCircle(2, points()[2], points()[3])}
                </>
            )}
          </Show>
          <Show when={props.running}>
            <For each={props.lanes}>
              {(lane) => (
                <Show when={pointsOf(lane)}>
                  {(points) => (
                    <circle
                      cx={t() * CHART}
                      cy={CHART - bezierY(points(), t()) * CHART}
                      r={PLAYHEAD_RADIUS}
                      class={PLAYHEAD_FILL}
                    />
                  )}
                </Show>
              )}
            </For>
          </Show>
        </svg>
        <ul
          class={ui({
            display: "flex",
            flex: 1,
            flexDirection: "column",
            gap: tokens.spacing[1],
            minWidth: LIST_MIN_WIDTH,
          })}
        >
          <For each={props.lanes}>
            {(lane, index) => (
              <li class={ui({ minWidth: 0 })}>
                <button
                  type="button"
                  class={cx(
                    button({ tone: "bare" }),
                    ui({ width: "full", minWidth: 0, textAlign: "left" }),
                  )}
                  aria-pressed={active()?.path === lane.path}
                  onClick={() => setSelected(lane.path)}
                >
                  <span
                    class={cx(
                      PANEL,
                      LANE_ROW,
                      active()?.path === lane.path ? LANE_ACTIVE : LANE_IDLE,
                    )}
                  >
                    <span
                      class={ui({
                        display: "flex",
                        alignItems: "center",
                        gap: tokens.spacing[2],
                        minWidth: 0,
                        flexWrap: "wrap",
                      })}
                    >
                      <svg width={LEGEND_WIDTH} height={LEGEND_HEIGHT} aria-hidden="true">
                        <line
                          x1={0}
                          y1={LEGEND_HEIGHT / 2}
                          x2={LEGEND_WIDTH}
                          y2={LEGEND_HEIGHT / 2}
                          class={active()?.path === lane.path ? ACTIVE_CURVE_LINE : CURVE_LINE}
                          stroke-dasharray={DASH[index() % DASH.length]}
                          stroke-width={STROKE_CURVE}
                        />
                      </svg>
                      <span class={ui({ textStyle: "code" })}>{lane.path.split(".").pop()}</span>
                      <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
                        {lane.utility}
                      </span>
                    </span>
                    <Show when={lane.points}>
                      {(points) => (
                        <span
                          class={ui({
                            textStyle: "code",
                            color: tokens.color.text_muted,
                            fontVariantNumeric: "tabular-nums",
                          })}
                        >
                          {Math.round(bezierY(points(), MIDPOINT) * 100)}% at t={MIDPOINT}
                        </span>
                      )}
                    </Show>
                  </span>
                </button>
              </li>
            )}
          </For>
        </ul>
      </div>
    </div>
  );
}

function LoopButton(props: {
  running: boolean;
  onToggle: () => void;
  label: string;
  paint: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={props.running}
      class={
        props.running
          ? cx(
              button({ tone: "bare" }),
              LOOP_SHELL,
              ui({ borderColor: "transparent" }),
              props.paint,
            )
          : cx(
              button({ tone: "ghost" }),
              LOOP_SHELL,
              ui({
                borderColor: tokens.color.border,
                minHeight: 0,
                color: tokens.color.text_muted,
              }),
            )
      }
      onClick={props.onToggle}
    >
      {props.running ? "stop" : props.label}
    </button>
  );
}

export default function MotionPage() {
  const durations = createLockstep(
    () => groupTokens(activeTree(), [["motion", "duration"]], activeMode()),
    "motion.duration",
  );
  const easings = createMemo(() => groupTokens(activeTree(), [["motion", "easing"]], activeMode()));
  const transitions = createMemo(() =>
    groupTokens(activeTree(), [["motion"]], activeMode()).filter(
      (row) => row.type === "transition",
    ),
  );
  const edit = (path: string, value: string) => editToken(path.split("."), value);
  const colour = (path: string): string | undefined => tokenValue(activeTree(), activeMode(), path);

  const [easingLoop, setEasingLoop] = createSignal(false);

  // A lane that set both duration and easing would compare nothing.
  const preferredDuration = () => {
    const rows = durations.rows();
    return rows.find((row) => row.path.endsWith(".base")) ?? rows[0];
  };
  const sharedEasing = () => {
    const rows = easings();
    return rows.find((row) => row.path.endsWith(".standard")) ?? rows[0];
  };
  const anchorMs = () => {
    const preferred = preferredDuration();
    return (preferred === undefined ? undefined : durationMs(preferred.value)) ?? FALLBACK_MS;
  };

  return (
    <ConcernPage title="Motion">
      <Section
        title="Durations"
        fact={`${durations.rows().length} steps`}
        info="Every duration raced under a shared easing curve; linked steps scale proportionally."
        aside={
          <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
            <LinkToggle group="motion.duration" ratio={durations.activeRatio()} />
          </div>
        }
      >
        <Show
          when={durations.rows().length > 0}
          fallback={
            <p class={ui({ color: tokens.color.text_muted })}>
              This theme declares no durations yet.
            </p>
          }
        >
          <Frame>
            <Stage
              id="durations"
              lanes={lanesFor(durations.rows(), durationUtility, false)}
              durationOf={(lane) => lane.variable}
              easingOf={() => sharedEasing()?.variable}
              onEdit={(path, value) => durations.commit(path, value)}
              onPreview={(path, value) => durations.preview(path, value)}
              onCancel={durations.abandon}
              shown={durations.shown}
            />
          </Frame>
        </Show>
      </Section>

      <Section
        title="Easings"
        fact={`${easings().length} curves`}
        tone="accent"
        info="Select a curve to drag its cubic-bezier control points on the chart, or race all curves over a shared duration."
        aside={
          <LoopButton
            running={easingLoop()}
            onToggle={() => setEasingLoop(!easingLoop())}
            label="loop all"
            paint={ui({ backgroundColor: tokens.color.accent, color: tokens.color.on_accent })}
          />
        }
      >
        <Show
          when={easings().length > 0}
          fallback={
            <p class={ui({ color: tokens.color.text_muted })}>
              This theme declares no easings yet.
            </p>
          }
        >
          <Frame
            class={ui({
              display: "flex",
              flexDirection: "column",
              gap: tokens.spacing[4],
              minWidth: 0,
            })}
          >
            <div
              class={cx(
                PANEL,
                ui({
                  minWidth: 0,
                  backgroundColor: tokens.color.surface_sunken,
                  padding: tokens.spacing[3],
                }),
              )}
            >
              <EasingChart
                lanes={lanesFor(easings(), easingUtility, true)}
                ink={colour("color.accent")}
                axis={colour("color.border")}
                guide={colour("color.border-strong")}
                curve={colour("color.text")}
                surface={colour("color.surface")}
                onEdit={edit}
                running={easingLoop()}
                periodMs={anchorMs()}
              />
            </div>
            <Stage
              id="easings"
              lanes={lanesFor(easings(), easingUtility, false)}
              durationOf={() => preferredDuration()?.variable}
              easingOf={(lane) => lane.variable}
              onEdit={edit}
            />
          </Frame>
        </Show>
      </Section>

      <Section
        title="Transitions"
        fact={`${transitions().length} pairs`}
        info="Composite transition tokens combining a duration, an easing curve, and a CSS property."
      >
        <Show
          when={transitions().length > 0}
          fallback={
            <p class={ui({ color: tokens.color.text_muted })}>
              This theme declares no transitions yet.
            </p>
          }
        >
          <Frame class={ui({ padding: tokens.spacing[3] })}>
            <ul class={ui({ textStyle: "body", marginBlockStart: 0, marginBlockEnd: tokens.spacing[4], listStyleType: "disc", paddingInlineStart: mul(tokens.spacing[4], 1.5) })}>
              <For each={transitions()}>
                {(row) => (
                  <TokenLine
                    path={row.path}
                    editor={
                      <ValueInput
                        value={row.value}
                        type={row.type}
                        onCommit={(value) => edit(row.path, value)}
                        variable={row.variable}
                        label={row.path}
                      />
                    }
                  />
                )}
              </For>
            </ul>
          </Frame>
        </Show>
      </Section>
    </ConcernPage>
  );
}
