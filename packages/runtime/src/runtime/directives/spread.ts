import { effect, signal, untrack } from "../core/signal.ts";
import { ACTIONS, runAction } from "../actions/index.ts";
import { runInElement, hostOfPart } from "../scope/element.ts";
import { isAriaIdrefAttribute, syncAriaRefs } from "../aria.ts";
import { toStyleString } from "../core/style.ts";
import { classOf } from "./bind.ts";

/** Properties written through the IDL rather than as content attributes. */
const ASSIGNABLE = new Set(["value", "checked", "selected", "tabIndex"]);

/** DOM spellings lowercasing the bag key misses: `onDoubleClick` never arrives as `ondblclick`. */
const EVENT_ALIASES: Record<string, string> = { doubleclick: "dblclick" };

// Positive accessor hits only: a negative can be stale pre-upgrade.
const accessorHits = new WeakMap<Element, Set<string>>();

/**
 * Whether the element declares the name as a writable property. A getter-only
 * property (the DOM's `form`, say) stays on the attribute path: writing throws.
 */
const hasAccessor = (el: Element, name: string): boolean => {
  if (accessorHits.get(el)?.has(name)) return true;
  let target: object | null = el;
  while (target !== null) {
    const desc = Object.getOwnPropertyDescriptor(target, name);
    if (desc !== undefined) {
      if (typeof desc.set !== "function") return false;
      let hits = accessorHits.get(el);
      if (hits === undefined) accessorHits.set(el, (hits = new Set()));
      hits.add(name);
      return true;
    }
    target = Object.getPrototypeOf(target);
  }
  return false;
};

/**
 * One value onto the element: through its accessor when declared, else as an
 * attribute. ARIA states render "true"/"false" explicitly — an empty-string
 * `aria-selected` parses as unset, not true.
 */
function writeValue(
  el: Element,
  name: string,
  value: unknown,
  viaAccessor: boolean,
): void {
  if (viaAccessor) {
    (el as unknown as Record<string, unknown>)[name] = value;
  } else if (
    name.startsWith("aria-") &&
    (value === true || value === false)
  ) {
    el.setAttribute(name, String(value));
  } else if (value === undefined || value === null || value === false) {
    el.removeAttribute(name);
  } else if (value === true) {
    el.setAttribute(name, "");
  } else {
    el.setAttribute(name, String(value));
  }
}

/**
 * Reactive prop application from a live reader. Handlers (`on*`) are
 * skipped — actions own those.
 */
export function bindActionProps(
  el: Element,
  read: () => Record<string, unknown>,
): void {
  const last: Record<string, unknown> = Object.create(null);
  effect(() => {
    const props = read();
    for (const name of Object.keys(last)) {
      if (!(name in props)) {
        delete last[name];
        el.removeAttribute(name);
      }
    }
    for (const [name, value] of Object.entries(props)) {
      if (name.startsWith("on")) continue;
      if (isAriaIdrefAttribute(name)) continue;
      // Assignable IDL props always write: user typing bypasses this cache,
      // so a revert to the cached value would otherwise skip. Same-value
      // assignment is caret-safe.
      if (!ASSIGNABLE.has(name) && Object.is(value, last[name])) continue;
      last[name] = value;
      writeValue(
        el,
        name,
        value,
        ASSIGNABLE.has(name) || hasAccessor(el, name),
      );
    }
    syncAriaRefs(el, props, hostOfPart(el));
  });
}

/**
 * Reactive spread application from a live reader. Unlike
 * `bindActionProps`, `on*` function values attach as event listeners.
 */
export function bindSpread(
  el: Element,
  read: () => Record<string, unknown>,
): () => void {
  // Diff against applied values: getters on an old bag can read new state.
  const last: Record<string, unknown> = Object.create(null);
  const attached = new Map<string, EventListener>();
  // The most recent bag, published for action param thunks.
  const latest = signal<Record<string, unknown>>({});
  const attachedActions = new Set<string>();
  const hostClass = el.getAttribute("class") ?? "";
  let ownsClass = false;
  effect(() => {
    const props = read();
    for (const name of Object.keys(last)) {
      if (!(name in props) && !name.startsWith("on")) {
        delete last[name];
        if (name === "class" && ownsClass) {
          ownsClass = false;
          if (hostClass === "") el.removeAttribute("class");
          else el.setAttribute("class", hostClass);
        } else {
          el.removeAttribute(name);
        }
      }
    }
    const seen = new Set<string>();
    for (const [name, value] of Object.entries(props)) {
      if (name.startsWith("on")) {
        // Non-function `on*` values never become attributes: that would
        // write an inline handler (`onclick="…"`).
        if (typeof value !== "function" || name.length <= 2) continue;
        const key = name.slice(2).toLowerCase();
        const type = EVENT_ALIASES[key] ?? key;
        const listener = value as EventListener;
        seen.add(type);
        if (attached.get(type) !== listener) {
          const prev = attached.get(type);
          if (prev !== undefined) el.removeEventListener(type, prev);
          el.addEventListener(type, listener);
          attached.set(type, listener);
        }
        continue;
      }
      // Bag-carried actions are consumed by the attach pass below, not
      // written as attributes.
      if (name.startsWith("use:")) continue;
      if (isAriaIdrefAttribute(name)) continue;
      if (Object.is(value, last[name])) continue;
      last[name] = value;
      if (name === "class") {
        ownsClass = true;
        const incoming = typeof value === "string" ? value : "";
        const merged =
          hostClass === ""
            ? incoming
            : incoming === ""
              ? hostClass
              : classOf([hostClass, incoming]);
        if (merged === "") el.removeAttribute("class");
        else el.setAttribute("class", merged);
      } else if (name === "style") {
        if (typeof value === "string") {
          el.setAttribute("style", value);
        } else if (value !== null && typeof value === "object") {
          el.setAttribute(
            "style",
            toStyleString(value as Record<string, unknown>),
          );
        } else {
          el.removeAttribute("style");
        }
      } else {
        writeValue(
          el,
          name,
          value,
          ASSIGNABLE.has(name) || hasAccessor(el, name),
        );
      }
    }
    for (const [type, fn] of attached) {
      if (!seen.has(type)) {
        el.removeEventListener(type, fn);
        attached.delete(type);
      }
    }
    syncAriaRefs(el, props, hostOfPart(el));
    latest(props);
    // Bag-carried actions attach ONCE under untrack, so a later re-run
    // cannot unlink and restart them on every machine move.
    for (const name of Object.keys(props)) {
      if (!name.startsWith("use:") || name.length <= 4) continue;
      if (attachedActions.has(name)) continue;
      const action = (ACTIONS as Record<string, unknown>)[name.slice(4)];
      if (typeof action !== "function") continue;
      attachedActions.add(name);
      // Re-enter the element's scope: this effect can re-run after the
      // build, when no scope is active for `runAction`'s `own`.
      runInElement(el, () =>
        untrack(() =>
          runAction(el, action as never, () => {
            const entry = latest()[name];
            return typeof entry === "function" ? entry() : entry;
          }),
        ),
      );
    }
  });
  return () => {};
}
