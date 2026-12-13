import { effect, own, scope } from "../core/signal.ts";

const COMMENT_NODE = 8;
const TEXT_NODE = 3;
const BG_RE = /^bg-(.+)$/;

export function bindText(node: Text, get: () => unknown): void {
  let last: unknown;
  effect(() => {
    const v = get();
    if (v !== last) {
      last = v;
      node.data = v == null ? "" : String(v);
    }
  });
}

/** Resolve strings/condition-objects to a class string. Last write wins per CSS-property family, so `["px-2", {"px-4": on}]` never strands both. */
export function classOf(classes: unknown): string {
  const out: string[] = [];
  const keys: (string | null)[] = [];
  const groupOf = (core: string): string | null => {
    let match: RegExpMatchArray | null;
    // Recipes utilities: u-<prop>_<value>, one class per property.
    if (core.startsWith("u-")) {
      const cut = core.indexOf("_", 2);
      if (cut > 2) return `u:${core.slice(2, cut)}`;
    }
    if (BG_RE.exec(core) !== null) return "bg";
    if (/^text-(left|center|right|justify|start|end)$/.exec(core) !== null) return "text-align";
    if (/^text-(.+)$/.exec(core) !== null) return "text-color";
    if (/^type-(.+)$/.exec(core) !== null) return "type";
    if (/^opacity-\d+$/.exec(core) !== null) return "opacity";
    if (/^cursor-(.+)$/.exec(core) !== null) return "cursor";
    if (/^-?scale-(.+)$/.exec(core) !== null) return "scale";
    if (/^-?rotate-(.+)$/.exec(core) !== null) return "rotate";
    if (/^shadow(?:-(.+))?$/.exec(core) !== null) return "shadow";
    if (/^rounded(?:-(none|sm|md|lg|xl|2xl|3xl|full))?$/.exec(core) !== null) return "rounded";
    if (/^border(?:-(0|2|4|8))?$/.exec(core) !== null) return "border-width";
    if (/^border-(solid|dashed|dotted|double|none)$/.exec(core) !== null) return "border-style";
    if (/^border-(?!t$|r$|b$|l$|x$|y$|s$|e$|t-|r-|b-|l-|x-|y-|s-|e-)(.+)$/.exec(core) !== null) {
      return "border-color";
    }
    match = /^(p|px|py|pt|pr|pb|pl|ps|pe|m|mx|my|mt|mr|mb|ml|ms|me|gap|gap-x|gap-y|w|h|min-w|max-w|min-h|max-h|z)-(.+)$/.exec(core);
    if (match !== null) return match[1] as string;
    if (/^(block|inline-block|inline|flex|inline-flex|grid|inline-grid|contents|hidden)$/.exec(core) !== null) {
      return "display";
    }
    if (/^(static|relative|absolute|fixed|sticky)$/.exec(core) !== null) return "position";
    return null;
  };
  const push = (text: string): void => {
    for (const token of text.split(/\s+/)) {
      if (token.length === 0) continue;
      const cut = token.lastIndexOf(":");
      const variant = cut === -1 ? "" : token.slice(0, cut + 1);
      const core = cut === -1 ? token : token.slice(cut + 1);
      const group = groupOf(core);
      if (group === null) {
        out.push(token);
        keys.push(null);
        continue;
      }
      const conflictKey = variant + group;
      // A neutral fill also drops the evicted fill's `text-on-<fill>` ink.
      const fill = BG_RE.exec(core)?.[1];
      for (let index = out.length - 1; index >= 0; index--) {
        if (keys[index] === conflictKey) {
          if (fill !== undefined && group === "bg" && (fill === "surface" || fill.startsWith("surface-") || fill === "transparent")) {
            const prevFill = BG_RE.exec((out[index] as string).slice(variant.length))?.[1];
            if (prevFill !== undefined) {
              const inkKey = `${variant}text-on-${prevFill}`;
              const at = out.indexOf(inkKey);
              if (at !== -1) {
                out.splice(at, 1);
                keys.splice(at, 1);
                if (at <= index) index -= 1;
              }
            }
          }
          out.splice(index, 1);
          keys.splice(index, 1);
        }
      }
      out.push(token);
      keys.push(conflictKey);
    }
  };
  const part = (value: unknown): void => {
    if (typeof value === "string") {
      push(value);
      return;
    }
    if (Array.isArray(value)) {
      for (const item of value) part(item);
      return;
    }
    if (value !== null && typeof value === "object") {
      for (const [name, condition] of Object.entries(value)) {
        if (!condition) continue;
        push(name);
      }
    }
  };
  part(classes);
  return out.join(" ");
}

export function bindAttr(el: Element, name: string, get: () => unknown): void {
  let last: unknown = Symbol("init");
  effect(() => {
    const v = get();
    if (Object.is(v, last)) return;
    last = v;
    if (v === undefined || v === null || v === false) {
      el.removeAttribute(name);
    } else if (v === true) {
      el.setAttribute(name, "");
    } else {
      el.setAttribute(name, String(v));
    }
  });
}

export function bindProp(el: Element, name: string, get: () => unknown): void {
  const view = el as unknown as Record<string, unknown>;
  effect(() => {
    view[name] = get();
  });
}

export function bindDynamic(
  el: Element,
  name: string,
  get: () => unknown,
): void {
  const isCustom = el.tagName.includes("-");
  if (isCustom) bindProp(el, name, get);
  else bindAttr(el, name, get);
}

export interface Writable<T> {
  (): T;
  set(next: T): void;
}

export interface Binding {
  pull(): void;
  stop(): void;
}

/** Two-way `input` binding: element reads flow to `source`, source writes flow back. */
function bindTwoWay<T>(
  el: Element,
  source: Writable<T>,
  readEl: () => T,
  writeEl: (next: T) => void,
): Binding {
  let last = source();
  writeEl(last);
  const pull = (): void => {
    const next = source() as T;
    if (next === last) return;
    last = next;
    if (readEl() !== next) writeEl(next);
  };
  const onInput = (): void => {
    const next = readEl();
    if (next === last) return;
    last = next;
    source.set(next);
  };
  el.addEventListener("input", onInput);
  const owner = scope();
  owner.run(() => effect(pull));
  const stop = (): void => {
    el.removeEventListener("input", onInput);
    owner.dispose();
  };
  try {
    own(stop);
  } catch {
    // No scope is active. The caller owns the binding.
  }
  return { pull, stop };
}

export function bindValue(el: Element, source: Writable<string>): Binding {
  const view = el as unknown as Record<string, unknown>;
  return bindTwoWay(el, source, () => view["value"] as string, (next) => {
    view["value"] = next;
  });
}

export function bindChecked(
  el: HTMLInputElement,
  source: Writable<boolean>,
): Binding {
  return bindTwoWay(el, source, () => el.checked, (next) => {
    el.checked = next;
  });
}

// Light-DOM transclusion (presets style light DOM, so no shadow DOM).
// Comments stay in place: host frameworks park reconciliation markers there.
// A reconnect rebuilds after the first build moved children into output, so
// the first projection is cached per element and replayed on reconnect.
const projectedSlots = new WeakMap<HTMLElement, Map<string, Node[]>>();
export function projectSlots(el: HTMLElement): Map<string, Node[]> {
  const cached = projectedSlots.get(el);
  if (cached !== undefined) {
    for (const node of [...el.childNodes]) {
      if (node.nodeType === COMMENT_NODE) continue;
      el.removeChild(node);
    }
    return cached;
  }
  const groups = new Map<string, Node[]>();
  for (const node of [...el.childNodes]) {
    if (node.nodeType === COMMENT_NODE) continue;
    const name = node instanceof Element ? node.getAttribute("slot") ?? "" : "";
    const group = groups.get(name);
    if (group !== undefined) group.push(node);
    else groups.set(name, [node]);
    el.removeChild(node);
  }
  for (const [name, list] of groups) {
    if (list.every((node) => node.nodeType === TEXT_NODE && (node.textContent ?? "").trim() === "")) {
      groups.delete(name);
    }
  }
  projectedSlots.set(el, groups);
  return groups;
}

/**
 * Places assigned nodes (moved, never cloned — state and listeners travel)
 * before `anchor`, or the fallback nodes when nothing was assigned.
 */
export function placeSlot(
  host: Node,
  anchor: Comment,
  assigned: Node[] | undefined,
  fallback: Node[],
): void {
  const nodes = assigned !== undefined && assigned.length > 0
    ? assigned
    : (fallback ?? []);
  for (const n of nodes) {
    if (n.parentNode !== host || n.nextSibling !== anchor) {
      host.insertBefore(n, anchor);
    }
  }
}
