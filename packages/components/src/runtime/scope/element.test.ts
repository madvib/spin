import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { parseHTML } from "@spinjs/components/testing";

// The shim installs its own globals. Declaring them here, rather than in the
// package, is what keeps linkedom's `Window` out of the shared program.
import { attrParsers, define } from "./element.ts";
import { effect, signal } from "../core/signal.ts";
import { bindSpread } from "../directives/spread.ts";

/**
 * The element's tests are about lifetime, not rendering.
 *
 * None of them call `scope.run` around their own effects. That is the point:
 * `define` owns what `build` creates, so a component does not have to know a
 * scope exists. A test that wrapped its own effect in `scope.run` would pass
 * whether or not `connectedCallback` disposed anything, and the twenty-cycle
 * test would be a tombstone with a number in it.
 */

/**
 * linkedom, not happy-dom: it needs no `--allow-env`, so the package's own
 * `deno test --allow-read` task runs these unchanged.
 *
 * `define` resolves the registry and the base class when it is called, not when
 * it is imported, so installing the globals here is enough and the imports
 * stay static.
 */
const { window } = parseHTML("<!doctype html><html><body></body></html>");
// linkedom's own types, deliberately not cast to the browser's. Casting them
// to `typeof globalThis.HTMLElement` manufactured a second `Window` in this
// program the moment any other package joined the check. The shim is a
// different DOM and says so; the runtime is written against the subset both
// agree on.
const { document, customElements, HTMLElement, Element, Node } = window;
Object.assign(globalThis, {
  document,
  customElements,
  HTMLElement,
  Element,
  Node,
});

test("a property set before connection is the value the component reads", () => {
  define("spin-before", {
    props: ["label"],
    build({ el, props }) {
      effect(() => {
        el.textContent = String(props.label);
      });
    },
  });

  const el = document.createElement("spin-before") as HTMLElement & {
    label?: string;
  };
  el.label = "set-early";
  document.body.appendChild(el);

  deepStrictEqual(el.textContent, "set-early");
});

test("a property set after connection updates what the component renders", () => {
  define("spin-after", {
    props: ["label"],
    build({ el, props }) {
      effect(() => {
        el.textContent = String(props.label);
      });
    },
  });

  const el = document.createElement("spin-after") as HTMLElement & {
    label?: string;
  };
  el.label = "first";
  document.body.appendChild(el);
  deepStrictEqual(el.textContent, "first");

  el.label = "second";
  deepStrictEqual(el.textContent, "second");
});

test("a prop read inside an effect re-runs when the property changes", () => {
  let runs = 0;

  define("spin-effect", {
    props: ["count"],
    build({ props }) {
      effect(() => {
        props.count;
        runs++;
      });
    },
  });

  const el = document.createElement("spin-effect") as HTMLElement & {
    count?: number;
  };
  el.count = 0;
  document.body.appendChild(el);
  deepStrictEqual(runs, 1);

  el.count = 1;
  deepStrictEqual(runs, 2);
});

test("a primitive attribute reaches the component as a parsed value", () => {
  define("spin-attribute", {
    attributes: {
      disabled: (value) => value === "true",
      level: (value) => Number(value),
    },
    build({ el, props }) {
      effect(() => {
        el.setAttribute("seen", `${props.disabled}:${props.level}`);
      });
    },
  });

  const el = document.createElement("spin-attribute");
  el.setAttribute("disabled", "true");
  el.setAttribute("level", "3");
  document.body.appendChild(el);

  deepStrictEqual(el.getAttribute("seen"), "true:3");

  // The parser is the component's, so a later write is parsed the same way and
  // lands in the same prop a property write would.
  el.setAttribute("disabled", "false");
  deepStrictEqual(el.getAttribute("seen"), "false:3");
});

test("twenty connect and disconnect cycles leave nothing live", async () => {
  const source = signal(0);
  let runs = 0;

  define("spin-twenty", {
    build({ el }) {
      effect(() => {
        runs++;
        el.textContent = String(source());
      });
    },
  });

  for (let i = 0; i < 20; i++) {
    const el = document.createElement("spin-twenty");
    document.body.appendChild(el);
    document.body.removeChild(el);
    // The disconnect's disposal lands on a microtask: flush it before
    // the next cycle so each iteration starts clean.
    await Promise.resolve();
  }

  deepStrictEqual(runs, 20);

  // The source outlives every element, so this write is the only thing that can
  // tell a cascade from twenty independent leaks.
  source(1);

  deepStrictEqual(runs, 20);
});

test("moving an element keeps its build and its scope", () => {
  const source = signal(0);
  let runs = 0;

  define("spin-reconnect", {
    build({ el }) {
      effect(() => {
        runs++;
        el.textContent = String(source());
      });
    },
  });

  const el = document.createElement("spin-reconnect");
  document.body.appendChild(el);
  document.body.removeChild(el);
  document.body.appendChild(el);

  deepStrictEqual(runs, 1);

  // The same live connection answers: a move is not a remount.
  source(1);
  deepStrictEqual(runs, 2);
  deepStrictEqual(el.textContent, "1");
});

test("a removed element disposes its scope once detached", async () => {
  const scopes: object[] = [];

  define("spin-scope", {
    build({ scope }) {
      scopes.push(scope);
    },
  });

  const el = document.createElement("spin-scope");
  document.body.appendChild(el);
  document.body.removeChild(el);
  // A synchronous re-append is a move and keeps the scope: only a
  // detachment that survives the microtask disposes.
  document.body.appendChild(el);

  deepStrictEqual(scopes.length, 1);

  document.body.removeChild(el);
  await Promise.resolve();
  document.body.appendChild(el);

  deepStrictEqual(scopes.length, 2);
  deepStrictEqual(scopes[0] === scopes[1], false);
});

test("a malformed JSON array attribute lands as empty rather than throwing", () => {
  define("spin-malformed", {
    attributes: {
      tags: attrParsers["string[]"],
      items: attrParsers["object[]"],
    },
    build({ el, props }) {
      effect(() => {
        el.setAttribute(
          "seen",
          `${JSON.stringify(props.tags)}|${JSON.stringify(props.items)}`,
        );
      });
    },
  });

  const el = document.createElement("spin-malformed");
  el.setAttribute("tags", "not-json");
  el.setAttribute("items", "{oops");
  document.body.appendChild(el);

  deepStrictEqual(el.getAttribute("seen"), "[]|[]");
});

test("a host-written object/array arrives coerced, not raw, at the channel", () => {
  define("spin-host-array", {
    props: ["items"],
    attributes: {
      items: attrParsers["object[]"],
    },
    build({ el, props }) {
      effect(() => {
        el.setAttribute("seen", JSON.stringify(props.items));
      });
    },
  });

  const el = document.createElement("spin-host-array") as HTMLElement & {
    items?: unknown;
  };
  el.items = [{ value: "a" }, null, "junk", ["nested"]];
  document.body.appendChild(el);

  // The syntax layer's object-array grammar: plain objects survive, the rest drop.
  deepStrictEqual(el.getAttribute("seen"), JSON.stringify([{ value: "a" }]));

  el.items = [{ value: "b" }];
  deepStrictEqual(el.getAttribute("seen"), JSON.stringify([{ value: "b" }]));
});

test("a host-written JSON string property arrives parsed at the channel", () => {
  define("spin-host-string", {
    props: ["items"],
    attributes: {
      items: attrParsers["object[]"],
    },
    build({ el, props }) {
      effect(() => {
        el.setAttribute("seen", JSON.stringify(props.items));
      });
    },
  });

  const el = document.createElement("spin-host-string") as HTMLElement & {
    items?: unknown;
  };
  el.items = JSON.stringify([{ value: "a" }]);
  document.body.appendChild(el);

  deepStrictEqual(el.getAttribute("seen"), JSON.stringify([{ value: "a" }]));
});

test("a nested element consumes its ancestor's watched handle and disposes cleanly", async () => {
  const count = signal(0);
  const counter = {
    get count() {
      return count();
    },
    increment() {
      count(count() + 1);
    },
  };
  define("test-provider", {
    build({ watch }) {
      watch(counter, () => ({
        api: counter,
        dispose: undefined,
      }));
    },
  });
  define("test-consumer", {
    build({ el, consume }) {
      const shared = consume<typeof counter>(counter);
      effect(() => {
        el.textContent = `count:${shared?.count ?? -1}`;
      });
    },
  });

  const provider = document.createElement("test-provider");
  const wrapper = document.createElement("div");
  const consumer = document.createElement("test-consumer");
  wrapper.appendChild(consumer);
  provider.appendChild(wrapper);
  document.body.appendChild(provider);

  deepStrictEqual(consumer.textContent, "count:0");

  counter.increment();
  deepStrictEqual(consumer.textContent, "count:1");

  document.body.removeChild(provider);
  // Disposal lands on a microtask: the write in between still reaches
  // the live scope, the one after does not.
  await Promise.resolve();
  counter.increment();
  deepStrictEqual(consumer.textContent, "count:1");
});

test("projected slots survive a detach past a microtask and a reconnect", async () => {
  const { projectSlots, placeSlot } = await import("../directives/bind.ts");
  define("test-slots", {
    build({ el }) {
      const groups = projectSlots(el as HTMLElement);
      const primary = document.createElement("section");
      primary.setAttribute("data-part", "primary");
      const secondary = document.createElement("section");
      secondary.setAttribute("data-part", "secondary");
      el.appendChild(primary);
      el.appendChild(secondary);
      const anchorA = document.createComment("slot:primary");
      const anchorB = document.createComment("slot:secondary");
      const anchorC = document.createComment("slot:default");
      primary.appendChild(anchorA);
      secondary.appendChild(anchorB);
      el.appendChild(anchorC);
      placeSlot(primary, anchorA, groups.get("primary"), []);
      placeSlot(secondary, anchorB, groups.get("secondary"), []);
      placeSlot(el, anchorC, groups.get(""), []);
    },
  });

  const host = document.createElement("test-slots");
  const first = document.createElement("div");
  first.setAttribute("slot", "primary");
  first.textContent = "alpha";
  const second = document.createElement("div");
  second.setAttribute("slot", "secondary");
  second.textContent = "beta";
  const rest = document.createElement("p");
  rest.textContent = "gamma";
  host.appendChild(first);
  host.appendChild(second);
  host.appendChild(rest);
  document.body.appendChild(host);

  const section = (part: string): Element | null =>
    host.querySelector(`[data-part="${part}"]`);
  deepStrictEqual(section("primary")?.textContent, "alpha");
  deepStrictEqual(section("secondary")?.textContent, "beta");

  document.body.removeChild(host);
  await new Promise((resolve) => setTimeout(resolve, 10));
  document.body.appendChild(host);

  deepStrictEqual(section("primary")?.textContent, "alpha");
  deepStrictEqual(section("secondary")?.textContent, "beta");
  deepStrictEqual(
    [...host.childNodes].filter((node) => node.nodeType !== 8).length,
    3,
  );
});

test("a watched handle returns the same named instance within one component", () => {
  const handle = {};
  let fired = false;
  let first: { fire(): void } | undefined;
  let again: { fire(): void } | undefined;
  define("test-command-bridge", {
    build({ watch }) {
      first = watch(
        handle,
        () => ({
          fire() {
            fired = true;
          },
        }),
        "one",
      );
      again = watch(
        handle,
        () => ({
          fire() {
            fired = false;
          },
        }),
        "one",
      );
    },
  });
  const el = document.createElement("test-command-bridge");
  document.body.appendChild(el);
  deepStrictEqual(again === first, true);
  first?.fire();
  deepStrictEqual(fired, true);
  document.body.removeChild(el);
});

test("define is a no-op during SSR when customElements and HTMLElement are absent", () => {
  const g = globalThis as Record<string, unknown>;
  const savedCE = g.customElements;
  const savedEl = g.HTMLElement;
  try {
    g.customElements = undefined;
    g.HTMLElement = undefined;
    let built = false;
    define("test-ssr-noop", {
      props: ["items"],
      build() {
        built = true;
      },
    });
    deepStrictEqual(built, false);
  } finally {
    g.customElements = savedCE;
    g.HTMLElement = savedEl;
  }
  deepStrictEqual(customElements.get("test-ssr-noop"), undefined);
});

test("connectedCallback keeps mounted and external ARIA refs when an internal part is omitted", () => {
  define("test-aria-prune", {
    build({ el }) {
      const trigger = el.ownerDocument.createElement("button");
      trigger.setAttribute("data-scope", "select");
      trigger.setAttribute(
        "aria-labelledby",
        "select:s1:label select:s1:value-text external-heading",
      );
      const valueText = el.ownerDocument.createElement("span");
      valueText.id = "select:s1:value-text";
      valueText.setAttribute("data-part", "value-text");
      const solo = el.ownerDocument.createElement("button");
      solo.setAttribute("data-scope", "color-picker");
      solo.id = "color-picker:c1:trigger";
      solo.setAttribute("data-part", "trigger");
      solo.setAttribute(
        "aria-labelledby",
        "color-picker:c1:label external-heading",
      );
      el.append(trigger, valueText, solo);
    },
  });
  const host = document.createElement("test-aria-prune");
  document.body.appendChild(host);
  const [trigger, solo] = [...host.querySelectorAll("button")];
  deepStrictEqual(
    trigger!.getAttribute("aria-labelledby"),
    "select:s1:value-text external-heading",
  );
  deepStrictEqual(solo!.getAttribute("aria-labelledby"), "external-heading");
  host.remove();
});

test("a remount adopts current authored ARIA refs instead of the previous mount's refs", async () => {
  define("test-aria-remount", {
    build({ el }) {
      if (el.querySelector("[data-part=label]") !== null) return;
      const label = el.ownerDocument.createElement("span");
      label.id = "select:s1:first";
      label.setAttribute("data-part", "label");
      el.appendChild(label);
    },
  });
  const host = document.createElement("test-aria-remount");
  host.setAttribute("data-scope", "select");
  host.setAttribute("aria-labelledby", "select:s1:first external-heading");
  document.body.appendChild(host);
  deepStrictEqual(
    host.getAttribute("aria-labelledby"),
    "select:s1:first external-heading",
  );

  document.body.removeChild(host);
  await Promise.resolve();
  host.setAttribute("aria-labelledby", "select:s1:second external-heading");
  const second = document.createElement("span");
  second.id = "select:s1:second";
  host.appendChild(second);
  document.body.appendChild(host);

  deepStrictEqual(
    host.getAttribute("aria-labelledby"),
    "select:s1:second external-heading",
  );
  host.remove();
});

test("authored internal ARIA refs survive unrelated spread updates", () => {
  const className = signal("first");
  define("test-aria-authored", {
    build({ el }) {
      const label = el.ownerDocument.createElement("span");
      label.id = "select:s-authored:label";
      const trigger = el.ownerDocument.createElement("button");
      trigger.setAttribute("data-scope", "select");
      trigger.setAttribute("aria-labelledby", label.id);
      bindSpread(trigger, () => ({ class: className() }));
      el.append(label, trigger);
    },
  });
  const host = document.createElement("test-aria-authored");
  document.body.appendChild(host);
  const trigger = host.querySelector("button")!;
  deepStrictEqual(
    trigger.getAttribute("aria-labelledby"),
    "select:s-authored:label",
  );
  deepStrictEqual(trigger.getAttribute("class"), "first");

  className("second");
  deepStrictEqual(
    trigger.getAttribute("aria-labelledby"),
    "select:s-authored:label",
  );
  deepStrictEqual(trigger.getAttribute("class"), "second");
  host.remove();
});

test("a connected authored ARIA ref follows later edits across DOM reconciliation", async () => {
  define("test-aria-authored-live", {
    build({ el }) {
      const first = el.ownerDocument.createElement("span");
      first.id = "select:s-live:first";
      first.setAttribute("data-part", "label");
      const second = el.ownerDocument.createElement("span");
      second.id = "select:s-live:second";
      second.setAttribute("data-part", "value-text");
      el.append(first, second);
    },
  });
  const host = document.createElement("test-aria-authored-live");
  host.setAttribute("data-scope", "select");
  host.setAttribute("aria-labelledby", "select:s-live:first external-heading");
  document.body.appendChild(host);
  deepStrictEqual(
    host.getAttribute("aria-labelledby"),
    "select:s-live:first external-heading",
  );

  host.setAttribute("aria-labelledby", "select:s-live:second external-help");
  await new Promise((resolve) => setTimeout(resolve, 0));
  deepStrictEqual(
    host.getAttribute("aria-labelledby"),
    "select:s-live:second external-help",
    "the connected author's new reference is adopted",
  );

  const later = document.createElement("span");
  later.id = "select:s-live:later";
  host.appendChild(later);
  await new Promise((resolve) => setTimeout(resolve, 0));
  deepStrictEqual(
    host.getAttribute("aria-labelledby"),
    "select:s-live:second external-help",
    "a later DOM reconciliation keeps the authored reference",
  );
  host.remove();
});

test("ARIA pruning preserves another instance's same-scope external id", () => {
  define("test-aria-instance-prefix", {
    build({ el }) {
      const trigger = el.ownerDocument.createElement("button");
      trigger.setAttribute("data-scope", "select");
      trigger.id = "select:s-owned:trigger";
      trigger.setAttribute("data-part", "trigger");
      trigger.setAttribute(
        "aria-labelledby",
        "select:s-owned:label select:s-other:label external-heading",
      );
      const label = el.ownerDocument.createElement("span");
      label.id = "select:s-owned:value-text";
      label.setAttribute("data-part", "value-text");
      el.append(trigger, label);
    },
  });
  const host = document.createElement("test-aria-instance-prefix");
  document.body.appendChild(host);
  const trigger = host.querySelector("button")!;
  deepStrictEqual(
    trigger.getAttribute("aria-labelledby"),
    "select:s-other:label external-heading",
    "only this instance's missing internal id is pruned",
  );
  host.remove();
});

test("ARIA refs on a subtree inserted after connection are adopted and pruned", async () => {
  define("test-aria-inserted", {
    build() {},
  });
  const host = document.createElement("test-aria-inserted");
  document.body.appendChild(host);
  const trigger = document.createElement("button");
  trigger.setAttribute("data-scope", "select");
  trigger.id = "select:s-insert:trigger";
  trigger.setAttribute("data-part", "trigger");
  trigger.setAttribute(
    "aria-labelledby",
    "select:s-insert:label external-heading",
  );
  host.appendChild(trigger);
  await new Promise((resolve) => setTimeout(resolve, 0));
  deepStrictEqual(
    trigger.getAttribute("aria-labelledby"),
    "external-heading",
    "a newly inserted authored subtree prunes its missing internal ref",
  );

  const label = document.createElement("span");
  label.id = "select:s-insert:label";
  label.setAttribute("data-part", "label");
  host.appendChild(label);
  await new Promise((resolve) => setTimeout(resolve, 0));
  deepStrictEqual(
    trigger.getAttribute("aria-labelledby"),
    "select:s-insert:label external-heading",
    "the adopted ref follows its target when the target arrives",
  );

  label.remove();
  await new Promise((resolve) => setTimeout(resolve, 0));
  deepStrictEqual(
    trigger.getAttribute("aria-labelledby"),
    "external-heading",
    "the adopted ref drops its target when the target leaves",
  );
  host.remove();
});

test("an external edit to a managed ARIA ref survives until the machine changes it", async () => {
  const desired = signal<string | undefined>("select:s-managed:first");
  const manages = signal(true);
  const className = signal("first");
  define("test-aria-managed-edit", {
    build({ el }) {
      const first = el.ownerDocument.createElement("span");
      first.id = "select:s-managed:first";
      first.setAttribute("data-part", "label");
      const second = el.ownerDocument.createElement("span");
      second.id = "select:s-managed:second";
      second.setAttribute("data-part", "value-text");
      const trigger = el.ownerDocument.createElement("button");
      trigger.setAttribute("data-scope", "select");
      trigger.id = "select:s-managed:trigger";
      trigger.setAttribute("data-part", "trigger");
      bindSpread(trigger, () => {
        const value = desired();
        return {
          ...(manages() ? { "aria-labelledby": value } : {}),
          class: className(),
        };
      });
      el.append(first, second, trigger);
    },
  });
  const host = document.createElement("test-aria-managed-edit");
  document.body.appendChild(host);
  const trigger = host.querySelector("button")!;
  trigger.setAttribute("aria-labelledby", "external-heading");
  await new Promise((resolve) => setTimeout(resolve, 0));
  deepStrictEqual(
    trigger.getAttribute("aria-labelledby"),
    "external-heading",
    "an external edit becomes the authored reference",
  );

  className("second");
  await new Promise((resolve) => setTimeout(resolve, 0));
  deepStrictEqual(
    trigger.getAttribute("aria-labelledby"),
    "external-heading",
    "an unrelated machine update leaves the authored reference alone",
  );

  desired(undefined);
  await new Promise((resolve) => setTimeout(resolve, 0));
  deepStrictEqual(
    trigger.hasAttribute("aria-labelledby"),
    false,
    "an explicit machine value reclaims the attribute",
  );

  trigger.setAttribute("aria-labelledby", "external-again");
  await new Promise((resolve) => setTimeout(resolve, 0));
  className("third");
  await new Promise((resolve) => setTimeout(resolve, 0));
  deepStrictEqual(
    trigger.getAttribute("aria-labelledby"),
    "external-again",
    "an unchanged managed absence leaves the authored reference alone",
  );

  manages(false);
  await new Promise((resolve) => setTimeout(resolve, 0));
  deepStrictEqual(
    trigger.hasAttribute("aria-labelledby"),
    false,
    "the machine reclaims the attribute when it stops managing the reference",
  );

  manages(true);
  desired("select:s-managed:second");
  await new Promise((resolve) => setTimeout(resolve, 0));
  deepStrictEqual(
    trigger.getAttribute("aria-labelledby"),
    "select:s-managed:second",
    "a changed machine reference reclaims the attribute",
  );
  host.remove();
});

test("ARIA references follow internal parts that mount and unmount after connection", async () => {
  const phase = signal<"label" | "label-description" | "external">("label");
  const desired = {
    "aria-labelledby": "select:s1:label select:s1:value-text external-heading",
    "aria-describedby": "select:s1:description external-help",
  };
  define("test-aria-live", {
    build({ el }) {
      const trigger = el.ownerDocument.createElement("button");
      trigger.setAttribute("data-scope", "select");
      bindSpread(trigger, () => {
        phase();
        return desired;
      });
      const label = el.ownerDocument.createElement("span");
      label.id = "select:s1:label";
      label.setAttribute("data-part", "label");
      const valueText = el.ownerDocument.createElement("span");
      valueText.id = "select:s1:value-text";
      valueText.setAttribute("data-part", "value-text");
      const description = el.ownerDocument.createElement("span");
      description.id = "select:s1:description";
      description.setAttribute("data-part", "description");
      trigger.append(label, valueText);
      el.append(trigger);
      effect(() => {
        const current = phase();
        if (current === "external") {
          label.remove();
          valueText.remove();
          description.remove();
        } else {
          trigger.append(label, valueText);
          if (current === "label-description") trigger.append(description);
          else description.remove();
        }
      });
    },
  });
  const host = document.createElement("test-aria-live");
  document.body.appendChild(host);
  const trigger = host.querySelector("button")!;

  deepStrictEqual(
    trigger.getAttribute("aria-labelledby"),
    "select:s1:label select:s1:value-text external-heading",
  );
  deepStrictEqual(trigger.getAttribute("aria-describedby"), "external-help");

  phase("label-description");
  await new Promise((resolve) => setTimeout(resolve, 0));
  deepStrictEqual(
    trigger.getAttribute("aria-describedby"),
    "select:s1:description external-help",
  );

  phase("external");
  await new Promise((resolve) => setTimeout(resolve, 0));
  deepStrictEqual(trigger.getAttribute("aria-labelledby"), "external-heading");
  deepStrictEqual(trigger.getAttribute("aria-describedby"), "external-help");
  host.remove();
});
