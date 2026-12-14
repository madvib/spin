import {
  attachPartClass,
  coerceAttrValue,
  defineComponent,
  resolvePartStyle,
  signal,
  type PartStyleConfig,
} from "@spinjs/runtime/runtime";
import type { AnchorGeometry, AnchorPlacement } from "@spinjs/runtime";

/** Native popover owns open state, top layer, light-dismiss, and Escape; one `hover-delay` on the root times the trigger/panel handoff, focus opens at once. Delays and disabled are attach-time attribute reads. */

export interface HoverCardOpenChange {
  readonly open: boolean;
}

export type HoverCardOpenStyle = PartStyleConfig<"open" | "closed">;
export type HoverCardDisabledStyle = PartStyleConfig<"open" | "closed" | "disabled">;

export interface HoverCardApi {
  readonly open: boolean;
  show(): void;
  hide(): void;
  Root(style?: HoverCardDisabledStyle): Record<string, unknown>;
  Trigger(style?: HoverCardDisabledStyle): Record<string, unknown>;
  Content(style?: HoverCardOpenStyle): Record<string, unknown>;
  setPlacement(next: "top" | "bottom" | "left" | "right"): void;
}

const SCOPE = "hover-card";
/** Gap between trigger and panel, in pixels (the `anchor` action's unit). */
const ANCHOR_OFFSET_PX = 8;
const DEFAULT_OPEN_DELAY_MS = 600;
const DEFAULT_CLOSE_DELAY_MS = 300;

function panelOf(el: Element): HTMLElement | null {
  return el.querySelector("[popover]") as HTMLElement | null;
}

function panelOpen(panel: HTMLElement | null): boolean {
  return panel?.matches(":popover-open") ?? false;
}

function triggerOf(el: Element): Element | null {
  return el.querySelector('[data-part="trigger"]');
}

function placementOf(el: Element): AnchorPlacement {
  const raw = el.getAttribute("placement");
  return raw === "top" || raw === "bottom" || raw === "left" ||
      raw === "right"
    ? raw
    : "bottom";
}

function intAttr(el: Element, name: string, fallback: number): number {
  const raw = el.getAttribute(name);
  if (raw === null) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

let instanceCounter = 0;

export function attachHoverCard(el: Element): HoverCardApi {
  const readOpen = (): boolean => panelOpen(panelOf(el));
  const openState = signal(readOpen());
  let reported: boolean | undefined;
  const disabled = el.hasAttribute("disabled");
  const openDelay = intAttr(el, "open-delay", DEFAULT_OPEN_DELAY_MS);
  const closeDelay = intAttr(el, "close-delay", DEFAULT_CLOSE_DELAY_MS);
  const placement = signal(placementOf(el));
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

  // `beforetoggle` updates synchronously; `toggle` covers engines that only report after the change.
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
    if (disabled) return;
    const panel = panelOf(el);
    if (panel === null || panelOpen(panel)) return;
    panel.showPopover();
  };
  const hide = (): void => {
    const panel = panelOf(el);
    if (panel === null || !panelOpen(panel)) return;
    panel.hidePopover();
  };

  const geometry = signal<AnchorGeometry>({
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    placement: placement(),
  });

  const instance = el.id !== "" ? el.id : `${SCOPE}-${++instanceCounter}`;
  const triggerId = `${instance}:trigger`;
  const panelId = `${instance}:panel`;

  const root = (style?: HoverCardDisabledStyle): Record<string, unknown> => {
    const open = isOpen();
    return attachPartClass(
      {
        "data-scope": SCOPE,
        "data-part": "root",
        "data-state": open ? "open" : "closed",
        ...(disabled ? {} : {
          "use:hover-delay": {
            openDelay,
            closeDelay,
            onOpen: show,
            onClose: hide,
          },
        }),
      },
      resolvePartStyle(style, { open, closed: !open, disabled }),
    );
  };

  const trigger = (style?: HoverCardDisabledStyle): Record<string, unknown> => {
    const open = isOpen();
    return attachPartClass(
      {
        id: triggerId,
        "data-scope": SCOPE,
        "data-part": "trigger",
        "aria-expanded": open,
        "aria-details": panelId,
        "aria-haspopup": "dialog",
        "data-state": open ? "open" : "closed",
        ...(disabled ? { disabled: true } : {}),
        onFocus: show,
        onBlur: hide,
      },
      resolvePartStyle(style, { open, closed: !open, disabled }),
    );
  };

  const content = (style?: HoverCardOpenStyle): Record<string, unknown> => {
    const open = isOpen();
    return attachPartClass(
      {
        id: panelId,
        "data-scope": SCOPE,
        "data-part": "content",
        popover: "",
        role: "dialog",
        "data-state": open ? "open" : "closed",
        get ["data-placement"](): AnchorPlacement {
          return geometry().placement;
        },
        style: {
          left: `${geometry().x}px`,
          top: `${geometry().y}px`,
          minWidth: `${geometry().w}px`,
        },
        "use:anchor": {
          placement: placement(),
          offset: ANCHOR_OFFSET_PX,
          anchor: () => triggerOf(el),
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
    setPlacement(next: "top" | "bottom" | "left" | "right"): void {
      placement(next);
    },
    show,
    hide,
    Root: root,
    Trigger: trigger,
    Content: content,
  };
}

export const hoverCard = defineComponent({
  name: "hover-card",
  attach: {
    attach: attachHoverCard,
    parts: ["root", "trigger", "content"],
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
