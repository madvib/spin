import { effect, own, scope, untrack, type OwnerScope } from "../core/signal.ts";

export interface RenderedItem {
  nodes: Node[];
  cleanup?: () => void;
  update?: (item: unknown, index: number) => void;
}

export interface BindForOptions<T> {
  anchor: Comment;
  items: () => readonly T[];
  key: (item: T, index: number) => unknown;
  render: (item: T, index: number) => RenderedItem;
}

interface Cell {
  key: unknown;
  item: unknown;
  rendered: RenderedItem;
  nodes: Node[];
  owner: OwnerScope;
}

export function bindFor<T>(opts: BindForOptions<T>): () => void {
  const { anchor, items, key, render } = opts;
  let cells: Cell[] = [];
  let index = new Map<unknown, { cells: Cell[]; at: number }>();
  let last: readonly unknown[] | undefined;
  let stopped = false;

  const sync = (list: readonly T[]) => {
    if (stopped) return;
    const host = anchor.parentNode;
    if (host === null) return;
    // Moving a row detaches its focused node for a step; restore focus
    // after placement when the node survives in the host.
    const doc = host.ownerDocument;
    const active = doc?.activeElement ?? null;
    const hadFocus = active !== null && host.contains(active) ? active : null;
    const next: Cell[] = Array.from({ length: list.length });
    for (let i = 0; i < list.length; i++) {
      const item = list[i] as T;
      const k = key(item, i);
      const bucket = index.get(k);
      const hit = bucket !== undefined && bucket.at < bucket.cells.length
        ? bucket.cells[bucket.at++]
        : undefined;
      if (hit !== undefined) {
        hit.item = item;
        next[i] = hit;
      } else {
        const owner = scope();
        // Detached from this effect: a re-run would unlink the row's
        // effects as dead children. The cell owner owns them instead.
        const rendered = untrack(() => owner.run(() => render(item, i)));
        const nodes = [...rendered.nodes];
        for (const n of nodes) host.insertBefore(n, anchor);
        const cell: Cell = { key: k, item, rendered, nodes, owner };
        next[i] = cell;
      }
    }

    const alive = new Set(next);
    const dead = cells.filter((cell) => !alive.has(cell));

    // Backward placement before the cursor leaves siblings outside the
    // list untouched; a cell's nodes insert front-to-back.
    let cursor: Node | null = anchor;
    for (let idx = next.length - 1; idx >= 0; idx--) {
      const cell = next[idx]!;
      if (cell.nodes.length === 0) continue;
      for (let k = cell.nodes.length - 1; k >= 0; k--) {
        const n = cell.nodes[k]!;
        if (n.parentNode !== host) host.insertBefore(n, cursor);
        else if (n.nextSibling !== cursor) host.insertBefore(n, cursor);
        cursor = n;
      }
    }

    for (let i = 0; i < next.length; i++) {
      const cell = next[i]!;
      cell.rendered.update?.(cell.item, i);
    }

    // Commit before dead-cell cleanup and focus restore: either can
    // synchronously change items and re-enter sync.
    cells = next;
    const rebuilt = new Map<unknown, { cells: Cell[]; at: number }>();
    for (const cell of next) {
      const bucket = rebuilt.get(cell.key);
      if (bucket === undefined) rebuilt.set(cell.key, { cells: [cell], at: 0 });
      else bucket.cells.push(cell);
    }
    index = rebuilt;

    // After placement, so placement cannot move dead nodes back in.
    for (const cell of dead) {
      for (const n of cell.nodes) {
        if (n.parentNode === host) host.removeChild(n);
      }
      cell.rendered.cleanup?.();
      cell.owner.dispose();
    }
    if (
      hadFocus !== null &&
      doc !== null &&
      doc.activeElement !== hadFocus &&
      hadFocus.isConnected &&
      typeof (hadFocus as HTMLElement).focus === "function"
    ) {
      (hadFocus as HTMLElement).focus();
    }
  };

  const listOwner = scope();
  listOwner.run(() =>
    effect(() => {
      const v = items();
      if (v !== last) {
        last = v;
        sync(v ?? []);
      }
    })
  );

  const stop = () => {
    if (stopped) return;
    stopped = true;
    listOwner.dispose();
    for (const cell of cells) {
      for (const n of cell.nodes) {
        if (n.parentNode !== null) n.parentNode.removeChild(n);
      }
      cell.rendered.cleanup?.();
      cell.owner.dispose();
    }
    cells = [];
    index = new Map();
    last = undefined;
  };
  try {
    own(stop);
  } catch {
    // No scope is active. The caller owns the disposer.
  }
  return stop;
}
