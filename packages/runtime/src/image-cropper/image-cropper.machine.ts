import {
  attrParsers,
  coerceAttrValue,
  type ApiOf,
  ariaBusy,
  ariaDescription,
  ariaHidden,
  ariaRoleDescription,
  type ComponentDef,
  dataAttr,
  defineComponent,
  isComposing,
  isRecord,
  sliderThumb,
  type ViewFor,
  type DragDelta,
  type DragPress,
} from "../runtime/index.ts";
import { imageCropperMachine } from "./image-cropper.fsm.ts";

export { imageCropperMachine } from "./image-cropper.fsm.ts";
import {
  type CropHandle,
  type CropPoint,
  type CropRect,
  type ImageCropperArgs,
  type ImageCropperContext,
  type ImageCropperState,
  isGesturing,
  roundedCrop,
} from "./image-cropper.state.ts";
import type { ImageCropperEvents } from "./image-cropper.events.ts";

/** Crop geometry rides the bags' style objects; measurement arrives as events. */

export interface HandleSlotProps {
  readonly position: CropHandle;
}

export interface GridSlotProps {
  readonly axis: "horizontal" | "vertical";
}

export interface ImageCropperCropChange {
  readonly crop: CropRect;
}

export interface ImageCropperZoomChange {
  readonly zoom: number;
}

export interface ImageCropperRotationChange {
  readonly rotation: number;
}

export interface ImageCropperFlipChange {
  readonly horizontal: boolean;
  readonly vertical: boolean;
}

type ScopeLike = ViewFor<
  ImageCropperContext,
  ImageCropperEvents,
  ImageCropperState
>;
/** Numbers pass, numeric strings parse, everything else absent. */
const countOf = (raw: unknown): number | null => {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  if (typeof raw === "string" && raw.trim().length > 0) {
    const n = Number(raw.trim());
    return Number.isFinite(n) ? n : null;
  }
  return null;
};

const HANDLES: readonly CropHandle[] = [
  "nw",
  "n",
  "ne",
  "e",
  "se",
  "s",
  "sw",
  "w",
];

/** Edges pull along their axis, corners along their diagonal. */
const HANDLE_CURSOR: Record<CropHandle, string> = {
  nw: "nwse-resize",
  n: "ns-resize",
  ne: "nesw-resize",
  e: "ew-resize",
  se: "nwse-resize",
  s: "ns-resize",
  sw: "nesw-resize",
  w: "ew-resize",
};

/** The edge point each grip centers on, as selection-relative offsets. */
const HANDLE_OFFSET: Record<CropHandle, { left: string; top: string }> = {
  nw: { left: "0%", top: "0%" },
  n: { left: "50%", top: "0%" },
  ne: { left: "100%", top: "0%" },
  e: { left: "100%", top: "50%" },
  se: { left: "100%", top: "100%" },
  s: { left: "50%", top: "100%" },
  sw: { left: "0%", top: "100%" },
  w: { left: "0%", top: "50%" },
};

/** Pointer point relative to the viewport node, measured through the framework. */
const viewportPoint = (
  scope: ScopeLike,
  clientX: number,
  clientY: number,
): CropPoint | null => {
  const rect = scope.measure("viewport");
  if (!isRecord(rect)) return null;
  const left: unknown = rect["left"];
  const top: unknown = rect["top"];
  if (typeof left !== "number" || typeof top !== "number") return null;
  return { x: clientX - left, y: clientY - top };
};

/** A press inside the selection belongs to the drag, not the pan. */
const insideSelection = (
  scope: ScopeLike,
  target: EventTarget | null,
): boolean => {
  if (typeof Element === "undefined" || !(target instanceof Element)) {
    return false;
  }
  if (target.id === scope.id("selection")) return true;
  if (typeof target.closest !== "function") return false;
  try {
    return target.closest(`[id="${scope.id("selection")}"]`) !== null;
  } catch {
    return false;
  }
};

const isHandle = (raw: unknown): raw is CropHandle =>
  typeof raw === "string" && (HANDLES as readonly string[]).includes(raw);


/** Positive finite dimensions only; the constructor may not exist, so read the shape. */
const naturalSizeOf = (
  target: EventTarget | null,
): { width: number; height: number } | null => {
  if (!isRecord(target)) return null;
  const width: unknown = target["naturalWidth"];
  const height: unknown = target["naturalHeight"];
  if (
    typeof width !== "number" || typeof height !== "number" ||
    !Number.isFinite(width) || !Number.isFinite(height) ||
    width <= 0 || height <= 0
  ) {
    return null;
  }
  return { width, height };
};

const toHandle = (
  raw: unknown,
): CropHandle | null => (isHandle(raw) ? raw : null);

/** A handle slot arg: the recipe's `{ position: row }` or a bare handle
 * name; anything else is the southeast handle. */
const handleOf = (arg: unknown): HandleSlotProps => {
  const direct = toHandle(arg);
  if (direct !== null) return { position: direct };
  if (isRecord(arg)) {
    const position = toHandle(arg["position"]);
    if (position !== null) return { position };
  }
  return { position: "se" };
};

const gridOf = (arg: unknown): GridSlotProps => {
  const axis: unknown = isRecord(arg) ? arg["axis"] : undefined;
  return { axis: axis === "vertical" ? "vertical" : "horizontal" };
};

const NUDGE_STEP = 1;
const NUDGE_LARGE_STEP = 10;
const DEFAULT_ZOOM_STEP = 0.1;

const nudgeStep = (event: KeyboardEvent): number =>
  event.shiftKey ? NUDGE_LARGE_STEP : NUDGE_STEP;

/** A host-written step of zero, negative, or NaN zooms nowhere — or backwards. */
const zoomStepOf = (ctx: ImageCropperContext): number => {
  const step = countOf(ctx.zoomStep);
  return step !== null && step > 0 ? step : DEFAULT_ZOOM_STEP;
};

/** Attribute grammar for the fractional props: `int` would parse "0.1" to 0. */
const floatAttr = (value: string | null): number | undefined =>
  countOf(value) ?? undefined;

const onSelectionKeydown = (scope: ScopeLike, event: KeyboardEvent): void => {
  if (event.defaultPrevented) return;
  if (isComposing(event)) return;
  if (scope.context.disabled) return;
  const ctx = scope.context;
  const step = nudgeStep(event);
  switch (event.key) {
    case "+":
    case "=":
      event.preventDefault();
      scope.send({ type: "ZOOM", delta: zoomStepOf(ctx) });
      return;
    case "-":
    case "_":
      event.preventDefault();
      scope.send({ type: "ZOOM", delta: -zoomStepOf(ctx) });
      return;
    case "ArrowUp":
    case "ArrowDown":
    case "ArrowLeft":
    case "ArrowRight": {
      event.preventDefault();
      const dx = event.key === "ArrowLeft"
        ? -step
        : event.key === "ArrowRight"
        ? step
        : 0;
      const dy = event.key === "ArrowUp"
        ? -step
        : event.key === "ArrowDown"
        ? step
        : 0;
      if (ctx.fixedCropArea) {
        scope.send({ type: "NUDGE_PAN", dx, dy });
        return;
      }
      if (event.altKey) {
        const handle: CropHandle =
          event.key === "ArrowUp" || event.key === "ArrowDown" ? "s" : "e";
        scope.send({
          type: "NUDGE_RESIZE",
          handlePosition: handle,
          large: event.shiftKey,
        });
        return;
      }
      scope.send({ type: "NUDGE_MOVE", dx, dy });
      return;
    }
    default:
      return;
  }
};

export const def = {
  name: "image-cropper",
  elementProps: {
    alt: coerceAttrValue,
    aspectRatio: coerceAttrValue,
    cropShape: coerceAttrValue,
    defaultFlip: coerceAttrValue,
    dir: coerceAttrValue,
    disabled: attrParsers.bool,
    fixedCropArea: attrParsers.bool,
    flip: coerceAttrValue,
    maxHeight: coerceAttrValue,
    maxWidth: coerceAttrValue,
    minHeight: coerceAttrValue,
    minWidth: coerceAttrValue,
    rotation: attrParsers.int,
    src: coerceAttrValue,
    zoom: floatAttr,
    zoomStep: floatAttr,
  },
  machine: (args: ImageCropperArgs, authored) =>
    imageCropperMachine(args, authored),
  start: "idle",
  parts: {
    root: {
      variants: (scope: ScopeLike) => ({
        idle: scope.state === "idle",
        dragging: scope.state === "dragging",
        panning: scope.state === "panning",
        circle: scope.context.cropShape === "circle",
        rect: scope.context.cropShape !== "circle",
      }),
      attrs: (scope: ScopeLike) => {
        const crop = scope.context;
        const rounded = roundedCrop(crop);
        const measured = crop.viewportRect.width > 0 &&
          crop.viewportRect.height > 0;
        return {
          role: "group",
          dir: scope.context.dir,
          ...ariaRoleDescription("Image cropper"),
          "aria-label": "Image cropper",
          ...ariaDescription(
            `Crop positioned at ${rounded.x}px from the left and ${rounded.y}px from the top with a size of ${rounded.width}px by ${rounded.height}px, ${
              crop.zoom.toFixed(2)
            }x zoom, ${Math.round(crop.rotation)} degrees rotation.`,
          ),
          ...ariaBusy(measured ? undefined : "true"),
          "data-dragging": scope.attr(scope.state === "dragging"),
        };
      },
    },
    viewport: {
      variants: (scope: ScopeLike) => ({
        measured: scope.context.viewportRect.width > 0 &&
          scope.context.viewportRect.height > 0,
        disabled: scope.context.disabled === true,
        panning: scope.state === "panning",
      }),
      attrs: (scope) => {
        const ctx = scope.context;
        const measured = ctx.viewportRect.width > 0 &&
          ctx.viewportRect.height > 0;
        const disabled = scope.context.disabled;
        return {
          role: "presentation",
          style: {
            cursor: disabled
              ? "default"
              : scope.state === "panning"
              ? "grabbing"
              : "grab",
          },
          "data-measured": dataAttr(measured),
          // Zero sizes never seed; gestures refuse without a rect.
          "use:resize-observer": {
            onResize: (size: { width: number; height: number }): void => {
              if (size.width === 0 || size.height === 0) return;
              const current = scope.context.viewportRect;
              if (
                current.width === size.width &&
                current.height === size.height &&
                current.x === 0 &&
                current.y === 0
              ) return;
              scope.send({
                type: "SET_VIEWPORT",
                viewport: {
                  x: 0,
                  y: 0,
                  width: size.width,
                  height: size.height,
                },
              });
              scope.send({
                type: "SET_DEFAULT_CROP",
                viewport: {
                  x: 0,
                  y: 0,
                  width: size.width,
                  height: size.height,
                },
              });
            },
          },
          "use:drag": {
            enabled: !disabled,
            preventDefault: false,
            cancelOnEscape: false,
            onStart: (press: DragPress): void => {
              if (insideSelection(scope, press.target)) return;
              const point = viewportPoint(scope, press.x, press.y);
              if (point === null) return;
              const rect = scope.measure("viewport");
              if (rect !== null && rect.width !== 0 && rect.height !== 0) {
                const current = scope.context.viewportRect;
                if (
                  !(current.width === rect.width &&
                    current.height === rect.height && current.x === 0 &&
                    current.y === 0)
                ) {
                  scope.send({
                    type: "SET_VIEWPORT",
                    viewport: {
                      x: 0,
                      y: 0,
                      width: rect.width,
                      height: rect.height,
                    },
                  });
                  scope.send({
                    type: "SET_DEFAULT_CROP",
                    viewport: {
                      x: 0,
                      y: 0,
                      width: rect.width,
                      height: rect.height,
                    },
                  });
                }
              }
              scope.send({ type: "PAN_POINTER_DOWN", point });
            },
            onMove: (delta: DragDelta): void => {
              if (scope.state !== "panning") return;
              const point = viewportPoint(scope, delta.x, delta.y);
              if (point === null) return;
              scope.send({ type: "POINTER_MOVE", point });
            },
            onEnd: (): void => {
              if (scope.state !== "panning") return;
              scope.send({ type: "POINTER_UP" });
            },
          },
          onWheel: (event: WheelEvent): void => {
            if (disabled) return;
            event.preventDefault();
            const step = zoomStepOf(scope.context);
            const delta = event.deltaY > 0 ? -step : step;
            scope.send({ type: "ZOOM", delta });
          },
        };
      },
    },
    image: {
      variants: (scope: ScopeLike) => {
        const measured = scope.context.viewportRect.width > 0 &&
          scope.context.viewportRect.height > 0;
        return {
          ready: measured,
          hidden: !measured,
          disabled: scope.context.disabled === true,
        };
      },
      attrs: (scope: ScopeLike) => {
        const crop = scope.context;
        const src = scope.context.src;
        const alt = scope.context.alt;
        return {
          role: "presentation",
          alt: typeof alt === "string" && alt.length > 0 ? alt : "",
          ...ariaHidden("true"),
          // Boolean: "false" would read as present through the reflected property.
          draggable: false,
          src: typeof src === "string" && src.length > 0 ? src : undefined,
          style: {
            transform:
              `scale(${crop.zoom}) rotate(${crop.rotation}deg) translate(${crop.offset.x}px, ${crop.offset.y}px) scaleX(${
                crop.flipHorizontal ? -1 : 1
              }) scaleY(${crop.flipVertical ? -1 : 1})`,
          },
          onLoad: (event: Event): void => {
            const size = naturalSizeOf(event.currentTarget);
            if (size === null) return;
            scope.send({ type: "SET_NATURAL_SIZE", size });
          },
        };
      },
    },
    selection: {
      variants: (scope: ScopeLike) => ({
        idle: scope.state === "idle",
        dragging: scope.state === "dragging",
        disabled: scope.context.fixedCropArea === true,
        circle: scope.context.cropShape === "circle",
        rect: scope.context.cropShape !== "circle",
      }),
      attrs: (scope: ScopeLike) => {
        const ctx = scope.context;
        const crop = roundedCrop(ctx);
        const maxX = isGesturing(scope.state)
          ? Math.max(0, Math.round(ctx.viewportRect.width - ctx.crop.width))
          : Math.max(crop.x, 0);
        return {
          role: "slider",
          tabindex: "0",
          "data-dragging": scope.attr(scope.state === "dragging"),
          "aria-label": `Crop selection area (${
            ctx.cropShape === "circle" ? "circle" : "rectangle"
          })`,
          ...ariaRoleDescription("2d slider"),
          ...sliderThumb({
            min: "0",
            max: String(maxX),
            now: String(crop.x),
            text:
              `Position X ${crop.x}px, Y ${crop.y}px. Size ${crop.width}px by ${crop.height}px.`,
          }),
          ...ariaDescription(
            "Use arrow keys to move the crop. Hold Alt with arrow keys to resize width or height. Press plus or minus to zoom.",
          ),
          "data-disabled": dataAttr(ctx.fixedCropArea),
          "data-measured": dataAttr(
            ctx.viewportRect.width > 0 && ctx.viewportRect.height > 0,
          ),

          style: {
            // Machine geometry as concrete style properties.
            left: `${ctx.crop.x}px`,
            top: `${ctx.crop.y}px`,
            width: `${ctx.crop.width}px`,
            height: `${ctx.crop.height}px`,
            cursor: ctx.fixedCropArea ? "default" : "move",
          },
          // stopPropagation: the press belongs to the crop drag, not the pan.
          "use:drag": {
            enabled: !ctx.fixedCropArea,
            preventDefault: false,
            stopPropagation: true,
            cancelOnEscape: false,
            onStart: (press: DragPress): void => {
              const point = viewportPoint(scope, press.x, press.y);
              if (point === null) return;
              scope.send({ type: "POINTER_DOWN", point });
            },
            onMove: (delta: DragDelta): void => {
              if (scope.state !== "dragging") return;
              const point = viewportPoint(scope, delta.x, delta.y);
              if (point === null) return;
              scope.send({ type: "POINTER_MOVE", point });
            },
            onEnd: (): void => {
              if (scope.state !== "dragging") return;
              scope.send({ type: "POINTER_UP" });
            },
          },
          onKeydown: (event: KeyboardEvent): void =>
            onSelectionKeydown(scope, event),
        };
      },
    },
    handle: {
      variants: (scope: ScopeLike, arg?: unknown) => {
        const position = handleOf(arg).position;
        return {
          n: position === "n",
          s: position === "s",
          e: position === "e",
          w: position === "w",
          ne: position === "ne",
          nw: position === "nw",
          se: position === "se",
          sw: position === "sw",
          corner: position.length === 2,
          edge: position.length === 1,
          dragging: scope.state === "dragging",
          disabled: scope.context.fixedCropArea === true,
          circle: scope.context.cropShape === "circle",
          rect: scope.context.cropShape !== "circle",
        };
      },
      attrs: (scope: ScopeLike, arg?: unknown) => {
        const slots = handleOf(arg);
        const fixed = scope.context.fixedCropArea;
        const at = HANDLE_OFFSET[slots.position];
        return {
          id: scope.id("handle", slots.position),
          role: "presentation",
          ...ariaHidden("true"),
          "data-position": slots.position,
          "data-disabled": dataAttr(fixed),
          // Boolean false so the platform drag ghost cannot steal the press.
          draggable: false,
          style: {
            left: at.left,
            top: at.top,
            translate: "-50% -50%",
            cursor: fixed ? "default" : HANDLE_CURSOR[slots.position],
          },
          // stopPropagation: the resize owns this press.
          "use:drag": {
            enabled: !fixed,
            preventDefault: false,
            stopPropagation: true,
            cancelOnEscape: false,
            onStart: (press: DragPress): void => {
              const point = viewportPoint(scope, press.x, press.y);
              if (point === null) return;
              scope.send({
                type: "POINTER_DOWN",
                point,
                handlePosition: slots.position,
              });
            },
            onMove: (delta: DragDelta): void => {
              if (scope.state !== "dragging") return;
              const point = viewportPoint(scope, delta.x, delta.y);
              if (point === null) return;
              scope.send({ type: "POINTER_MOVE", point });
            },
            onEnd: (): void => {
              if (scope.state !== "dragging") return;
              scope.send({ type: "POINTER_UP" });
            },
          },
        };
      },
    },
    grid: {
      variants: (scope: ScopeLike, arg?: unknown) => ({
        horizontal: gridOf(arg).axis === "horizontal",
        vertical: gridOf(arg).axis === "vertical",
        idle: scope.state === "idle",
        dragging: scope.state === "dragging",
      }),
      attrs: (scope: ScopeLike, arg?: unknown) => {
        const slots = gridOf(arg);
        return {
          id: scope.id("grid", slots.axis),
          ...ariaHidden("true"),
          "data-dragging": scope.attr(scope.state === "dragging"),
        };
      },
    },
  },
  commands: {
    setZoom: {
      event: ([zoom]: [zoom: number]) => ({ type: "SET_ZOOM", zoom }),
    },
    zoomBy: {
      event: ([delta]: [delta: number], context: ImageCropperContext) => ({
        type: "SET_ZOOM",
        zoom: context.zoom + delta,
      }),
    },
    setRotation: {
      event: ([rotation]: [rotation: number]) => ({
        type: "SET_ROTATION",
        rotation,
      }),
    },
    rotateBy: {
      event: ([degrees]: [degrees: number], context: ImageCropperContext) => ({
        type: "SET_ROTATION",
        rotation: context.rotation + degrees,
      }),
    },
    setFlip: {
      event: (args) => {
        const flip: unknown = args[0];
        if (!isRecord(flip)) return { type: "SET_FLIP" };
        const horizontal: unknown = flip["horizontal"];
        const vertical: unknown = flip["vertical"];
        return {
          type: "SET_FLIP",
          ...(typeof horizontal === "boolean" ? { horizontal } : {}),
          ...(typeof vertical === "boolean" ? { vertical } : {}),
        };
      },
    },
    flipHorizontal: {
      // Same-value write: watch sees no diff, reports nothing.
      event: (args, context: ImageCropperContext) => {
        const next = args[0];
        return {
          type: "SET_FLIP",
          horizontal: typeof next === "boolean"
            ? next
            : !context.flipHorizontal,
        };
      },
    },
    flipVertical: {
      event: (args, context: ImageCropperContext) => {
        const next = args[0];
        return {
          type: "SET_FLIP",
          vertical: typeof next === "boolean" ? next : !context.flipVertical,
        };
      },
    },
    resize: {
      // A fixed area refuses in the machine's `canResize` guard.
      event: (args) => {
        const handlePosition = handleOf(args[0]).position;
        const delta = countOf(args[1]) ?? 0;
        const dx = handlePosition.includes("w")
          ? -delta
          : handlePosition.includes("e")
          ? delta
          : 0;
        const dy = handlePosition.includes("n")
          ? -delta
          : handlePosition.includes("s")
          ? delta
          : 0;
        return { type: "RESIZE_CROP", handlePosition, delta: { x: dx, y: dy } };
      },
    },
    reset: { event: () => ({ type: "RESET" }) },
  },
  readers: {
    handles: { read: () => HANDLES },
    crop: { read: (context: ImageCropperContext) => ({ ...context.crop }) },
    zoom: { read: (context: ImageCropperContext) => context.zoom },
    rotation: { read: (context: ImageCropperContext) => context.rotation },
    flip: {
      read: (context: ImageCropperContext) => ({
        horizontal: context.flipHorizontal,
        vertical: context.flipVertical,
      }),
    },
    dragging: { read: (_context, state) => state === "dragging" },
    panning: { read: (_context, state) => state === "panning" },
    measured: {
      read: (context: ImageCropperContext) =>
        context.viewportRect.width > 0 && context.viewportRect.height > 0,
    },
  },
  methods: {
    getCropData: {
      call: (context: ImageCropperContext) => ({ ...roundedCrop(context) }),
    },
  },
  events: {
    "crop-change": {
      prop: "onCropChange",
      watch: (context: ImageCropperContext) => {
        const crop = context.crop;
        return [crop.x, crop.y, crop.width, crop.height];
      },
      detail: (_watched, _event, _props, context: ImageCropperContext) => ({
        crop: { ...context.crop },
      }),
    },
    "zoom-change": {
      prop: "onZoomChange",
      watch: (context: ImageCropperContext) => [context.zoom],
      detail: (watched: readonly unknown[]) => {
        const zoom = watched[0];
        return { zoom: typeof zoom === "number" ? zoom : 1 };
      },
    },
    "rotation-change": {
      prop: "onRotationChange",
      watch: (context: ImageCropperContext) => [context.rotation],
      detail: (watched: readonly unknown[]) => {
        const rotation = watched[0];
        return { rotation: typeof rotation === "number" ? rotation : 0 };
      },
    },
    "flip-change": {
      prop: "onFlipChange",
      watch: (
        context: ImageCropperContext,
      ) => [context.flipHorizontal, context.flipVertical],
      detail: (watched: readonly unknown[]) => ({
        horizontal: watched[0] === true,
        vertical: watched[1] === true,
      }),
    },
  },
} satisfies ComponentDef<
  ImageCropperContext,
  ImageCropperEvents,
  Record<string, unknown>,
  ImageCropperArgs,
  ImageCropperState
>;

export type ImageCropperApi = ApiOf<typeof def>;
/** Image cropper for panning, zooming and rotating an image selection. Includes viewport, image, selection, handles and grid parts. */
export const imageCropper = defineComponent(def);
