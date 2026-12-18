/** Props are properties, not attributes; string attributes land in the same live prop. */

import { type OwnerScope, scope, signal } from "../core/signal.ts";
import { createScopeTable, type Factory, type Handle } from "./table.ts";
import {
  coerceBool,
  coerceInt,
  coerceJsonArray,
  coerceObjectArrayItems,
  coerceString,
} from "../props.ts";
import { adoptAriaRefs, clearAriaRefs, observeAriaRefs } from "../aria.ts";

/** Turns an attribute's string into the value the component reads. */
export type AttributeParser = (value: string | null) => unknown;

/** One parser per declared prop type; an attribute lands in the same live prop a property write reaches. */
export const attrParsers = {
  bool: (value: string | null): boolean | undefined => coerceBool(value, false),
  string: (value: string | null): string => coerceString(value),
  int: (value: string | null): number | undefined =>
    coerceInt(value, undefined),
  "string[]": (value: string | null): string[] =>
    coerceJsonArray(value, []) as string[],
  // Same plain-object filter `coerceWrite` applies to a host-written array,
  // so the attribute and property paths store the same shape.
  "object[]": (value: string | null): unknown[] =>
    coerceObjectArrayItems(coerceJsonArray(value, []), []),
} as const satisfies Record<string, AttributeParser>;

export interface ElementSpec {
  /** Property names. Each becomes a live read on `ctx.props`. */
  props?: readonly string[];
  /**
   * Attribute name to parser. Declaring one puts it in `observedAttributes`,
   * so writing the attribute updates the same prop a property write would.
   */
  attributes?: Readonly<Record<string, AttributeParser>>;
  /**
   * Builds the component. Runs inside the element's scope on every connection,
   * so an `effect` created here dies with the element.
   */
  build(context: BuildContext): void;
}

export interface BuildContext {
  /** The element itself. The bridge's root accessor wants exactly this. */
  readonly el: HTMLElement;
  /** The declared props. Every read is a live read of the current value. */
  readonly props: Readonly<Record<string, unknown>>;
  /** The scope for this connection. Pass it to `createMachine`. */
  readonly scope: OwnerScope;
  /** Resolve a handle to its instance, walking up the scope chain. */
  resolve<T>(handle: Handle): T | undefined;
  /** Instantiate (on first call) and register a handle in this scope. */
  watch<T>(handle: Handle, factory: Factory<T>, name?: string): T;
  /** Consume a handle from the nearest ancestor that provides it. */
  consume<T>(handle: Handle): T | undefined;
  /**
   * Whether a prop was written by the host (property or attribute) as
   * opposed to left at its coerced default. Machines use it to tell a
   * controlled value from a seed.
   */
  authored(name: string): boolean;
}

/** A readable-and-writable value; `signal()` gives one without a name here. */
type Signal = {
  (): unknown;
  (next: unknown): void;
};

/** The declared props of one element instance, as live signals. */
type PropStore = Map<string, Signal>;

/** Host-written prop names, vs coerced defaults (the controlled/uncontrolled split). */
const authoredProps = new WeakMap<HTMLElement, Set<string>>();

/** Each element's connection scope, entered by work running after the build. */
const elementScopes = new WeakMap<HTMLElement, OwnerScope>();
/** Per-element prop writers, so `writeProp` reaches names with no declared accessor. */
const writers = new WeakMap<object, (name: string, next: unknown) => void>();

/** Write through the element's store, marking authored; false when not (yet) a Spin element. */
export function writeProp(el: Element, name: string, value: unknown): boolean {
  const write = writers.get(el);
  if (write === undefined) return false;
  write(name, value);
  return true;
}

function ownerElement(node: Element): Element | undefined {
  for (
    let current: Element | null = node;
    current !== null;
    current = current.parentElement
  ) {
    if (elementScopes.has(current as HTMLElement)) return current;
  }
  return undefined;
}

/** The scope of the element owning `node` (a bag spread on an inner node belongs there). */
export function scopeOf(node: Element): OwnerScope | undefined {
  const owner = ownerElement(node);
  return owner === undefined ? undefined : elementScopes.get(owner as HTMLElement);
}

/** Run `fn` in the owning element's scope; a detached fragment has none and runs as-is. */
export function runInElement<T>(el: Element, fn: () => T): T {
  const owner = scopeOf(el);
  return owner === undefined ? fn() : owner.run(fn);
}

export function hostOfPart(node: Element): Element {
  return ownerElement(node) ?? node;
}

function authoredFor(el: HTMLElement): Set<string> {
  let set = authoredProps.get(el);
  if (!set) authoredProps.set(el, (set = new Set()));
  return set;
}

/** Per-tag counters for generated ids: uniqueness per load is what part-id scoping needs. */
const idCounters = new Map<string, number>();

/** A unique id for a `tag` instance, used when the author sets no `id`. */
export function uniqueId(tag: string): string {
  const next = (idCounters.get(tag) ?? 0) + 1;
  idCounters.set(tag, next);
  return `${tag}-${next}`;
}

/** Register `tag`; `build` runs in the element's scope on every connection. */
export function define(tag: string, spec: ElementSpec): void {
  // No DOM (SSR): static imports still run the module, registration is a no-op.
  if (
    typeof customElements === "undefined" ||
    typeof HTMLElement === "undefined"
  ) {
    return;
  }
  const propNames = spec.props ?? [];
  const propNameSet = new Set(propNames);
  const parsers = spec.attributes ?? {};
  const observed: Record<
    string,
    { readonly prop: string; readonly parser: AttributeParser }
  > = {};
  for (const [prop, parser] of Object.entries(parsers)) {
    observed[prop] = { prop, parser };
    const lower = prop.toLowerCase();
    if (lower !== prop) observed[lower] = { prop, parser };
    const kebab = prop.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`);
    if (kebab !== prop && kebab !== lower) observed[kebab] = { prop, parser };
  }
  // Per-instance store, created on first touch (a pre-upgrade write must survive).
  const stores = new WeakMap<HTMLElement, PropStore>();

  function storeFor(el: HTMLElement): PropStore {
    let store = stores.get(el);
    if (!store) stores.set(el, (store = new Map()));
    return store;
  }

  // Seed declared props so a first spread subscribes to keys written later.
  function seedProps(el: HTMLElement): void {
    const store = storeFor(el);
    for (const name of propNames) {
      if (!store.has(name)) store.set(name, signal<unknown>(undefined));
    }
  }

  function propFor(el: HTMLElement, name: string): Signal {
    const store = storeFor(el);
    let value = store.get(name);
    if (!value) store.set(name, (value = signal<unknown>(undefined)));
    return value;
  }

  function propsFor(el: HTMLElement): Readonly<Record<string, unknown>> {
    return new Proxy({} as Record<string, unknown>, {
      get: (_target, key) =>
        typeof key === "string" ? propFor(el, key)() : undefined,
      // Only set keys enumerate; an unset key must not spread-shadow script seeds with `undefined`.
      has: (_target, key) => typeof key === "string" && storeFor(el).has(key),
      ownKeys: () => {
        const store = storeFor(el);
        const out: string[] = [];
        for (const name of propNames) {
          const sig = store.get(name);
          if (sig !== undefined && sig() !== undefined) out.push(name);
        }
        for (const name of store.keys()) {
          if (!propNameSet.has(name)) out.push(name);
        }
        return out;
      },
      getOwnPropertyDescriptor: () => ({
        configurable: true,
        enumerable: true,
      }),
    });
  }

  class Component extends HTMLElement {
    #scope: OwnerScope | undefined;

    constructor() {
      super();
      // Pre-upgrade writes shadow the accessor as own properties; move them into the store.
      for (const name of propNames) {
        const own = Object.getOwnPropertyDescriptor(this, name);
        if (own === undefined || own.get !== undefined || own.set !== undefined)
          continue;
        const value = own.value;
        delete (this as unknown as Record<string, unknown>)[name];
        authoredFor(this).add(name);
        propFor(this, name)(coerceWrite(name, value));
      }
      writers.set(this, (name, next) => {
        authoredFor(this).add(name);
        propFor(this, name)(coerceWrite(name, next));
      });
    }

    connectedCallback(): void {
      // A live scope means a move's reconnect, not a first mount: reuse it.
      if (this.#scope !== undefined) return;
      // Custom elements default inline and collapse around their output;
      // default to block only when no class/cascade already placed the host.
      if (this.style.display === "") {
        const view = this.ownerDocument.defaultView;
        const placed =
          typeof view?.getComputedStyle === "function"
            ? view.getComputedStyle(this).display
            : "inline";
        if (placed === "inline") this.style.display = "block";
      }
      const parentScope =
        this.parentElement !== null ? scopeOf(this.parentElement) : undefined;
      const owner = scope(parentScope);
      this.#scope = owner;
      elementScopes.set(this, owner);
      const table = createScopeTable(owner, this);
      for (const [attr, entry] of Object.entries(observed)) {
        if (authoredFor(this).has(entry.prop)) continue;
        if (!this.hasAttribute(attr)) continue;
        authoredFor(this).add(entry.prop);
        propFor(this, entry.prop)(entry.parser(this.getAttribute(attr)));
      }
      owner.run(() => {
        seedProps(this);
        spec.build({
          el: this,
          props: propsFor(this),
          scope: owner,
          resolve: (handle) => table.resolve(handle),
          watch: (handle, factory, name) => {
            const peers = (
              table as unknown as { namesOf(handle: object): readonly string[] }
            ).namesOf(handle);
            if (
              (name ?? "") === "" &&
              peers.length > 0 &&
              !peers.includes("")
            ) {
              throw new Error(
                `[spin] ${tag}: two bindings share one machine; pass a binding name`,
              );
            }
            return table.watch(handle, factory, name);
          },
          consume: (handle) => table.consume(handle),
          authored: (name) => authoredFor(this).has(name),
        });
      });
      adoptAriaRefs(this);
      observeAriaRefs(this);
    }

    disconnectedCallback(): void {
      // Dispose deferred past a microtask so a move's reconnect reuses the scope.
      queueMicrotask(() => {
        if (this.isConnected) return;
        this.#scope?.dispose();
        this.#scope = undefined;
        clearAriaRefs(this);
      });
    }

    attributeChangedCallback(
      name: string,
      _previous: string | null,
      next: string | null,
    ): void {
      const entry = observed[name];
      if (entry === undefined) return;
      authoredFor(this).add(entry.prop);
      propFor(this, entry.prop)(entry.parser(next));
    }
  }

  /** Coerce a host write by the prop's parser: strings take the attribute grammar; a non-string `object[]` write keeps only plain objects. */
  function coerceWrite(name: string, next: unknown): unknown {
    const parser = parsers[name];
    if (parser === undefined) return next;
    if (typeof next === "string") return parser(next);
    if (parser !== attrParsers["object[]"]) return next;
    return coerceObjectArrayItems(next, []);
  }

  for (const name of propNames) {
    Object.defineProperty(Component.prototype, name, {
      get(this: HTMLElement) {
        return propFor(this, name)();
      },
      set(this: HTMLElement, next: unknown) {
        authoredFor(this).add(name);
        propFor(this, name)(coerceWrite(name, next));
      },
      configurable: true,
      enumerable: true,
    });
  }

  Object.defineProperty(Component, "observedAttributes", {
    value: Object.keys(observed),
    configurable: true,
  });

  // HMR re-runs the module; the first registration wins (a duplicate define throws).
  if (customElements.get(tag) !== undefined) return;
  customElements.define(tag, Component);
}
