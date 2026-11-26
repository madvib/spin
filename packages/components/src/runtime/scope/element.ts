/**
 * Custom elements: a scope per connection, and props that survive both sides.
 *
 * Props are properties, not attributes — an attribute is a string and a machine
 * needs objects. Attributes are supported for the primitives that are strings,
 * and land in the same live prop a property write would.
 */

import { type OwnerScope, scope, signal } from "../core/signal.ts";
import {
  createScopeTable,
  type Factory,
  type Handle,
  type ScopeTable,
} from "./table.ts";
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

/**
 * The scope grammar's attribute parsers, one per declared prop type. The
 * plugin emits an `attributes` map from these so an attribute written at
 * any time — a framework's string prop, or a later setAttribute — lands in
 * the same live prop a property write reaches. Kept beside the element
 * definition that consumes them, not beside the grammar that mirrors them.
 */
export const attrParsers = {
  bool: (value: string | null): boolean | undefined => coerceBool(value, false),
  string: (value: string | null): string => coerceString(value),
  int: (value: string | null): number | undefined =>
    coerceInt(value, undefined),
  "string[]": (value: string | null): string[] =>
    coerceJsonArray(value, []) as string[],
  "object[]": (value: string | null): unknown[] => coerceJsonArray(value, []),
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
  watch<T>(
    handle: Handle,
    factory: Factory<T>,
    commands?: readonly string[],
    name?: string,
  ): T;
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

/**
 * Props the host actually WROTE — as a property set or an attribute — as
 * opposed to coerced defaults. This is the distinction controlled
 * components live on: a `defaultOpen` seeds, an authored `open` alternates.
 * Without it every declared prop reads as "set", because coercion
 * materializes a default for all of them, and a machine can never tell the
 * two apart. A controlled/uncontrolled pair does this at the prop layer
 * (`value` vs `defaultValue`); the element is where it lands here.
 */
const authoredProps = new WeakMap<HTMLElement, Set<string>>();

/** Each element's connection scope, so work that runs later — a binding
 * re-applying after the element left the build — still enters it. */
const elementScopes = new WeakMap<HTMLElement, OwnerScope>();
/** Per-element prop writers, registered at construction. `writeProp` reaches
 * the element's own store even for names no accessor was declared for. */
const writers = new WeakMap<object, (name: string, next: unknown) => void>();

/**
 * Write a prop through the element's store, marking it authored. Returns
 * false when `el` is not a Spin element (or predates its upgrade), so the
 * caller falls back to a plain property write the constructor picks up.
 */
export function writeProp(el: Element, name: string, value: unknown): boolean {
  const write = writers.get(el);
  if (write === undefined) return false;
  write(name, value);
  return true;
}

/** The scope of the element that owns `node`: a recipe's markup renders
 * inside its custom element, so a bag spread on an inner node belongs to that
 * element's scope. */
export function scopeOf(node: Element): OwnerScope | undefined {
  for (
    let current: Element | null = node;
    current !== null;
    current = current.parentElement
  ) {
    const owner = elementScopes.get(current as HTMLElement);
    if (owner !== undefined) return owner;
  }
  return undefined;
}

/** Runs `fn` inside the owning element's scope, so what it creates is owned
 * and disposed with the element. Outside an element (a detached fragment)
 * there is no scope to enter, and `fn` runs as-is. */
export function runInElement<T>(el: Element, fn: () => T): T {
  const owner = scopeOf(el);
  return owner === undefined ? fn() : owner.run(fn);
}

export function hostOfPart(node: Element): Element {
  for (
    let current: Element | null = node;
    current !== null;
    current = current.parentElement
  ) {
    if (elementScopes.has(current as HTMLElement)) return current;
  }
  return node;
}

function authoredFor(el: HTMLElement): Set<string> {
  let set = authoredProps.get(el);
  if (!set) authoredProps.set(el, (set = new Set()));
  return set;
}

/** Per-tag counters for generated element ids. Page-load scoped: uniqueness
 * is what part-id scoping needs, stability across loads is not. */
const idCounters = new Map<string, number>();

/**
 * A unique id for a `tag` instance. Used when the author sets no `id`: the
 * machine scopes part ids (and aria references) by its own id, so two
 * id-less `<spin-accordion>` elements would otherwise share every part id.
 */
export function uniqueId(tag: string): string {
  const next = (idCounters.get(tag) ?? 0) + 1;
  idCounters.set(tag, next);
  return `${tag}-${next}`;
}

/**
 * Registers `tag` as a custom element built by `spec`.
 *
 * `build` runs inside the element's scope on every connection, so every effect
 * it creates dies with the element.
 */
export function define(tag: string, spec: ElementSpec): void {
  // SSR modules import `spin/components` statically so the client registers
  // elements before hydration (preventing frameworks like React 19 from
  // stringifying object props before upgrade). No-op when no DOM exists.
  if (
    typeof customElements === "undefined" ||
    typeof HTMLElement === "undefined"
  ) {
    return;
  }
  const propNames = spec.props ?? [];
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
  // A store per instance, created on first touch, so a property written before
  // upgrade is still the value `build` reads.
  const stores = new WeakMap<HTMLElement, PropStore>();

  function storeFor(el: HTMLElement): PropStore {
    let store = stores.get(el);
    if (!store) stores.set(el, (store = new Map()));
    return store;
  }

  // Declared props are materialized at build: the bridge spreads `props`
  // inside its sync effect, and a spread only subscribes to keys that exist
  // when it runs. A prop written after first spread would land in the store
  // but never invalidate the effect, so host-written `items` would never
  // reach the machine. Seeding every declared prop (as `undefined`) makes
  // the keys exist before the first spread subscribes.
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
      // Only keys with a value set — by the host, or by the constructor's
      // pre-upgrade pickup — enumerate. The script's own seed
      // (`splitter({...})` in the recipe) spreads first, so a seeded
      // `undefined` here would shadow it and the machine would construct
      // with no panels. Unset keys stay readable (`get` materializes
      // them) but do not spread; the bridge subscribes to set keys plus
      // whatever the host writes later.
      has: (_target, key) => typeof key === "string" && storeFor(el).has(key),
      ownKeys: () => {
        const store = storeFor(el);
        const out: string[] = [];
        for (const name of propNames) {
          const sig = store.get(name);
          if (sig !== undefined && sig() !== undefined) out.push(name);
        }
        for (const name of store.keys()) {
          if (!propNames.includes(name)) out.push(name);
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
    #table: ScopeTable | undefined;

    constructor() {
      super();
      // A property written before the upgrade shadowed the accessor with
      // a plain own property: the store never saw it, and the build read
      // an empty prop. Move those values into the store and drop the
      // shadow, so `build` reads what the host wrote.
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
      // A move disconnects then reconnects the same node: rebuilding
      // would duplicate the element's own output beside itself, and the
      // projection that moved it already placed its light DOM. A live
      // scope means this is that move, not a first mount.
      if (this.#scope !== undefined) return;
      // A host with no display of its own renders inline and collapses
      // around its output, so the upgrade defaults it to block — but only
      // when the cascade has not already placed it. A class like `flex`
      // on the tag is the author's layout; stomping it with an inline
      // `block` would unwind it, so the computed display decides. A DOM
      // without computed style (happy-dom) keeps the plain default.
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
      this.#table = table;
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
          watch: (handle, factory, commands, name) => {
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
            return table.watch(handle, factory, commands, name);
          },
          consume: (handle) => table.consume(handle),
          authored: (name) => authoredFor(this).has(name),
        });
      });
      adoptAriaRefs(this);
      observeAriaRefs(this);
    }

    disconnectedCallback(): void {
      // A move's disconnect is followed by its reconnect before anything
      // else runs: disposing synchronously would kill a scope that is
      // about to be reused. Dispose only once still detached.
      queueMicrotask(() => {
        if (this.isConnected) return;
        this.#scope?.dispose();
        this.#scope = undefined;
        this.#table = undefined;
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

  /**
   * The property-write boundary. A host's write coerces through the runtime's
   * prop grammar, so the store holds grammar-shaped values whichever boundary
   * the host wrote through. String writes take the component's own parser (the
   * attribute path's grammar, verbatim); a host-written object or array takes
   * the object-array branch: plain objects survive, everything else is dropped.
   */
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

  // HMR re-runs the module (cache-busted `?t=` query): the tag is already
  // live, and a second define throws. The first registration wins; a real
  // rename is a new tag, so nothing versioned is lost.
  if (customElements.get(tag) !== undefined) return;
  customElements.define(tag, Component);
}
