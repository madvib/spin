import {
  attachPartClass,
  defineComponent,
  resolvePartStyle,
  signal,
  type PartStyleConfig,
} from "@spinjs/components/runtime";

/**
 * Drawer on the platform: the native `<dialog>` owns modality, the top
 * layer, Escape, focus containment, and focus restoration. There is no
 * machine here — `attach` wires the element's own open/close to the
 * declared commands and events, and placement is template ui classes over
 * the dialog primitive's slots. Light dismiss is the one behavior the platform
 * leaves open: a click whose target is the dialog itself landed on the
 * backdrop, and closes.
 */

export interface DrawerOpenChange {
  readonly open: boolean;
}

export type DrawerOpenStyle = PartStyleConfig<"open" | "closed">;

export interface DrawerApi {
  readonly open: boolean;
  show(): void;
  hide(): void;
  Trigger(style?: DrawerOpenStyle): Record<string, unknown>;
  Content(style?: DrawerOpenStyle): Record<string, unknown>;
  Title(style?: DrawerOpenStyle): Record<string, unknown>;
  Close(style?: DrawerOpenStyle): Record<string, unknown>;
}

function panelOf(el: Element): HTMLDialogElement | null {
  return el.querySelector("dialog") as HTMLDialogElement | null;
}

let instanceCounter = 0;

export function attachDrawer(el: Element): DrawerApi {
  // The panel may not exist at attach time: compiled elements attach
  // before their children append. Resolve per call; wire once found.
  let wired: HTMLDialogElement | null = null;
  const resolvePanel = (): HTMLDialogElement | null => {
    const panel = panelOf(el);
    if (panel !== null && wired !== panel) {
      wired = panel;
      panel.addEventListener("close", () => updateOpen(false));
      panel.addEventListener("click", (event) => {
        if (event.target === panel) hide();
      });
    }
    return panel;
  };
  const readOpen = (): boolean => resolvePanel()?.open ?? false;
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



  const isOpen = (): boolean => openState();
  function show(): void {
    const panel = resolvePanel();
    if (panel === null || panel.open) return;
    try {
      panel.showModal();
    } catch {
      panel.show();
    }
    updateOpen(true);
  }
  function hide(): void {
    const panel = resolvePanel();
    if (panel === null || !panel.open) return;
    panel.close();
    updateOpen(false);
  }

  const instance = el.id !== "" ? el.id : `${"drawer-"}${++instanceCounter}`;
  const triggerId = `${instance}:trigger`;
  const panelId = `${instance}:panel`;
  const titleId = `${instance}:title`;

  const trigger = (style?: DrawerOpenStyle): Record<string, unknown> => {
    const open = isOpen();
    return attachPartClass(
      {
        id: triggerId,
        "data-scope": "drawer",
        "data-part": "trigger",
        "aria-haspopup": "dialog",
        "aria-controls": panelId,
        get ["aria-expanded"](): boolean {
          return isOpen();
        },
        "data-state": open ? "open" : "closed",
        onClick: show,
      },
      resolvePartStyle(style, { open, closed: !open }),
    );
  };

  const content = (style?: DrawerOpenStyle): Record<string, unknown> => {
    const open = isOpen();
    return attachPartClass(
      {
        id: panelId,
        "data-scope": "drawer",
        "data-part": "content",
        "aria-modal": "true",
        "aria-labelledby": titleId,
        "data-state": open ? "open" : "closed",
      },
      resolvePartStyle(style, { open, closed: !open }),
    );
  };

  const title = (style?: DrawerOpenStyle): Record<string, unknown> => {
    const open = isOpen();
    return attachPartClass(
      {
        id: titleId,
        "data-scope": "drawer",
        "data-part": "title",
        "data-state": open ? "open" : "closed",
      },
      resolvePartStyle(style, { open, closed: !open }),
    );
  };

  const close = (style?: DrawerOpenStyle): Record<string, unknown> => {
    const open = isOpen();
    return attachPartClass(
      {
        "data-scope": "drawer",
        "data-part": "close",
        "aria-label": "Close",
        "data-state": open ? "open" : "closed",
        onClick: hide,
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
    Trigger: trigger,
    Content: content,
    Title: title,
    Close: close,
  };
}

export const drawer = defineComponent({
  name: "drawer",
  attach: {
    attach: attachDrawer,
    parts: ["trigger", "content", "title", "close"],
    readers: ["open"],
    methods: ["show", "hide"],
    commands: ["show", "hide"],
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
});
