import {
  attachPartClass,
  coerceAttrValue,
  defineComponent,
  resolvePartStyle,
  signal,
  type PartStyleConfig,
} from "@spinjs/runtime/runtime";
import type { AnchorGeometry, AnchorPlacement } from "@spinjs/runtime";

/** Native popover owns open state, top layer, light-dismiss, and Escape; attach wires it to the declared commands/events and anchors the panel. */

export interface PopoverOpenChange {
  readonly open: boolean;
}

export type PopoverOpenStyle = PartStyleConfig<"open" | "closed">;

export interface PopoverApi {
  readonly open: boolean;
  show(): void;
  hide(): void;
  toggle(): void;
  Trigger(style?: PopoverOpenStyle): Record<string, unknown>;
  Content(style?: PopoverOpenStyle): Record<string, unknown>;
  Close(style?: PopoverOpenStyle): Record<string, unknown>;
}

const SCOPE = "popover";
/** Gap between trigger and panel, in pixels (the `anchor` action's unit). */
const ANCHOR_OFFSET_PX = 8;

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

let instanceCounter = 0;

export function attachPopover(el: Element): PopoverApi {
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
  const geometry = signal<AnchorGeometry>({
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    placement: placementOf(el),
  });

  const instance = el.id !== "" ? el.id : `${SCOPE}-${++instanceCounter}`;
  const triggerId = `${instance}:trigger`;
  const panelId = `${instance}:panel`;

  const trigger = (style?: PopoverOpenStyle): Record<string, unknown> => {
    const open = isOpen();
    return attachPartClass(
      {
        id: triggerId,
        "data-scope": SCOPE,
        "data-part": "trigger",
        popovertarget: panelId,
        "aria-expanded": open,
        "aria-details": panelId,
        "aria-haspopup": "dialog",
        "data-state": open ? "open" : "closed",
      },
      resolvePartStyle(style, { open, closed: !open }),
    );
  };

  const content = (style?: PopoverOpenStyle): Record<string, unknown> => {
    const open = isOpen();
    const placement = placementOf(el);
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
        },
        "use:anchor": {
          placement,
          offset: ANCHOR_OFFSET_PX,
          matchWidth: false,
          anchor: () => triggerOf(el),
          onGeometry: (next: AnchorGeometry) => geometry(next),
        },
      },
      resolvePartStyle(style, { open, closed: !open }),
    );
  };

  const close = (style?: PopoverOpenStyle): Record<string, unknown> => {
    const open = isOpen();
    return attachPartClass(
      {
        type: "button",
        "data-scope": SCOPE,
        "data-part": "close",
        popovertarget: panelId,
        "data-state": open ? "open" : "closed",
      },
      resolvePartStyle(style, { open, closed: !open }),
    );
  };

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
  const toggle = (): void => {
    panelOf(el)?.togglePopover();
  };

  return {
    get open(): boolean {
      return isOpen();
    },
    show,
    hide,
    toggle,
    Trigger: trigger,
    Content: content,
    Close: close,
  };
}

export const popover = defineComponent({
  name: "popover",
  attach: {
    attach: attachPopover,
    parts: ["trigger", "content", "close"],
    readers: ["open"],
    methods: ["show", "hide", "toggle"],
    commands: ["show", "hide", "toggle"],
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
