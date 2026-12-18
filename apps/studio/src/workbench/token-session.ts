import { createSignal, onCleanup, type Accessor } from "solid-js";
import { axes } from "@spinjs/spinnaret/workbench/contract";

export const asset = (file: string) => new URL(file, import.meta.url);

export function scopeOf(doc: Document) {
  const scope = new URLSearchParams();
  for (const axis of axes) {
    const value = doc.documentElement.dataset[axis];
    if (value) scope.set(axis, value);
  }
  return scope.toString();
}

interface Edit {
  key: string;
  value: string;
  url: string;
  previous?: Edit;
}

interface Sheet {
  current?: HTMLLinkElement;
  pending?: HTMLLinkElement;
}

export interface Preview {
  attach(doc: Document): () => void;
  edit(key: string, value: string): void;
  active(key: string): string | undefined;
  latest: Accessor<string | undefined>;
  undo(): void;
  clear(): void;
  failure: Accessor<string | undefined>;
  revision: Accessor<number>;
}

export function createPreview(): Preview {
  const documents = new Map<Document, Map<string, Sheet>>();
  const changes: Edit[] = [];
  const applied = new Map<string, Edit>();
  const [revision, tick] = createSignal(0);
  const [latest, setLatest] = createSignal<string>();
  const [failure, setFailure] = createSignal<string>();
  const refresh = () => tick((revision) => revision + 1);

  function drop(sheet: Sheet) {
    sheet.pending?.remove();
    sheet.current?.remove();
    sheet.pending = undefined;
    sheet.current = undefined;
  }

  function show(doc: Document, sheet: Sheet, edit: Edit) {
    sheet.pending?.remove();
    sheet.pending = undefined;
    if (sheet.current?.href === edit.url) return;
    const link = doc.createElement("link");
    sheet.pending = link;
    link.rel = "stylesheet";
    link.href = edit.url;
    link.onload = () => {
      if (sheet.pending !== link) return;
      sheet.current?.remove();
      sheet.current = link;
      sheet.pending = undefined;
      refresh();
    };
    link.onerror = () => {
      if (sheet.pending !== link) return;
      setFailure("Preview unavailable. Restoring the previous value.");
      changes.splice(changes.indexOf(edit), 1);
      restore(edit);
    };
    doc.head.append(link);
  }

  function restore({ key, previous }: Edit) {
    if (previous) applied.set(key, previous);
    else applied.delete(key);
    for (const [doc, sheets] of documents) {
      const sheet = sheets.get(key)!;
      if (previous) show(doc, sheet, previous);
      else {
        drop(sheet);
        sheets.delete(key);
      }
    }
    setLatest(changes.at(-1)?.key);
    refresh();
  }

  function clear() {
    for (const sheets of documents.values()) {
      for (const sheet of sheets.values()) drop(sheet);
      sheets.clear();
    }
    applied.clear();
    changes.length = 0;
    setLatest(undefined);
    setFailure(undefined);
    refresh();
  }
  onCleanup(clear);
  return {
    latest,
    revision,
    failure,
    clear,
    attach(doc) {
      const sheets = new Map<string, Sheet>();
      documents.set(doc, sheets);
      for (const [key, edit] of applied) {
        const sheet = {};
        sheets.set(key, sheet);
        show(doc, sheet, edit);
      }
      return () => {
        documents.delete(doc);
        for (const sheet of sheets.values()) drop(sheet);
      };
    },
    edit(key, value) {
      const url = asset("preview.css");
      url.search = key;
      url.searchParams.set("value", value);
      const previous = applied.get(key);
      if (previous?.url === url.href) return;
      const edit = { key, value, url: url.href, previous };
      setFailure(undefined);
      applied.set(key, edit);
      changes.push(edit);
      setLatest(key);
      if (!documents.size) refresh();
      for (const [doc, sheets] of documents) {
        const sheet = sheets.get(key) ?? {};
        sheets.set(key, sheet);
        show(doc, sheet, edit);
      }
    },
    undo() {
      const last = changes.pop();
      setFailure(undefined);
      if (last) restore(last);
    },
    active(key) {
      return applied.get(key)?.value;
    },
  };
}
