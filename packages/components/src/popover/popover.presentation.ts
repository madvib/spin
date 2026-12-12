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
 * Popover on the platform: the browser owns open/closed, the top layer,
 * light-dismiss, and Escape. There is no machine here — the `attach`
 * wires the native popover behavior to the declared commands and events.
 *
 * The panel positions against the actual trigger element through the
 * `anchor` action: a typed gap off the trigger, the preferred side
 * (`placement` attribute, default `bottom`) wherever the viewport has
 * room, and a flip plus viewport shift where it does not. The panel
 * keeps its intrinsic content width — the recipe's `max-width` caps it
 * and wraps the text — instead of stretching to the trigger. The
 * resolved placement rides `data-placement` for recipes that care.
 *
 * The api is what markup spreads and what the app-controller hook reaches:
 * prop bags for the trigger, the panel, and a close control, imperative
 * commands that call the native methods, and `open` as a reactive read
 * for hosts that render from state.
 */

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

function panelOf(el: Element): HTMLElement | null {
  return el.querySelector("[popover]") as HTMLElement | null;
}

let instanceCounter = 0;

export function attachPopover(el: Element): PopoverApi {
  const readOpen = (): boolean =>
    panelOf(el)?.matches(":popover-open") ?? false;
  const openState = signal(false);

  const emit = (open: boolean): void => {
    el.dispatchEvent(
      new CustomEvent("open-change", { detail: { open }, bubbles: true }),
    );
  };

  // The `toggle` event does not bubble, but a capture listener on the
  // element still sees it on the way down — and unlike a panel lookup,
  // this works no matter when the recipe renders the panel.
  el.addEventListener("toggle", (event) => {
    const next = (event as ToggleEvent).newState === "open";
    openState(next);
    emit(next);
  }, true);

  const isOpen = (): boolean => (openState() ? true : readOpen());

  const placement: AnchorPlacement = ((): AnchorPlacement => {
    const raw = el.getAttribute("placement");
    return raw === "top" || raw === "bottom" || raw === "left" ||
        raw === "right"
      ? raw
      : "bottom";
  })();
  const geometry = signal<AnchorGeometry>({
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    placement,
  });

  const instance = el.id !== "" ? el.id : `${"popover-"}${++instanceCounter}`;
  const triggerId = `${instance}:trigger`;
  const panelId = `${instance}:panel`;

  const trigger = (style?: PopoverOpenStyle): Record<string, unknown> => {
    const open = isOpen();
    return attachPartClass(
      {
        id: triggerId,
        "data-scope": "popover",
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
    return attachPartClass(
      {
        id: panelId,
        "data-scope": "popover",
        "data-part": "content",
        popover: "",
        role: "dialog",
        "data-state": open ? "open" : "closed",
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
        // Positioning owned by use:anchor (direct writes). The panel binds
        // the actual trigger element, sits a typed gap off it, and keeps
        // its intrinsic width, capped by the recipe's max-width.
        "use:anchor": {
          placement,
          offset: 8,
          matchWidth: false,
          anchor: () => el.querySelector('[data-part="trigger"]'),
          onGeometry: (next: AnchorGeometry) => geometry(next),
        },
      },
      resolvePartStyle(style, { open, closed: !open }),
    );
  };

  // The native toggle: a `popovertarget` button pressed while its panel
  // is open closes it, the same dispatch as the trigger's own toggle.
  const close = (style?: PopoverOpenStyle): Record<string, unknown> => {
    const open = isOpen();
    return attachPartClass(
      {
        type: "button",
        "data-scope": "popover",
        "data-part": "close",
        popovertarget: panelId,
        "data-state": open ? "open" : "closed",
      },
      resolvePartStyle(style, { open, closed: !open }),
    );
  };

  return {
    get open(): boolean {
      return isOpen();
    },
    show: () => panelOf(el)?.showPopover(),
    hide: () => panelOf(el)?.hidePopover(),
    toggle: () => panelOf(el)?.togglePopover(),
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
