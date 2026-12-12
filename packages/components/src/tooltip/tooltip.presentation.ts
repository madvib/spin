import {
  attachPartClass,
  coerceAttrValue,
  defineComponent,
  resolvePartStyle,
  signal,
  type PartStyleConfig,
} from "@spinjs/components/runtime";
import type { AnchorGeometry, AnchorPlacement } from "@spinjs/components/actions";

/**
 * Tooltip on the platform: the browser owns open/closed, the top layer,
 * light-dismiss, and Escape. There is no machine here — `attach` wires the
 * native popover behavior to the declared commands and events, and the
 * surface comes from the `tooltip` primitive's CSS.
 *
 * The delays the upstream holds as opening/closing states are the
 * `hover-delay` action on the trigger bag: dwell opens, absence closes, and
 * the attach maps both reports onto the native methods. Focus opens
 * immediately and blur closes — keyboard users never wait out a hover clock.
 * Touch never opens: a tooltip that opens on tap steals the tap the trigger
 * wanted.
 *
 * The panel positions against the trigger through the `anchor` action,
 * which reports geometry the bag carries as style properties. Placement
 * is a suggestion the viewport can veto; the flip reports alongside the
 * geometry so the origin utility can follow.
 */

export interface TooltipOpenChange {
  readonly open: boolean;
}

export type TooltipOpenStyle = PartStyleConfig<"open" | "closed">;

export interface TooltipApi {
  readonly open: boolean;
  show(): void;
  hide(): void;
  Trigger(style?: TooltipOpenStyle): Record<string, unknown>;
  Content(style?: TooltipOpenStyle): Record<string, unknown>;
  setPlacement(next: AnchorPlacement): void;
}

function panelOf(el: Element): HTMLElement | null {
  return el.querySelector("[popover]") as HTMLElement | null;
}

let instanceCounter = 0;

export function attachTooltip(el: Element): TooltipApi {
  const readOpen = (): boolean =>
    panelOf(el)?.matches(":popover-open") ?? false;
  const openState = signal(readOpen());
  let reported: boolean | undefined;

  const emit = (open: boolean): void => {
    el.dispatchEvent(
      new CustomEvent("open-change", { detail: { open }, bubbles: true }),
    );
  };

  const updateOpen = (next: boolean): void => {
    openState(next);
    if (reported === next) return;
    reported = next;
    emit(next);
  };

  // `beforetoggle` makes the control follow the native popover synchronously;
  // `toggle` remains the fallback for engines that only report after the change.
  el.addEventListener("beforetoggle", (event) => {
    updateOpen((event as ToggleEvent).newState === "open");
    queueMicrotask(() => {
      if (event.defaultPrevented) updateOpen(readOpen());
    });
  }, true);
  el.addEventListener("toggle", (event) => {
    updateOpen((event as ToggleEvent).newState === "open");
  }, true);

  const isOpen = (): boolean => openState();
  const show = (): void => {
    const panel = panelOf(el);
    if (panel === null || panel.matches(":popover-open")) return;
    panel.showPopover();
  };
  const hide = (): void => {
    const panel = panelOf(el);
    if (panel === null || !panel.matches(":popover-open")) return;
    panel.hidePopover();
  };

  const placement = signal(((): AnchorPlacement => {
    const raw = el.getAttribute("placement");
    return raw === "top" || raw === "bottom" || raw === "left" ||
        raw === "right"
      ? raw
      : "bottom";
  })());
  const instance = el.id !== "" ? el.id : `${"tooltip-"}${++instanceCounter}`;
  const triggerId = `${instance}:trigger`;
  const panelId = `${instance}:panel`;
  const geometry = signal<AnchorGeometry>({
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    placement: placement(),
  });
  const trigger = (style?: TooltipOpenStyle): Record<string, unknown> => {
    const open = isOpen();
    return attachPartClass(
      {
        id: triggerId,
        "data-scope": "tooltip",
        "data-part": "trigger",
        "aria-describedby": panelId,
        "data-state": open ? "open" : "closed",
        "use:hover-delay": {
          onOpen: show,
          onClose: hide,
        },
        onFocus: show,
        onBlur: hide,
      },
      resolvePartStyle(style, { open, closed: !open }),
    );
  };

  const content = (style?: TooltipOpenStyle): Record<string, unknown> => {
    const open = isOpen();
    return attachPartClass(
      {
        id: panelId,
        "data-scope": "tooltip",
        "data-part": "content",
        popover: "",
        role: "tooltip",
        get ["data-placement"](): AnchorPlacement {
          return geometry().placement;
        },
        // The measured geometry rides the bag's style object: the anchor
        // action measures, the bag carries the position, and the markup
        // names no property.
        style: {
          left: `${geometry().x}px`,
          top: `${geometry().y}px`,
        },
        // Positioning owned by use:anchor (direct writes). The tip binds
        // the actual trigger element, sits a typed gap off it, and keeps
        // its intrinsic width: short text stays short, long text wraps
        // at the recipe's max-width instead of stretching to the trigger.
        "use:anchor": {
          placement: placement(),
          offset: 8,
          matchWidth: false,
          anchor: () => el.querySelector('[data-part="trigger"]'),
          onGeometry: (next: AnchorGeometry) => geometry(next),
        },
      },
      resolvePartStyle(style, { open, closed: !open }),
    );
  };

  return {
    get open(): boolean {
      return isOpen();
    },
    show,
    hide,
    setPlacement(next: AnchorPlacement): void {
      placement(next);
    },
    Trigger: trigger,
    Content: content,
  };
}

export const tooltip = defineComponent({
  name: "tooltip",
  attach: {
    attach: attachTooltip,
    parts: ["trigger", "content"],
    readers: ["open"],
    methods: ["show", "hide"],
    commands: ["show", "hide", "setPlacement"],
  },
  parts: {},
  commands: {},
  events: {
    "open-change": {
      prop: "onOpenChange",
      watch: () => [],
      detail: () => ({ open: false }),
    },
  },
  elementProps: {
    placement: coerceAttrValue,
  },
});
