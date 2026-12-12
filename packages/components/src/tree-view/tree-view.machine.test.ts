import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { parseHTML } from "@spinjs/components/testing";
import { signal } from "@spinjs/components/runtime";
import {
  type TreeApi,
  treeView,
  type VisibleRow,
} from "./tree-view.presentation.ts";
import { loadDone } from "./tree-view.transitions.ts";
import { initial } from "./tree-view.state.ts";
import type {
  TreeCheckedChange,
  TreeExpandedChange,
  TreeFocusChange,
  TreeLoadComplete,
  TreeNodeShape,
  TreeSelectionChange,
} from "./tree-view.state.ts";

const win = parseHTML(
  "<!doctype html><html><body></body></html>",
) as unknown as Record<string, unknown>;
declare const globalThis: Record<string, unknown>;
globalThis.document = win.document;
globalThis.CustomEvent = win.CustomEvent;
globalThis.HTMLElement = win.HTMLElement;
globalThis.Element = win.Element;

const SAMPLE_TREE: readonly TreeNodeShape[] = [
  {
    value: "src",
    label: "src",
    children: [
      {
        value: "components",
        label: "components",
        children: [
          { value: "button.ts", label: "button.ts" },
        ],
      },
      { value: "index.ts", label: "index.ts" },
    ],
  },
  {
    value: "README.md",
    label: "README.md",
  },
];

function handler<H>(bag: Record<string, unknown>, key: string): H {
  const value: unknown = bag[key];
  if (typeof value !== "function") throw new Error(`no handler at ${key}`);
  return value as H;
}

function keydown(
  key: string,
  modifiers: Readonly<{ shift?: boolean; ctrl?: boolean; meta?: boolean }> = {},
): KeyboardEvent {
  const made: Record<string, unknown> = {
    key,
    shiftKey: modifiers.shift === true,
    ctrlKey: modifiers.ctrl === true,
    metaKey: modifiers.meta === true,
    defaultPrevented: false,
  };
  made["preventDefault"] = (): void => {
    made["defaultPrevented"] = true;
  };
  made["stopPropagation"] = (): void => {};
  return made as unknown as KeyboardEvent;
}

function click(
  modifiers: Readonly<{ shift?: boolean; ctrl?: boolean }> = {},
): MouseEvent {
  return {
    shiftKey: modifiers.shift === true,
    ctrlKey: modifiers.ctrl === true,
    defaultPrevented: false,
  } as unknown as MouseEvent;
}

function setup(initialProps: Record<string, unknown> = {}) {
  const expandedChanges: TreeExpandedChange[] = [];
  const selectionChanges: TreeSelectionChange[] = [];
  const focusChanges: TreeFocusChange[] = [];
  const checkedChanges: TreeCheckedChange[] = [];
  const loadCompletes: TreeLoadComplete[] = [];

  const authoredSet = new Set(Object.keys(initialProps));
  const store = signal<Record<string, unknown>>({
    nodes: SAMPLE_TREE,
    ...initialProps,
    "@@authored": (name: string) => authoredSet.has(name) || name === "nodes",
    onExpandedChange: (e: TreeExpandedChange) => expandedChanges.push(e),
    onSelectionChange: (e: TreeSelectionChange) => selectionChanges.push(e),
    onFocusChange: (e: TreeFocusChange) => focusChanges.push(e),
    onCheckedChange: (e: TreeCheckedChange) => checkedChanges.push(e),
    onLoadComplete: (e: TreeLoadComplete) => loadCompletes.push(e),
  });

  const root = (win.document as Document).createElement("div");
  const bridge = treeView.createBridge(() => store(), () => root, "test");
  const api: TreeApi = bridge.api;

  const rowOf = (value: string): VisibleRow => {
    const found = api.getVisibleRows().find((r) => r.node.value === value);
    if (found === undefined) throw new Error(`row ${value} is not visible`);
    return found;
  };

  return {
    api,
    root,
    expandedChanges,
    selectionChanges,
    focusChanges,
    checkedChanges,
    loadCompletes,
    rowOf,
    setProps(patch: Record<string, unknown>) {
      for (const k of Object.keys(patch)) authoredSet.add(k);
      store({ ...store(), ...patch });
    },
    dispose: () => bridge.dispose(),
  };
}

test("tree-view: collapsed start exposes top-level rows with branch and leaf kinds", () => {
  const h = setup();
  deepStrictEqual(
    h.api.getVisibleRows().map((r) => ({
      value: r.node.value,
      depth: r.depth,
    })),
    [
      { value: "src", depth: 0 },
      { value: "README.md", depth: 0 },
    ],
  );
  const srcRow = h.rowOf("src");
  const readmeRow = h.rowOf("README.md");
  deepStrictEqual(h.api.isBranch(srcRow), true);
  deepStrictEqual(h.api.isBranch(readmeRow), false);
  deepStrictEqual(h.api.ItemIcon(srcRow)["data-kind"], "branch-closed");
  deepStrictEqual(h.api.ItemIcon(readmeRow)["data-kind"], "leaf");
  deepStrictEqual(h.api.Rail(srcRow)["hidden"], true);
  h.dispose();
});

test("tree-view: clicking a branch selects and toggles expansion when expandOnClick is true", () => {
  const h = setup();
  const srcRow = h.rowOf("src");
  const onClick = handler<(e: MouseEvent) => void>(
    h.api.BranchControl(srcRow),
    "onClick",
  );
  onClick(click());

  deepStrictEqual(h.api.expandedValue, ["src"]);
  deepStrictEqual(h.api.selectedValue, ["src"]);
  deepStrictEqual(
    h.api.getVisibleRows().map((r) => r.node.value),
    ["src", "components", "index.ts", "README.md"],
  );
  deepStrictEqual(
    h.api.ItemIcon(h.rowOf("src"))["data-kind"],
    "branch-open",
  );
  deepStrictEqual(h.api.Rail(h.rowOf("components"))["hidden"], false);
  deepStrictEqual(h.expandedChanges, [{ expandedValue: ["src"] }]);
  deepStrictEqual(h.selectionChanges, [{ selectedValue: ["src"] }]);
  h.dispose();
});

test("tree-view: expandOnClick false selects a clicked branch without expanding it", () => {
  const h = setup({ expandOnClick: false });
  const onClick = handler<(e: MouseEvent) => void>(
    h.api.BranchControl(h.rowOf("src")),
    "onClick",
  );
  onClick(click());

  deepStrictEqual(h.api.selectedValue, ["src"]);
  deepStrictEqual(h.api.expandedValue, []);
  deepStrictEqual(h.api.getVisibleRows().map((r) => r.node.value), [
    "src",
    "README.md",
  ]);
  h.dispose();
});

test("tree-view: ArrowRight expands a closed branch, then moves into its first child, and ArrowLeft walks back to parent", () => {
  const h = setup();
  const press = (value: string, key: string, mods?: { shift?: boolean }) => {
    const fn = handler<(e: KeyboardEvent) => void>(
      h.api.BranchControl(h.rowOf(value)),
      "onKeydown",
    );
    fn(keydown(key, mods));
  };

  // Expand "src" via ArrowRight
  press("src", "ArrowRight");
  deepStrictEqual(h.api.expandedValue, ["src"]);

  // Second ArrowRight on expanded "src" focuses first child "components"
  press("src", "ArrowRight");
  deepStrictEqual(h.api.focusedValue, "components");

  // ArrowDown moves to "index.ts" (depth 1, after sibling branch "components")
  press("components", "ArrowDown");
  deepStrictEqual(h.api.focusedValue, "index.ts");

  // ArrowLeft from "index.ts" (depth 1) focuses its parent "src" (depth 0),
  // NOT its preceding sibling branch "components" (depth 1)
  press("index.ts", "ArrowLeft");
  deepStrictEqual(h.api.focusedValue, "src");

  // ArrowLeft on expanded "src" collapses it
  press("src", "ArrowLeft");
  deepStrictEqual(h.api.expandedValue, []);
  h.dispose();
});

test("tree-view: the first row is the tab stop until a row takes focus", () => {
  const h = setup({ defaultExpandedValue: ["src"] });
  const tabIndexOf = (value: string): unknown =>
    h.api.BranchControl(h.rowOf(value))["tabindex"];
  deepStrictEqual(tabIndexOf("src"), 0);
  deepStrictEqual(tabIndexOf("README.md"), -1);
  const onKeydown = handler<(e: KeyboardEvent) => void>(
    h.api.BranchControl(h.rowOf("src")),
    "onKeydown",
  );
  onKeydown(keydown("ArrowDown"));
  deepStrictEqual(h.api.focusedValue, "components");
  deepStrictEqual(tabIndexOf("src"), -1);
  deepStrictEqual(tabIndexOf("components"), 0);
  h.dispose();
});

test("tree-view: collapsing an ancestor moves focus to the collapsed branch", () => {
  const h = setup({ defaultExpandedValue: ["src", "components"] });
  const press = (value: string, key: string) => {
    const fn = handler<(e: KeyboardEvent) => void>(
      h.api.BranchControl(h.rowOf(value)),
      "onKeydown",
    );
    fn(keydown(key));
  };
  press("src", "End");
  press("README.md", "ArrowUp");
  press("index.ts", "ArrowUp");
  press("button.ts", "ArrowLeft");
  deepStrictEqual(h.api.focusedValue, "components");
  // Collapse the ancestor while a descendant holds focus: focus must
  // land on the branch, not stay on the now-hidden button.ts row.
  press("src", "ArrowLeft");
  deepStrictEqual(h.api.expandedValue, ["components"]);
  deepStrictEqual(h.api.focusedValue, "src");
  h.dispose();
});

test("tree-view: collapsing the focused row's branch by prop moves focus to it", () => {
  const h = setup({ defaultExpandedValue: ["src", "components"] });
  const press = (value: string, key: string) => {
    const fn = handler<(e: KeyboardEvent) => void>(
      h.api.BranchControl(h.rowOf(value)),
      "onKeydown",
    );
    fn(keydown(key));
  };
  press("src", "End");
  press("README.md", "ArrowUp");
  press("index.ts", "ArrowUp");
  deepStrictEqual(h.api.focusedValue, "button.ts");
  h.setProps({ expandedValue: ["src"] });
  deepStrictEqual(h.api.focusedValue, "components");
  h.setProps({ expandedValue: [] });
  deepStrictEqual(h.api.focusedValue, "src");
  h.dispose();
});

test("tree-view: a press in the row gutter focuses and selects that row", () => {
  const h = setup({ defaultExpandedValue: ["src"] });
  const gutterEvent = (insideButton: boolean): MouseEvent =>
    ({
      shiftKey: false,
      ctrlKey: false,
      defaultPrevented: false,
      target: {
        closest: () => (insideButton ? {} : null),
      },
    }) as unknown as MouseEvent;
  const onItemClick = handler<(e: MouseEvent) => void>(
    h.api.Item(h.rowOf("index.ts")),
    "onClick",
  );
  onItemClick(gutterEvent(true));
  deepStrictEqual(h.api.focusedValue, null);
  deepStrictEqual(h.api.selectedValue, []);
  onItemClick(gutterEvent(false));
  deepStrictEqual(h.api.focusedValue, "index.ts");
  deepStrictEqual(h.api.selectedValue, ["index.ts"]);
  h.dispose();
});

test("tree-view: Home, End, and star (*) navigation across visible rows", () => {
  const h = setup({ defaultExpandedValue: ["src"] });
  const press = (value: string, key: string) => {
    const fn = handler<(e: KeyboardEvent) => void>(
      h.api.BranchControl(h.rowOf(value)),
      "onKeydown",
    );
    fn(keydown(key));
  };

  press("src", "End");
  deepStrictEqual(h.api.focusedValue, "README.md");

  press("README.md", "Home");
  deepStrictEqual(h.api.focusedValue, "src");

  // Star expands all visible branches ("src" and "components")
  press("src", "*");
  deepStrictEqual(h.api.expandedValue, ["src", "components"]);
  deepStrictEqual(
    h.api.getVisibleRows().map((r) => r.node.value),
    ["src", "components", "button.ts", "index.ts", "README.md"],
  );
  h.dispose();
});

test("tree-view: multiple selection supports Ctrl toggle, Shift extend, and checkboxes", () => {
  const h = setup({
    selectionMode: "multiple",
    defaultExpandedValue: ["src"],
  });

  const clickRow = (
    value: string,
    mods?: { shift?: boolean; ctrl?: boolean },
  ) => {
    const fn = handler<(e: MouseEvent) => void>(
      h.api.BranchControl(h.rowOf(value)),
      "onClick",
    );
    fn(click(mods));
  };

  clickRow("index.ts");
  deepStrictEqual(h.api.selectedValue, ["index.ts"]);

  // Ctrl+click adds README.md
  clickRow("README.md", { ctrl: true });
  deepStrictEqual(h.api.selectedValue, ["index.ts", "README.md"]);

  // Shift+ArrowUp from README.md focuses index.ts and keeps multi-selection
  const onKeydown = handler<(e: KeyboardEvent) => void>(
    h.api.BranchControl(h.rowOf("components")),
    "onKeydown",
  );
  onKeydown(keydown("ArrowDown", { shift: true }));
  deepStrictEqual(h.api.focusedValue, "index.ts");

  // Checkbox toggle
  const onCheck = handler<(e: MouseEvent) => void>(
    h.api.Checkbox(h.rowOf("index.ts")),
    "onClick",
  );
  onCheck(click());
  deepStrictEqual(h.api.checkedValue, ["index.ts"]);
  deepStrictEqual(h.checkedChanges, [{ checkedValue: ["index.ts"] }]);
  h.dispose();
});

test("tree-view: renaming a node submits on Enter and cancels on Escape", () => {
  const h = setup({ rename: true });
  h.api.startRenaming("README.md");
  deepStrictEqual(h.api.state, "renaming");
  deepStrictEqual(h.api.renamingValue, "README.md");
  deepStrictEqual(h.api.focusedValue, "README.md");

  const renameBag = h.api.RenameInput(h.rowOf("README.md"));
  const onRenameKey = handler<(e: KeyboardEvent) => void>(
    renameBag,
    "onKeydown",
  );

  // Escape cancels without changing label
  onRenameKey(keydown("Escape"));
  deepStrictEqual(h.api.state, "idle");
  deepStrictEqual(h.api.renamingValue, null);
  deepStrictEqual(h.rowOf("README.md").node.label, "README.md");

  // Start renaming again and submit via Enter
  h.api.startRenaming("README.md");
  const submitEvent = keydown("Enter") as unknown as Record<string, unknown>;
  submitEvent["target"] = { value: "CONTRIBUTING.md" };
  const onRenameKey2 = handler<(e: KeyboardEvent) => void>(
    h.api.RenameInput(h.rowOf("README.md")),
    "onKeydown",
  );
  onRenameKey2(submitEvent as unknown as KeyboardEvent);

  deepStrictEqual(h.api.state, "idle");
  deepStrictEqual(h.api.renamingValue, null);
  deepStrictEqual(h.rowOf("README.md").node.label, "CONTRIBUTING.md");
  h.dispose();
});

test("tree-view: lazy branch loading grafts children and emits load-complete", async () => {
  const lazyTree: readonly TreeNodeShape[] = [
    { value: "remote", label: "remote" },
  ];
  const h = setup({
    nodes: lazyTree,
    loadChildren: async (value: string) => {
      await Promise.resolve();
      return [{ value: `${value}/child.ts`, label: "child.ts" }];
    },
  });

  // With loadChildren present, a childless node without `children: []` is a loadable branch
  deepStrictEqual(h.api.isBranch(h.rowOf("remote")), true);

  const onClick = handler<(e: MouseEvent) => void>(
    h.api.BranchControl(h.rowOf("remote")),
    "onClick",
  );
  onClick(click());

  await new Promise((r) => setTimeout(r, 10));
  deepStrictEqual(h.api.loadingStatus["remote"], "loaded");
  deepStrictEqual(
    h.api.getVisibleRows().map((r) => r.node.value),
    ["remote", "remote/child.ts"],
  );
  deepStrictEqual(h.loadCompletes, [{ value: "remote" }]);
  h.dispose();
});

test("tree-view: completing the same load twice grafts the children once", () => {
  const done = {
    type: "NODE.LOAD_DONE",
    value: "remote",
    children: [{ value: "remote/child.ts", label: "child.ts" }],
  } as const;
  const base = initial(
    { nodes: [{ value: "remote", label: "remote" }] },
    () => true,
  );
  const once = loadDone(base, done);
  const twice = loadDone({ ...base, ...once }, done);
  deepStrictEqual(
    twice.nodes?.flatMap((node) => node.children ?? []).map((node) => node.value),
    ["remote/child.ts"],
    "the echo and the event carry the same children; the second graft is a no-op",
  );
});

test("tree-view: the branch control carries the id settled focus lands on", () => {
  const h = setup();
  const bag = h.api.BranchControl(h.rowOf("src")) as Record<string, unknown>;
  deepStrictEqual(
    bag["id"],
    "tree:test:item:src",
    "the focusable row owns the focus path, or arrow keys move state no eye follows",
  );
  h.dispose();
});

test("tree-view: app fields on nodes survive visible rows, nesting, and host updates", () => {
  const h = setup({
    nodes: [
      {
        value: "src",
        label: "src",
        kind: "folder",
        children: [{ value: "index.ts", label: "index.ts", kind: "file" }],
      },
      { value: "README.md", label: "readme" },
    ],
  });
  deepStrictEqual(
    (h.rowOf("src").node as Record<string, unknown>)["kind"],
    "folder",
    "the top-level node keeps its app field",
  );
  deepStrictEqual(
    h.api.nodes.map((node) => node.value),
    ["src", "README.md"],
    "the nodes reader keeps both rows in order",
  );
  deepStrictEqual(
    (h.api.nodes[0] as Record<string, unknown>)["kind"],
    "folder",
    "the nodes reader keeps the app field",
  );
  h.setProps({ expandedValue: ["src"] });
  deepStrictEqual(
    (h.rowOf("index.ts").node as Record<string, unknown>)["kind"],
    "file",
    "the nested node keeps its app field once expanded",
  );
  h.setProps({
    nodes: [{ value: "next.ts", label: "next.ts", kind: "fresh" }],
  });
  deepStrictEqual(
    h.api.getVisibleRows().map((row) => [
      row.node.value,
      (row.node as Record<string, unknown>)["kind"],
    ]),
    [["next.ts", "fresh"]],
    "a host rewrite re-seeds the app fields",
  );
  h.dispose();
});
