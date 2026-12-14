import {
  attachPartClass,
  defineComponent,
  resolvePartStyle,
  signal,
  type PartStyleConfig,
} from "@spinjs/runtime/runtime";

/** No machine: native `<dialog>` owns modality and Escape; a click on the dialog itself (the backdrop) closes. */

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

const SCOPE = "drawer";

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
      if (!panel.open) panel.show();
    }
    updateOpen(true);
  }
  function hide(): void {
    const panel = resolvePanel();
    if (panel === null || !panel.open) return;
    panel.close();
    updateOpen(false);
  }

  const instance = el.id !== "" ? el.id : `${SCOPE}-${++instanceCounter}`;
  const triggerId = `${instance}:trigger`;
  const panelId = `${instance}:panel`;
  const titleId = `${instance}:title`;

  const trigger = (style?: DrawerOpenStyle): Record<string, unknown> => {
    const open = isOpen();
    return attachPartClass(
      {
        id: triggerId,
        "data-scope": SCOPE,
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
        "data-scope": SCOPE,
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
        "data-scope": SCOPE,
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
        type: "button",
        "data-scope": SCOPE,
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
  name: SCOPE,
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
