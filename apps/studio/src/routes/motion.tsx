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

/**
 * Motion — durations raced under one shared easing, easings raced over one
 * shared duration, and every easing editable on one chart. Dragging a
 * control point previews via the token's custom property and writes on release.
 */

import { cx, rem, ui, mul, v } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { button } from "spin/primitives";

// Chart geometry: unit square scaled to CHART units, plus a margin so a
// control point on an edge keeps its whole handle inside the SVG clip.
const CHART = 128;
const MARGIN = 12;
const MIN_PERIOD_MS = 50;
const HOLD_MS = 500;
const FALLBACK_MS = 400;

/** How each easing is told apart in the shared chart, by dash rather than hue. */
const DASH = ["", "4 3", "1 3", "6 3 1 3"];

// Chart inks arrive as runtime theme values; the wrapper sets them as
// custom properties and these classes read them through v().
const AXIS_LINE = ui({ stroke: v("--chart-axis", tokens.color.border) });
const GUIDE_LINE = ui({ stroke: v("--chart-guide", tokens.color.border_strong) });
const CURVE_LINE = ui({ stroke: v("--chart-curve", tokens.color.text) });
const ACTIVE_CURVE_LINE = ui({ stroke: v("--chart-ink", tokens.color.accent) });
const HANDLE_PAINT = ui({
  fill: v("--chart-surface", tokens.color.surface),
  stroke: v("--chart-ink", tokens.color.accent),
});
const PLAYHEAD_FILL = ui({ fill: v("--chart-ink", tokens.color.accent) });
const HANDLE_CURSOR = ui({ cursor: "grab" });

/** Clamped to the unit square: x is time, y is progress, both 0…1. */
function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n));
}

/** One lane of a race: its token path, the utility it runs, and its editor. */
interface Lane {
  path: string;
  utility: string;
  value: string;
  type: string;
  /** The token's custom property, painted on the preview surface while dragging. */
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

/** A stage: a lane per token, run by the motion-stage machine. Lane rows
 * are keyed by token path, never rebuilt on edit: the element projects
 * them out of Solid's tree, so a fresh object identity would replace
 * projected nodes. A lane's clock is its own custom property, not a
 * utility name a scanner must see. */
function Stage(props: {
  id: string;
  lanes: Lane[];
  /** The lane's own time, as the custom property that carries it. */
  durationOf: (lane: Lane) => string | undefined;
  /** The lane's own curve, as the custom property that carries it. */
  easingOf: (lane: Lane) => string | undefined;
  onEdit: (path: string, value: string) => boolean;
  /** Reports a value a lane's control proposes while dragged. */
  onPreview?: (path: string, value: string) => void;
  /** Reports a drag abandoned before it committed. */
  onCancel?: () => void;
  /** Returns the live proposed value for a path while the group is dragged. */
  shown?: (path: string, committed: string) => string;
}) {
  const bare = (name: string | undefined): string =>
    (name ?? "").replace(/^var\(/, "").replace(/\)$/, "");
  // Cache reuses the prior row object while every field matches (see above).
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
      {/* Keyed by path, not lane object — see the row cache above. */}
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
/** Every easing on one chart: dash distinguishes curves, the picked curve
 * wears the accent and carries draggable control points. */
function EasingChart(props: {
  lanes: Lane[];
  /** The colour the picked curve wears, and the playhead wears. */
  ink: string;
  /** The chart's own axes: the theme's hairline. */
  axis: string | undefined;
  /** The guide that carries the picked curve's handles. */
  guide: string | undefined;
  /** The ink the curves that are not picked wear. */
  curve: string | undefined;
  /** The page the handles are drawn on. */
  surface: string | undefined;
  onEdit: (path: string, value: string) => boolean;
  /** Playheads run the shared duration while the section loops. */
  running: boolean;
  /** The shared duration, in ms — how long a playhead takes to cross. */
  periodMs: number;
}) {
  const [selected, setSelected] = createSignal<string | undefined>(undefined);
  const active = () => {
    const chosen = props.lanes.find((lane) => lane.path === selected());
    // At rest the theme's default easing is selected, not whichever curve
    // sorts first: linear puts both handles on the diagonal and shows nothing.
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
    // Local pixels → viewBox units (the margin is in the box too) → 0…1.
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
    (event.currentTarget as Element).releasePointerCapture?.(event.pointerId);
    const moved = drag();
    setGrabbed(undefined);
    setDrag(undefined);
    clear?.();
    clear = undefined;
    if (moved !== undefined) {
      props.onEdit(moved.path, easingValue(moved.points));
    }
  };

  // A dot slides along each curve with linear TIME; the height it holds is
  // the progress, so an ease-out dot sprints and settles while linear walks.
  const [t, setT] = createSignal(0);
  createEffect(() => {
    if (!props.running) {
      setT(0);
      return;
    }
    const period = Math.max(MIN_PERIOD_MS, props.periodMs);
    const hold = HOLD_MS;
    const start = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const within = (now - start) % (period + hold);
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
          // Demo geometry, not a theme decision; capped to the panel.
          class={ui({
            width: rem(20),
            maxWidth: "full",
            aspectRatio: 1,
            flexShrink: 0,
            touchAction: "none",
            borderRadius: tokens.radius.md,
            borderWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            backgroundColor: tokens.color.surface_sunken,
          })}
          role="img"
          aria-label="every easing this theme declares, drawn on one chart; the selected curve carries draggable control points"
        >
          {/* The time and progress axes, so the corner each curve starts
              from and ends at has a line to be a corner of. */}
          <line
            x1="0"
            y1={CHART}
            x2={CHART}
            y2={CHART}
            class={AXIS_LINE}
            stroke-width="1"
          />
          <line x1="0" y1="0" x2="0" y2={CHART} class={AXIS_LINE} stroke-width="1" />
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
                    stroke-width={active()?.path === lane.path ? 3 : 2}
                    fill="none"
                  />
                )}
              </Show>
            )}
          </For>
          <Show when={activePoints()}>
            {(points) => (
              <>
                <line
                  x1="0"
                  y1={CHART}
                  x2={handleAt(points()[0], points()[1]).cx}
                  y2={handleAt(points()[0], points()[1]).cy}
                  class={GUIDE_LINE}
                  stroke-dasharray="3 3"
                  stroke-width="1"
                />
                <line
                  x1={CHART}
                  y1="0"
                  x2={handleAt(points()[2], points()[3]).cx}
                  y2={handleAt(points()[2], points()[3]).cy}
                  class={GUIDE_LINE}
                  stroke-dasharray="3 3"
                  stroke-width="1"
                />
                <circle
                  {...handleAt(points()[0], points()[1])}
                  r="6"
                  class={cx(HANDLE_CURSOR, HANDLE_PAINT)}
                  stroke-width="2"
                  onPointerDown={(event) => {
                    event.preventDefault();
                    setGrabbed(1);
                    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
                  }}
                  onPointerMove={moveHandle}
                  onPointerUp={releaseHandle}
                  onPointerCancel={releaseHandle}
                />
                <circle
                  {...handleAt(points()[2], points()[3])}
                  r="6"
                  class={cx(HANDLE_CURSOR, HANDLE_PAINT)}
                  stroke-width="2"
                  onPointerDown={(event) => {
                    event.preventDefault();
                    setGrabbed(2);
                    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
                  }}
                  onPointerMove={moveHandle}
                  onPointerUp={releaseHandle}
                  onPointerCancel={releaseHandle}
                />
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
                      r="4"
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
            minWidth: rem(14),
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
                      ui({
                        display: "flex",
                        width: "full",
                        minWidth: 0,
                        flexWrap: "wrap",
                        alignItems: "center",
                        justifyContent: "between",
                        gap: tokens.spacing[2],
                        borderRadius: tokens.radius.md,
                        borderWidth: tokens.border.width,
                        borderStyle: "solid",
                        borderColor: tokens.color.border,
                        paddingInline: tokens.spacing[2],
                        paddingBlock: tokens.spacing[2],
                      }),
                      active()?.path === lane.path
                        ? ui({
                            borderColor: tokens.color.accent,
                            backgroundColor: tokens.color.surface,
                          })
                        : ui({ borderColor: "transparent" }),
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
                      <svg width="20" height="8" aria-hidden="true">
                        <line
                          x1="0"
                          y1="4"
                          x2="20"
                          y2="4"
                          class={active()?.path === lane.path ? ACTIVE_CURVE_LINE : CURVE_LINE}
                          stroke-dasharray={DASH[index() % DASH.length]}
                          stroke-width="2"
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
                          {Math.round(bezierY(points(), 0.5) * 100)}% at t=0.5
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

/** Loop control: quiet ghost at rest, family paint while running. */
function LoopButton(props: {
  running: boolean;
  onToggle: () => void;
  label: string;
  /** The fill and the ink on it, while the race runs. */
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
              ui({
                borderRadius: tokens.radius.md,
                borderWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: "transparent",
                paddingInline: tokens.spacing[2],
                paddingBlock: tokens.spacing[1],
                textStyle: "caption",
              }),
              props.paint,
            )
          : cx(
              button({ tone: "ghost" }),
              ui({
                borderRadius: tokens.radius.md,
                borderWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: tokens.color.border,
                paddingInline: tokens.spacing[2],
                paddingBlock: tokens.spacing[1],
                textStyle: "caption",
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
  // Transition tokens carry duration+easing as one value; listed separately.
  const transitions = createMemo(() =>
    groupTokens(activeTree(), [["motion"]], activeMode()).filter(
      (row) => row.type === "transition",
    ),
  );
  const edit = (path: string, value: string) => editToken(path.split("."), value);
  // Theme colour values in the shown mode, read as values for the chart.
  const colour = (path: string): string | undefined => tokenValue(activeTree(), activeMode(), path);

  const [easingLoop, setEasingLoop] = createSignal(false);

  // Every duration races under one shared easing, and every easing over one
  // shared duration: a lane that set both would compare nothing.
  const preferredDuration = () => {
    const rows = durations.rows();
    return rows.find((row) => row.path.endsWith(".base")) ?? rows[0];
  };
  // Shared curve: the theme's standard easing, else its first.
  const sharedEasing = () => {
    const rows = easings();
    return rows.find((row) => row.path.endsWith(".standard")) ?? rows[0];
  };
  /** The shared duration in ms: the race's unit, and the playhead's period. */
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
              class={ui({
                minWidth: 0,
                borderRadius: tokens.radius.md,
                borderWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: tokens.color.border,
                backgroundColor: tokens.color.surface_sunken,
                padding: tokens.spacing[3],
              })}
            >
              <EasingChart
                lanes={lanesFor(easings(), easingUtility, true)}
                ink={colour("color.accent") ?? "currentColor"}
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
