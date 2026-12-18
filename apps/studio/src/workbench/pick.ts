import { inspect, type Selection } from "./probe.ts";

export function picking(
  chrome: HTMLElement,
  active: () => boolean,
  select: (target: Selection) => void,
  hover: (target?: Element) => void,
  cancel: () => void,
  toggle: () => void,
) {
  const events = new AbortController();
  const capture = { signal: events.signal, capture: true };
  // Leave native scrolling and keyboard defaults intact without paging the host app.
  for (const type of ["wheel", "touchstart", "touchend", "keydown", "keyup"]) {
    chrome.addEventListener(type, (event) => event.stopPropagation(), {
      signal: events.signal,
      passive: true,
    });
  }
  let pointer: Element | undefined;
  const target = (event: Event) => {
    const path = event.composedPath();
    if (path.includes(chrome)) return;
    return path.find((node): node is Element => node instanceof Element);
  };
  window.addEventListener(
    "pointermove",
    (event) => {
      const next = target(event);
      if (pointer === next) return;
      pointer = next;
      if (active()) hover(next);
    },
    capture,
  );
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.isComposing || event.repeat) return;
      if (event.altKey && event.shiftKey && event.code === "KeyS") {
        event.preventDefault();
        event.stopImmediatePropagation();
        toggle();
      } else if (event.altKey && event.shiftKey && event.code === "KeyI") {
        const node = pointer?.isConnected ? pointer : target(event);
        if (!node) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        select(inspect(node));
      } else if (event.key === "Escape" && active()) {
        event.preventDefault();
        event.stopImmediatePropagation();
        cancel();
      }
    },
    capture,
  );
  const intercept = (event: MouseEvent) => {
    if (!active() || event.button !== 0) return;
    const node = target(event);
    if (!node) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.type === "click") select(inspect(node));
  };
  // The project's dismissable layers listen on document capture, before shadow controls.
  const preserveFocus = (event: Event) => {
    const path = event.composedPath();
    if (
      !path.includes(chrome) ||
      !path.some((node) => node instanceof Element && node.hasAttribute("data-preserve-focus"))
    )
      return;
    if (event.type === "pointerdown") {
      if (
        path.some((node) => node instanceof Element && node.hasAttribute("data-drag-control")) &&
        !path.some((node) => node instanceof HTMLInputElement)
      ) {
        event.preventDefault();
        return;
      }
      if (path.some((node) => node instanceof HTMLButtonElement)) event.preventDefault();
    }
    event.stopPropagation();
  };
  window.addEventListener("pointerdown", preserveFocus, capture);
  window.addEventListener("focusin", preserveFocus, capture);
  window.addEventListener("pointerdown", intercept, capture);
  window.addEventListener("pointerup", intercept, capture);
  window.addEventListener("click", intercept, capture);
  return () => events.abort();
}
