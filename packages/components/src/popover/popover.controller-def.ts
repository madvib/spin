import {
  attachPartClass,
  defineController,
  resolvePartStyle,
  signal,
  type PartStyleConfig,
} from "@spinjs/components/runtime";

/**
 * Popover on the platform: the browser owns open/closed, the top layer,
 * light-dismiss, and Escape. There is no machine here — the `attach`
 * wires the native popover behavior to the declared commands and events.
 *
 * Positioning is platform-owned too: the panel's `position-area` places it
 * against its invoker (the implicit anchor needs no names), and the
 * recipe's utilities carry the surface. The popover never reports where it
 * landed — a recipe that needs the resolved placement wants the measured
 * controller, not this one.
 *
 * The api is what markup spreads and what the app-controller hook reaches:
 * prop bags for the trigger and the panel, imperative commands that call
 * the native methods, and `open` as a reactive read for hosts that render
 * from state.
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
  };
}

export const popover = defineController({
  attach: attachPopover,
  parts: ["trigger", "content"],
  readers: ["open"],
  methods: ["show", "hide", "toggle"],
  commands: ["show", "hide", "toggle"],
  events: {
    "open-change": {
      on: "onOpenChange",
      detail: (change: PopoverOpenChange) => ({ open: change.open }),
    },
  },
});

export const popoverManifest = popover.manifest;
