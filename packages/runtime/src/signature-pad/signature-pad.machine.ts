import {
  attrParsers,
  coerceAttrValue,
  type ApiOf,
  ariaDisabled,
  ariaRoleDescription,
  type ComponentDef,
  dataAttr,
  defineComponent,
  focuser,
  isRecord,
  type ViewFor,
  type DragDelta,
  type DragPress,
} from "../runtime/index.ts";
import { signaturePadMachine } from "./signature-pad.fsm.ts";

export { signaturePadMachine } from "./signature-pad.fsm.ts";
import {
  isEmpty,
  isInteractive,
  type SignaturePadArgs,
  type SignaturePadContext,
  type SignaturePadState,
  type SignaturePoint,
  tuningOf,
} from "./signature-pad.state.ts";
import type { SignaturePadEvents } from "./signature-pad.events.ts";
import type { SignaturePadDrawDetails } from "./signature-pad.events.ts";

export type { SignaturePadDrawDetails };

export interface SegmentSlotProps {
  readonly path: string;
}

type ScopeLike = ViewFor<
  SignaturePadContext,
  SignaturePadEvents,
  SignaturePadState
>;

const FALLBACK_PRESSURE = 0.5;
const DEFAULT_FILL = "currentColor";
const PAD_LABEL = "signature pad";

const controlPoint = (
  scope: ScopeLike,
  clientX: number,
  clientY: number,
): SignaturePoint | null => {
  if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return null;
  const rect = scope.measure("control");
  if (rect === null) return null;
  return {
    x: clientX - rect.left,
    y: clientY - rect.top,
    pressure: FALLBACK_PRESSURE,
  };
};

const isClosestable = (
  value: unknown,
): value is { closest(selector: string): unknown } => {
  if (typeof value !== "object" || value === null || !("closest" in value)) {
    return false;
  }
  const closest: unknown = value.closest;
  return typeof closest === "function";
};

/** Clear-trigger presses never start a stroke; the target may be a stub. */
const insideClearTrigger = (target: EventTarget | null): boolean => {
  try {
    if (!isClosestable(target)) return false;
    return target.closest("[data-part=clear-trigger]") !== null;
  } catch {
    return false;
  }
};

/** Slot `{ path }` → path; anything else is "", never a throw. */
const segmentPathOf = (arg: unknown): string => {
  if (!isRecord(arg)) return "";
  const path: unknown = arg["path"];
  return typeof path === "string" ? path : "";
};

const textOf = (arg: unknown): string => typeof arg === "string" ? arg : "";

const drawingFill = (drawing: unknown): string => {
  if (!isRecord(drawing)) return DEFAULT_FILL;
  const fill: unknown = drawing["fill"];
  return typeof fill === "string" && fill.length > 0 ? fill : DEFAULT_FILL;
};

const escapeAttr = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const overlayStyle = (fill: string) => ({
  position: "absolute",
  top: 0,
  left: 0,
  width: "100%",
  height: "100%",
  pointerEvents: "none",
  fill,
});

export const def = {
  name: "signature-pad",
  elementProps: {
    defaultReadOnly: attrParsers.bool,
    dir: coerceAttrValue,
    disabled: attrParsers.bool,
    drawing: coerceAttrValue,
    paths: coerceAttrValue,
    readOnly: attrParsers.bool,
  },
  machine: (args: SignaturePadArgs, authored) =>
    signaturePadMachine(args, authored),
  start: "idle",
  reconcile: ({ context, send }) => {
    // Tuning merges through SET_TUNING, one assign.
    const patch = tuningOf(context.drawing);
    const keys = [
      "size",
      "thinning",
      "smoothing",
      "streamline",
      "simulatePressure",
    ] as const;
    const stale = keys.some((key) =>
      patch[key] !== undefined && context.tuning[key] !== patch[key]
    );
    if (stale) {
      send({ type: "SET_TUNING", tuning: patch });
      return true;
    }
    return false;
  },
  parts: {
    root: {
      attrs: (scope) => ({
        dir: scope.context.dir,
        "data-disabled": dataAttr(scope.context.disabled),
      }),
    },
    label: {
      attrs: (scope) => ({
        dir: scope.context.dir,
        "data-disabled": dataAttr(scope.context.disabled),
        for: scope.id("hiddenInput"),
        onClick: (event: MouseEvent): void => {
          if (!isInteractive(scope.context)) return;
          if (event.defaultPrevented) return;
          focuser(scope.id)("control");
        },
      }),
    },
    control: {
      variants: (scope: ScopeLike) => ({
        disabled: scope.context.disabled === true,
      }),
      attrs: (scope) => {
        const ctx = scope.context;
        const disabled = scope.context.disabled;
        return {
          id: scope.id("control"),
          role: "application",
          ...ariaRoleDescription(PAD_LABEL),
          "aria-label": PAD_LABEL,
          ...ariaDisabled(disabled ? "true" : undefined),
          tabindex: disabled ? undefined : "0",
          "data-disabled": dataAttr(disabled),
          style: {
            position: "relative",
            touchAction: "none",
            userSelect: "none",
          },
          "use:drag": {
            enabled: isInteractive(ctx),
            preventDefault: false,
            cancelOnEscape: false,
            onStart: (press: DragPress): void => {
              if (insideClearTrigger(press.target)) return;
              if (
                press.metaKey === true || press.ctrlKey === true || press.altKey
              ) return;
              const point = controlPoint(scope, press.x, press.y);
              if (point === null) return;
              scope.send({
                type: "POINTER_DOWN",
                point,
                pressure: press.pressure,
              });
            },
            onMove: (delta: DragDelta): void => {
              if (scope.state !== "drawing") return;
              const point = controlPoint(scope, delta.x, delta.y);
              if (point === null) return;
              scope.send({
                type: "POINTER_MOVE",
                point,
                pressure: delta.pressure,
              });
            },
            onEnd: (): void => {
              // A stroke always lands, even if disabled mid-drag.
              if (scope.state !== "drawing") return;
              scope.send({ type: "POINTER_UP" });
            },
          },
        };
      },
    },
    segment: {
      attrs: (scope: ScopeLike) => ({
        style: overlayStyle(drawingFill(scope.context.drawing)),
      }),
    },
    preview: {
      attrs: (scope: ScopeLike) => {
        // Unmeasurable box: no viewBox mapping, strokes replay raw.
        const rect = scope.measure("control");
        return {
          style: overlayStyle(drawingFill(scope.context.drawing)),
          ...(rect !== null && rect.width > 0 && rect.height > 0
            ? {
              viewBox: `0 0 ${rect.width} ${rect.height}`,
              preserveAspectRatio: "xMidYMid meet",
            }
            : {}),
        };
      },
    },
    segmentPath: {
      attrs: (_scope, _arg: unknown) => ({
        d: segmentPathOf(_arg),
      }),
    },
    guide: {
      attrs: (scope) => ({
        dir: scope.context.dir,
        "data-disabled": dataAttr(scope.context.disabled),
      }),
    },
    clearTrigger: {
      id: "clear-trigger",
      attrs: (scope: ScopeLike, arg: unknown) => {
        const label = textOf(arg);
        const ctx = scope.context;
        const disabled = scope.context.disabled;
        return {
          type: "button",
          "aria-label": label,
          "data-disabled": dataAttr(disabled),
          "data-hidden": dataAttr(
            (ctx.paths ?? []).length === 0 || scope.state === "drawing",
          ),
          disabled: disabled ? true : undefined,
          onClick: (event?: MouseEvent): void => {
            if (event?.defaultPrevented) return;
            if (!isInteractive(ctx)) return;
            if (scope.state === "drawing") return;
            scope.send({ type: "CLEAR" });
          },
        };
      },
    },
    hiddenInput: {
      id: "hidden-input",
      attrs: (scope: ScopeLike, arg: unknown) => {
        const name = textOf(arg);
        const ctx = scope.context;
        return {
          type: "text",
          hidden: true,
          disabled: scope.context.disabled ? true : undefined,
          readonly: true,
          name: name.length > 0 ? name : undefined,
          value: (ctx.paths ?? []).join("\n"),
        };
      },
    },
  },
  commands: {
    clear: { event: () => ({ type: "CLEAR" }) },
  },
  readers: {
    empty: { read: (context: SignaturePadContext) => isEmpty(context) },
    drawing: { read: (_context, state) => state === "drawing" },
    currentPath: {
      read: (context: SignaturePadContext) => context.currentPath,
    },
    paths: { read: (context: SignaturePadContext) => [...context.paths] },
    disabled: { read: (context) => context.disabled === true },
  },
  methods: {
    getDataUrl: {
      call: (context: SignaturePadContext) => {
        const paths = (context.paths ?? [])
          .map((d) => `<path d="${escapeAttr(d)}"/>`)
          .join("");
        const svg =
          `<svg xmlns="http://www.w3.org/2000/svg" fill="${escapeAttr(drawingFill(context.drawing))}">${paths}</svg>`;
        return Promise.resolve(`data:image/svg+xml,${encodeURIComponent(svg)}`);
      },
    },
  },
  events: {
    draw: {
      prop: "onDraw",
      watch: () => [],
      detail: () => ({ paths: [], currentPath: null }),
      // Every stroke event reports, even without a landed path.
      select: (event, _before, after: SignaturePadContext) =>
        event.type === "POINTER_DOWN" ||
          event.type === "POINTER_MOVE" ||
          event.type === "POINTER_UP" ||
          event.type === "CLEAR"
          ? {
            paths: [...after.paths],
            currentPath: after.currentPath,
          }
          : null,
    },
    "draw-end": {
      prop: "onDrawEnd",
      watch: () => [],
      detail: () => ({ paths: [], currentPath: null }),
      select: (event, _before, after: SignaturePadContext) =>
        event.type === "POINTER_UP" || event.type === "CLEAR"
          ? {
            paths: [...after.paths],
            currentPath: after.currentPath,
          }
          : null,
    },
  },
} satisfies ComponentDef<
  SignaturePadContext,
  SignaturePadEvents,
  Record<string, unknown>,
  SignaturePadArgs,
  SignaturePadState
>;

export type SignaturePadApi = ApiOf<typeof def>;
/** Signature pad for drawing signatures on a canvas. Includes root, label, control, segment, preview, guide, clear trigger and hidden input. */
export const signaturePad = defineComponent(def);
