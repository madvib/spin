import {
  attachPartClass,
  coerceAttrValue,
  defineComponent,
  resolvePartStyle,
  signal,
  type PartStyleConfig,
} from "@spinjs/runtime/runtime";
import type { AnchorGeometry, AnchorPlacement } from "@spinjs/runtime";

/** No machine: native popover owns open state; hover dwell is `hover-delay`, focus opens immediately, touch never opens. */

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

const SCOPE = "tooltip";
/** Gap between trigger and tip, in pixels (the `anchor` action's unit). */
const ANCHOR_OFFSET_PX = 8;

function panelOf(el: Element): HTMLElement | null {
  return el.querySelector("[popover]") as HTMLElement | null;
}

function triggerOf(el: Element): Element | null {
  return el.querySelector('[data-part="trigger"]');
}

function panelOpen(panel: HTMLElement | null): boolean {
  return panel?.matches(":popover-open") ?? false;
}

function placementOf(el: Element): AnchorPlacement {
  const raw = el.getAttribute("placement");
  return raw === "top" || raw === "bottom" || raw === "left" ||
      raw === "right"
    ? raw
    : "bottom";
}

let instanceCounter = 0;

export function attachTooltip(el: Element): TooltipApi {
  const readOpen = (): boolean => panelOpen(panelOf(el));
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
    const panel = panelOf(el);
    if (panel === null || panelOpen(panel)) return;
    panel.showPopover();
  };
  const hide = (): void => {
    const panel = panelOf(el);
    if (panel === null || !panelOpen(panel)) return;
    panel.hidePopover();
  };

  const placement = signal(placementOf(el));
  const instance = el.id !== "" ? el.id : `${SCOPE}-${++instanceCounter}`;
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
        "data-scope": SCOPE,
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
        "data-scope": SCOPE,
        "data-part": "content",
        popover: "",
        role: "tooltip",
        get ["data-placement"](): AnchorPlacement {
          return geometry().placement;
        },
        // Anchor measures; the bag carries the measured position.
        style: {
          left: `${geometry().x}px`,
          top: `${geometry().y}px`,
        },
        "use:anchor": {
          placement: placement(),
          offset: ANCHOR_OFFSET_PX,
          matchWidth: false,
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
