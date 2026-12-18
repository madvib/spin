import {
  attrParsers,
  coerceAttrValue,
  type ApiOf,
  ariaDisabled,
  ariaLabelledBy,
  type ComponentDef,
  dataAttr,
  defineComponent,
  isComposing,
  isRecord,
  type ViewFor,
  type SlotViewFor,
} from "../runtime/index.ts";
import { fileUploadMachine } from "./file-upload.fsm.ts";

export { fileUploadMachine } from "./file-upload.fsm.ts";
import type {
  FileRecord,
  FileRejection,
  FileUploadArgs,
  FileUploadContext,
  FileUploadState,
} from "./file-upload.state.ts";
import type {
  FileUploadEvents,
  FileUploadValueChange,
} from "./file-upload.events.ts";

/** Files cross this boundary as records, never as live `File` handles. */

export type { FileRecord, FileRejection, FileUploadValueChange };

export interface FileUploadCommands {
  openFilePicker(): void;
  removeFile(name: string): void;
  clear(): void;
}

export interface FileRow {
  readonly value: string;
  readonly file: FileRecord;
}

type ScopeLike = ViewFor<FileUploadContext, FileUploadEvents, FileUploadState>;
type SlotLike<R> = SlotViewFor<
  R,
  FileUploadContext,
  FileUploadEvents,
  FileUploadState
>;

/** rAF so the opening press is not re-read as the input's own click. */
const openPicker = (
  id: (part: string, slot?: unknown) => string,
  root: () => Element,
): void => {
  if (typeof document === "undefined") return;
  const host = root();
  if (host === null || typeof host.querySelector !== "function") return;
  let node: Element | null;
  try {
    node = host.querySelector(`[id="${id("hiddenInput")}"]`);
  } catch {
    return;
  }
  if (node === null || !isRecord(node)) return;
  const click: unknown = node["click"];
  if (typeof click !== "function") return;
  // Capability-checked node; invoke its own click.
  const invokeClick = click as () => void;
  const request = typeof requestAnimationFrame === "function"
    ? requestAnimationFrame
    : (fn: () => void): number => {
      fn();
      return 0;
    };
  request(() => invokeClick.call(node));
};

/** The file list is live; read it once, at the event. Entries are
 * duck-typed so a stub or foreign-realm list reads the same way. */
const toRecords = (list: unknown): readonly FileRecord[] => {
  if (list === null || typeof list !== "object") return [];
  // FileList and stub arrays share the array-like shape: length + numeric keys.
  const indexed = list as Record<string, unknown>;
  const length: unknown = indexed["length"];
  if (typeof length !== "number" || !Number.isFinite(length) || length <= 0) {
    return [];
  }
  const files: FileRecord[] = [];
  for (let at = 0; at < length; at++) {
    const file: unknown = indexed[String(at)];
    if (!isRecord(file)) continue;
    const name: unknown = file["name"];
    const size: unknown = file["size"];
    const type: unknown = file["type"];
    const path: unknown = file["webkitRelativePath"];
    files.push({
      name: typeof name === "string" ? name : "",
      size: typeof size === "number" && Number.isFinite(size) ? size : 0,
      type: typeof type === "string" ? type : "",
      path: typeof path === "string" ? path : "",
    });
  }
  return files;
};

const UNIT_BYTES = 1024;
const DECIMAL_BELOW = 10;

const formatBytes = (bytes: number): string => {
  const safe = Number.isFinite(bytes) && bytes > 0 ? bytes : 0;
  if (safe < UNIT_BYTES) return `${safe} B`;
  const kb = safe / UNIT_BYTES;
  if (kb < UNIT_BYTES) {
    return `${kb < DECIMAL_BELOW ? kb.toFixed(1).replace(/\.0$/, "") : Math.round(kb)} KB`;
  }
  const mb = kb / UNIT_BYTES;
  return `${mb < DECIMAL_BELOW ? mb.toFixed(1).replace(/\.0$/, "") : Math.round(mb)} MB`;
};

type IdFn = (part: string, slot?: unknown) => string;

/** Cached per bridge; scope reads live, so a cached closure never goes stale. */
const deleteHandlersByBridge = new WeakMap<
  IdFn,
  Map<string, { readonly onClick: () => void }>
>();
const deleteHandlerFor = (
  scope: ScopeLike,
  row: FileRow,
): { readonly onClick: () => void } => {
  let byName = deleteHandlersByBridge.get(scope.id);
  if (byName === undefined) {
    byName = new Map();
    deleteHandlersByBridge.set(scope.id, byName);
  }
  const hit = byName.get(row.value);
  if (hit !== undefined) return hit;
  const made = {
    onClick: (): void => scope.send({ type: "FILE.REMOVE", name: row.value }),
  };
  byName.set(row.value, made);
  return made;
};

export const def = {
  name: "file-upload",
  elementProps: {
    accept: coerceAttrValue,
    defaultDisabled: attrParsers.bool,
    directory: attrParsers.bool,
    disabled: attrParsers.bool,
    maxFiles: attrParsers.int,
    maxSize: attrParsers.int,
    minSize: attrParsers.int,
    multiple: attrParsers.bool,
    value: coerceAttrValue,
  },
  machine: (props, authored) =>
    fileUploadMachine(props as FileUploadArgs, authored),
  parts: {
    root: {
      variants: (scope) => ({
        disabled: scope.context.disabled === true,
      }),
      attrs: (scope) => ({
        id: scope.id(""),
        "data-disabled": dataAttr(scope.context.disabled === true),
        dir: "ltr",
      }),
    },
    label: {
      attrs: (scope) => ({
        id: scope.id("label"),
      }),
    },
    dropzone: {
      variants: (scope) => ({
        dragging: scope.state === "dragging",
        focused: scope.state === "focused",
        disabled: scope.context.disabled === true,
      }),
      attrs: (scope) => {
        const focused = scope.state === "focused";
        const dragging = scope.state === "dragging";
        const disabled = scope.context.disabled === true;
        return {
          id: scope.id("dropzone"),
          tabIndex: disabled ? undefined : 0,
          role: "button",
          ...ariaLabelledBy(scope, { part: "label" }),
          ...ariaDisabled(disabled ? true : undefined),
          "data-focus": dataAttr(focused),
          "data-dragging": dataAttr(dragging),
          "data-disabled": dataAttr(disabled),
          onClick: (): void => {
            if (disabled) return;
            openPicker(scope.id, scope.root);
          },
          onKeydown: (event: KeyboardEvent): void => {
            if (disabled || event.defaultPrevented || isComposing(event)) {
              return;
            }
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            openPicker(scope.id, scope.root);
          },
          onFocus: (): void => scope.send({ type: "DROPZONE.FOCUS" }),
          onBlur: (): void => scope.send({ type: "DROPZONE.BLUR" }),
          onDragOver: (event: DragEvent): void => {
            event.preventDefault();
            if (disabled) return;
            if (!dragging) scope.send({ type: "DROPZONE.DRAG_OVER" });
          },
          onDragLeave: (): void => scope.send({ type: "DROPZONE.DRAG_LEAVE" }),
          onDrop: (event: DragEvent): void => {
            event.preventDefault();
            if (disabled) return;
            scope.send({
              type: "DROP",
              files: toRecords(event.dataTransfer?.files ?? null),
            });
          },
          onPaste: (event: ClipboardEvent): void => {
            if (disabled) return;
            const files = event.clipboardData?.files ?? null;
            if (files === null || files.length === 0) return;
            event.preventDefault();
            scope.send({ type: "DROP", files: toRecords(files) });
          },
        };
      },
    },
    hiddenInput: {
      id: "hidden-input",
      attrs: (scope) => {
        const ctx = scope.context;
        return {
          id: scope.id("hiddenInput"),
          type: "file",
          multiple: ctx.multiple,
          webkitdirectory: ctx.directory ? true : undefined,
          accept: typeof ctx.accept === "string" && ctx.accept.length > 0
            ? ctx.accept
            : undefined,
          disabled: scope.context.disabled,
          hidden: true,
          onChange: (event: Event): void => {
            const node: unknown = event.target;
            if (!isRecord(node)) return;
            scope.send({
              type: "INPUT.CHANGE",
              files: toRecords(node["files"]),
            });
            // Clearing lets the same file be picked again after removal.
            if (typeof node["value"] === "string") node["value"] = "";
          },
        };
      },
    },
    itemGroup: {
      id: "items",
      attrs: (scope) => ({
        id: scope.id("itemGroup"),
        role: "list",
      }),
    },
    clearTrigger: {
      variants: (scope) => ({
        empty: scope.context.acceptedFiles.length === 0,
        filled: scope.context.acceptedFiles.length > 0,
        disabled: scope.context.disabled === true,
      }),
      id: "clear",
      attrs: (scope) => ({
        id: scope.id("clearTrigger"),
        "aria-label": "Clear",
        hidden: scope.context.acceptedFiles.length === 0,
        onClick: (): void => scope.send({ type: "VALUE.CLEAR" }),
      }),
    },
  },
  slots: {
    item: {
      indexes: (context: FileUploadContext) =>
        context.acceptedFiles.map((entry) => ({
          value: entry.name,
          file: entry,
        })),
      attrs: (scope: SlotLike<FileRow>) => {
        const row = scope.slot;
        return {
          id: scope.id("item", row.value),
          role: "listitem",
        };
      },
    },
    itemName: {
      id: "name",
      indexes: (context: FileUploadContext) =>
        context.acceptedFiles.map((entry) => ({
          value: entry.name,
          file: entry,
        })),
      attrs: (scope: SlotLike<FileRow>) => {
        const row = scope.slot;
        return {
          id: scope.id("itemName", row.value),
        };
      },
    },
    itemDeleteTrigger: {
      variants: (scope) => ({
        disabled: scope.context.disabled === true,
      }),
      id: "delete",
      indexes: (context: FileUploadContext) =>
        context.acceptedFiles.map((entry) => ({
          value: entry.name,
          file: entry,
        })),
      attrs: (scope: SlotLike<FileRow>) => {
        const row = scope.slot;
        return {
          id: scope.id("itemDeleteTrigger", row.value),
          "aria-label": `Remove ${row.value}`,
          "data-disabled": dataAttr(scope.context.disabled === true),
          ...deleteHandlerFor(scope, row),
        };
      },
    },
  },
  commands: {
    openFilePicker: {
      view: ({ id, root }) => {
        openPicker(id, root);
      },
    },
    removeFile: {
      event: ([name]: [name: string]) => ({
        type: "FILE.REMOVE" as const,
        name,
      }),
    },
    clear: { event: () => ({ type: "VALUE.CLEAR" }) },
  },
  readers: {
    acceptedFiles: { read: (context) => context.acceptedFiles },
    rejectedFiles: { read: (context) => context.rejectedFiles },
    focused: { read: (_context, state) => state === "focused" },
    dragging: { read: (_context, state) => state === "dragging" },
    disabled: { read: (context) => context.disabled },
  },
  methods: {
    getAcceptedRows: {
      call: (context: FileUploadContext) =>
        context.acceptedFiles.map((entry) => ({
          value: entry.name,
          file: entry,
        })),
    },
    getItemSizeText: {
      call: (_context, _state, [row]: [row: FileRow]): string => {
        if (!isRecord(row)) return formatBytes(0);
        const file: unknown = row["file"];
        if (!isRecord(file)) return formatBytes(0);
        const size: unknown = file["size"];
        return formatBytes(
          typeof size === "number" && Number.isFinite(size) ? size : 0,
        );
      },
    },
    getItemPathText: {
      call: (_context, _state, [row]: [row: FileRow]): string => {
        if (!isRecord(row)) return "";
        const file: unknown = row["file"];
        if (!isRecord(file)) return "";
        const path: unknown = file["path"];
        const name: unknown = file["name"];
        if (typeof path === "string" && path.length > 0) return path;
        return typeof name === "string" ? name : "";
      },
    },
  },
  events: {
    "value-change": {
      prop: "onValueChange",
      watch: (context) => {
        const ctx = context;
        return [
          ctx.acceptedFiles.map((file) => file.name).join(","),
          ctx.rejectedFiles.map((item) => `${item.file.name}:${item.code}`)
            .join(","),
        ];
      },
      detail: (_watched, _event, _props, context: FileUploadContext) => ({
        acceptedFiles: [...context.acceptedFiles],
        rejectedFiles: [...context.rejectedFiles],
      }),
    },
  },
} satisfies ComponentDef<
  FileUploadContext,
  FileUploadEvents,
  Record<string, unknown>,
  FileUploadArgs,
  FileUploadState
>;

export type FileUploadApi = ApiOf<typeof def>;
/** File upload for selecting files through a picker or dropzone. Includes root, label, dropzone, hidden input, item group and clear trigger. */
export const fileUpload = defineComponent(def);
