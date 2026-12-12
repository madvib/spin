import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { parseHTML } from "@spinjs/components/testing";
import { effect, signal } from "../core/signal.ts";
import { bindFor } from "./for.ts";

const { document } = parseHTML("<!doctype html><html><body></body></html>");
(globalThis as unknown as { document: unknown }).document = document;

/**
 * Rows rendered by an earlier sync keep responding after a later sync.
 *
 * Alien disposes effects created during a parent's run when that parent
 * re-runs (unlink pushes them through unwatched). Row content must therefore
 * render detached from the sync effect's reactive parentage; the cell owner
 * alone decides lifetime. This test fails if renders ever re-attach.
 */
test("rows from an earlier sync stay subscribed after a later sync", () => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const anchor = document.createComment("for");
  host.appendChild(anchor);
  const items = signal<readonly string[]>(["a", "b"]);
  const tick = signal(0);
  const runs: string[] = [];
  bindFor<string>({
    anchor,
    items: () => items(),
    key: (_item, i) => i,
    render: (row) => {
      const frag = document.createDocumentFragment();
      const el = document.createElement("div");
      effect(() => {
        void tick();
        runs.push(`run:${row}`);
      });
      frag.appendChild(el);
      return { nodes: [...frag.childNodes] };
    },
  });
  deepStrictEqual(host.querySelectorAll("div").length, 2, "two rows render");
  items([...items(), "c"]);
  deepStrictEqual(host.querySelectorAll("div").length, 3, "appended row renders");
  runs.length = 0;
  tick(tick() + 1);
  deepStrictEqual(
    runs.some((r) => r === "run:a"),
    true,
    `row from the first sync re-runs on a later tick (runs=[${
      runs.join("|")
    }])`,
  );
});

test("rows stay after preceding siblings (anchor-relative placement)", () => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const label = document.createElement("div");
  label.textContent = "Options";
  host.appendChild(label);
  const anchor = document.createComment("for");
  host.appendChild(anchor);
  const items = signal<readonly string[]>(["a", "b"]);
  bindFor<string>({
    anchor,
    items: () => items(),
    key: (item) => item,
    render: (row) => {
      const frag = document.createDocumentFragment();
      const el = document.createElement("span");
      el.textContent = row;
      frag.appendChild(el);
      return { nodes: [...frag.childNodes] };
    },
  });
  const order = () => [...host.childNodes].map((n) => n.textContent);
  deepStrictEqual(order(), ["Options", "a", "b", "for"]);
  items(["b", "a"]);
  deepStrictEqual(order(), ["Options", "b", "a", "for"]);
  items([...items(), "c"]);
  deepStrictEqual(order(), ["Options", "b", "a", "c", "for"]);
});

/**
 * A list that re-derives from a machine move re-syncs when the move's
 * signal flips.
 *
 * The items thunk reads a machine-shaped object (a plain object the owner
 * mutates in place, exactly like a bridge's context) — no signal of its
 * own. The machine-move signal is what re-runs the for, the same signal
 * the bag spreads read. This test fails if the for stops reading it: the
 * list would freeze at its first rows.
 */
test("the for re-syncs on the machine-move signal", () => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const anchor = document.createComment("for");
  host.appendChild(anchor);
  const rows = signal<readonly string[]>(["a"]);
  bindFor<string>({
    anchor,
    items: () => rows(),
    key: (item) => item,
    render: (row) => {
      const el = document.createElement("div");
      el.textContent = row;
      return { nodes: [el] };
    },
  });
  deepStrictEqual(
    host.querySelectorAll("div").length,
    1,
    "the seeded row renders",
  );

  rows(["a", "b"]);
  deepStrictEqual(
    host.querySelectorAll("div").length,
    2,
    "the new row renders from the move",
  );
});

test("multi-root rows keep source order (item then twin)", () => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const anchor = document.createComment("for");
  host.appendChild(anchor);
  bindFor<string>({
    anchor,
    items: () => ["h", "m", "s"],
    key: (_item, i) => i,
    render: (row) => {
      const frag = document.createDocumentFragment();
      const div = document.createElement("div");
      div.textContent = row;
      const twin = document.createElement("span");
      twin.textContent = ":";
      frag.appendChild(div);
      frag.appendChild(twin);
      return { nodes: [...frag.childNodes] };
    },
  });
  const order = [...host.childNodes]
    .filter((n) => n.nodeName !== "#comment")
    .map((n) => (n as Element).textContent ?? "?")
    .join("");
  deepStrictEqual(
    order,
    "h:m:s:",
    `row twins follow their item (got ${
      [...host.childNodes].map((n) => (n as Element).textContent ?? "?").join(
        "|",
      )
    })`,
  );
});

test("moving rows keeps focus on the moved row", () => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const anchor = document.createComment("for");
  host.appendChild(anchor);
  // linkedom does not track focus; model the browser rule directly:
  // moving the focused node (insertBefore) drops focus to body, and
  // element.focus() is what restore calls.
  let active: unknown = null;
  Object.defineProperty(document, "activeElement", {
    get: () => active,
    configurable: true,
  });
  const origInsert = host.insertBefore.bind(host);
  host.insertBefore = ((node: Node, ref: Node | null) => {
    if (active !== null && node.contains(active as Node)) active = null;
    return origInsert(node, ref);
  }) as typeof host.insertBefore;
  const items = signal<readonly string[]>(["a", "b", "c"]);
  bindFor<string>({
    anchor,
    items: () => items(),
    key: (item) => item,
    render: (row) => {
      const frag = document.createDocumentFragment();
      const btn = document.createElement("button");
      btn.textContent = row;
      btn.focus = () => {
        active = btn;
      };
      frag.appendChild(btn);
      return { nodes: [...frag.childNodes] };
    },
  });
  const btnOf = (label: string) =>
    [...host.querySelectorAll("button")].find((b) => b.textContent === label) as
      | HTMLButtonElement
      | undefined;
  const b = btnOf("b");
  deepStrictEqual(b !== undefined, true, "row b renders");
  b!.focus();
  deepStrictEqual(document.activeElement === b, true, "row b takes focus");
  items(["c", "b", "a"]);
  deepStrictEqual(
    document.activeElement === btnOf("b"),
    true,
    "focus survives the reorder move",
  );
});
