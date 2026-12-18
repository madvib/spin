import {
  ariaControls,
  ariaDisabled,
  ariaInvalid,
  ariaReadOnly,
  attrParsers,
  coerceAttrValue,
  defineComponent,
  isComposing,
  type ApiOf,
  type ViewFor,
  type InteractOutsideEvent,
} from "../runtime/index.ts";
import { editableMachine } from "./editable.fsm.ts";

export { editableMachine } from "./editable.fsm.ts";
import type { EditableArgs, EditableContext } from "./editable.state.ts";
import type { EditableEvents } from "./editable.events.ts";
import type { EditableState } from "./editable.state.ts";

export interface EditableEditChange {
  readonly edit: boolean;
}

export interface EditableValueChange {
  readonly value: string;
}


const TRANSLATIONS = {
  input: "editable input",
  edit: "edit",
  submit: "submit",
  cancel: "cancel",
} as const;


type ScopeLike = ViewFor<EditableContext, EditableEvents, EditableState>;
const interactive = (scope: ScopeLike): boolean =>
  !(scope.context.disabled === true || scope.context.readOnly === true);

const editingOf = (scope: ScopeLike): boolean => scope.state === "edit";

const emptyOf = (scope: ScopeLike): boolean => scope.context.value.trim() === "";

const activationModeOf = (scope: ScopeLike): string =>
  typeof scope.context.activationMode === "string" ? scope.context.activationMode : "focus";

const submitModeOf = (scope: ScopeLike): string =>
  typeof scope.context.submitMode === "string" ? scope.context.submitMode : "both";

/** Root-scoped lookup only; a missing or malformed selector reports null, never a throw. */
const queryChild = (root: Element | null, selector: string): Element | null => {
  if (root === null || typeof root.querySelector !== "function") return null;
  try {
    return root.querySelector(selector);
  } catch {
    return null;
  }
};

/** Host callbacks arrive untyped on props: narrow once, call if callable. */
type OutsideHandler = (event: InteractOutsideEvent) => void;
const isOutsideHandler = (value: unknown): value is OutsideHandler => typeof value === "function";
const callHandler = (scope: ScopeLike, name: string, event: InteractOutsideEvent): void => {
  const fn: unknown = (scope.context as unknown as Record<string, unknown>)[name];
  if (isOutsideHandler(fn)) fn(event);
};


export const def = {
  name: "editable",
  elementProps: {
    activationMode: coerceAttrValue,
    autoResize: attrParsers.bool,
    defaultEdit: attrParsers.bool,
    defaultMaxLength: coerceAttrValue,
    dir: coerceAttrValue,
    disabled: attrParsers.bool,
    editing: attrParsers.bool,
    form: coerceAttrValue,
    invalid: attrParsers.bool,
    maxLength: coerceAttrValue,
    name: coerceAttrValue,
    onEditChange: null,
    onFocusOutside: null,
    onInteractOutside: null,
    onPointerDownOutside: null,
    placeholder: coerceAttrValue,
    readOnly: attrParsers.bool,
    required: attrParsers.bool,
    selectOnFocus: attrParsers.bool,
    submitMode: coerceAttrValue,
    value: coerceAttrValue,
  },
  machine: (args: EditableArgs, authored: (name: string) => boolean) => editableMachine(args, authored),
  start: (props: Record<string, unknown>) => (props["editing"] === true || props["defaultEdit"] === true ? "edit" : "preview"),
  reconcile: ({ context, state, parsed, authored, send }: {
    readonly context: EditableContext;
    readonly state: EditableState;
    readonly parsed: Record<string, unknown>;
    readonly authored: (name: string) => boolean;
    readonly send: (event: { type: string } & Record<string, unknown>) => void;
  }) => {
    // A controlled close carries the last gesture, so it cannot ride the contract.
    if (context.editControlled !== authored("editing")) {
      context.editControlled = authored("editing");
    }
    if (!authored("editing")) return false;
    if (parsed["editing"] === true && state !== "edit") {
      send({ type: "CONTROLLED.EDIT" });
    }
    if (parsed["editing"] !== true && state === "edit") {
      send({ type: "CONTROLLED.PREVIEW", previousEvent: context.lastEvent });
    }
    return false;
  },
  settled: ({ event, before, after, focus }: {
    readonly event: { readonly type: string } & Record<string, unknown>;
    readonly before: { readonly context: EditableContext; readonly state: EditableState };
    readonly after: { readonly context: EditableContext; readonly state: EditableState };
    readonly focus: (part: string, slot?: unknown) => void;
  }) => {
    const wasEditing = before.state === "edit";
    const editing = after.state === "edit";
    if (!wasEditing && editing) {
      focus("input");
      return;
    }
    if (wasEditing && !editing) {
      const focusable = (typeof event["focusable"] === "boolean" ? event["focusable"] : false) === true &&
        (event.type === "SUBMIT" || event.type === "CANCEL");
      if (focusable) return;
      focus("editTrigger");
    }
  },
  parts: {
    root: {
      id: "",
      attrs: (scope: ScopeLike) => ({ id: scope.id(""), dir: scope.context.dir }),
    },
    area: {
      variants: (scope: ScopeLike) => ({
        edit: editingOf(scope),
        preview: !editingOf(scope),
        placeholder: emptyOf(scope),
        autoresize: scope.context.autoResize === true,
        disabled: scope.context.disabled === true,
        invalid: scope.context.invalid === true,
      }),
      attrs: (scope: ScopeLike) => {
        const focused = editingOf(scope);
        const placeholderShown = emptyOf(scope);
        return {
          id: scope.id("area"),
          dir: scope.context.dir,
          "data-state": focused ? "edit" : "preview",
          "data-focus": scope.attr(focused),
          "data-placeholder-shown": scope.attr(placeholderShown),
          "data-autoresize": scope.attr(scope.context.autoResize === true),
          "data-disabled": scope.attr(scope.context.disabled),
        };
      },
    },
    label: {
      variants: (scope: ScopeLike) => ({
        edit: editingOf(scope),
        preview: !editingOf(scope),
        disabled: scope.context.disabled === true,
        invalid: scope.context.invalid === true,
      }),
      attrs: (scope: ScopeLike) => {
        const focused = editingOf(scope);
        return {
          id: scope.id("label"),
          dir: scope.context.dir,
          for: scope.id("input"),
          "data-state": focused ? "edit" : "preview",
          "data-focus": scope.attr(focused),
          "data-disabled": scope.attr(scope.context.disabled),
          "data-invalid": scope.attr(scope.context.invalid === true),
          "data-required": scope.attr(scope.context.required),
        };
      },
    },
    input: {
      variants: (scope: ScopeLike) => ({
        edit: editingOf(scope),
        preview: !editingOf(scope),
        placeholder: emptyOf(scope),
        hidden: !editingOf(scope) && scope.context.autoResize !== true,
        autoresize: scope.context.autoResize === true,
        disabled: scope.context.disabled === true,
        invalid: scope.context.invalid === true,
        readonly: scope.context.readOnly === true,
      }),
      attrs: (scope: ScopeLike) => {
        const ctx = scope.context;
        const focused = editingOf(scope);
        // Outside the auto-resize stack the inactive part leaves layout;
        // inside it both parts share one cell.
        const removed = !focused && scope.context.autoResize !== true;
        const placeholderShown = emptyOf(scope);
        const raw = scope.context.placeholder;
        const placeholder = typeof raw === "string"
          ? raw
          : typeof raw === "object" && raw !== null && typeof raw.edit === "string"
          ? raw.edit
          : "";
        return {
          id: scope.id("input"),
          dir: scope.context.dir,
          type: "text",
          name: scope.context.name,
          form: scope.context.form,
          // The bag carries the machine value so the field and caret stay in step.
          value: ctx.value,
          placeholder: placeholder.length > 0 ? placeholder : undefined,
          maxLength: typeof scope.context.maxLength === "number" ? scope.context.maxLength : undefined,
          required: scope.context.required,
          disabled: scope.context.disabled,
          readOnly: scope.context.readOnly,
          "aria-label": TRANSLATIONS.input,
          ...ariaInvalid(scope.context.invalid === true ? true : undefined),
          hidden: removed ? true : undefined,
          "data-state": focused ? "edit" : "preview",
          "data-placeholder-shown": scope.attr(placeholderShown),
          "data-hidden": scope.attr(removed),
          "data-disabled": scope.attr(scope.context.disabled),
          "data-autoresize": scope.attr(scope.context.autoResize === true),
          "data-invalid": scope.attr(scope.context.invalid === true),
          "data-readonly": scope.attr(scope.context.readOnly),
          ...ariaControls(scope, { part: "control" }),
          // Size 1 makes the field content-sized in the auto-resize stack.
          size: scope.context.autoResize === true ? 1 : undefined,
          onInput: (event: { readonly currentTarget: { readonly value: string } }): void =>
            scope.send({ type: "VALUE.SET", value: event.currentTarget.value }),
          // Focus selects the whole value so the next keystroke replaces it.
          onFocus: (event: FocusEvent): void => {
            if (scope.context.selectOnFocus === false) return;
            // Capability check, not `instanceof`: the node may come from another realm.
            const target = event.currentTarget as { select?: unknown } | null;
            if (target === null || typeof target.select !== "function") return;
            (target.select as () => void)();
          },
          onKeydown: (event: KeyboardEvent): void => {
            if (event.defaultPrevented) return;
            if (isComposing(event)) return;
            switch (event.key) {
              case "Escape": {
                if (!interactive(scope)) return;
                event.preventDefault();
                scope.send({ type: "CANCEL", src: "input.escape" });
                return;
              }
              case "Enter": {
                const mode = submitModeOf(scope);
                if (mode !== "both" && mode !== "enter") return;
                // A modifier turns Enter into something else.
                if (event.shiftKey || event.metaKey) return;
                if (!interactive(scope)) return;
                event.preventDefault();
                scope.send({ type: "SUBMIT", src: "input.enter" });
                return;
              }
              default:
            }
          },
          "use:interact-outside": {
            // Own triggers are inside: a press on cancel is the cancel, not a walk-away.
            exclude: (): readonly (Element | null)[] => {
              const host = scope.root();
              return [
                queryChild(host, `[id="${scope.id("cancelTrigger")}"]`),
                queryChild(host, `[id="${scope.id("editTrigger")}"]`),
              ];
            },
            onPointerDownOutside: (event: InteractOutsideEvent): void => {
              callHandler(scope, "onPointerDownOutside", event);
              callHandler(scope, "onInteractOutside", event);
              reportOutside(scope, event);
            },
            onFocusOutside: (event: InteractOutsideEvent): void => {
              callHandler(scope, "onFocusOutside", event);
              callHandler(scope, "onInteractOutside", event);
              reportOutside(scope, event);
            },
          },
        };
      },
    },
    preview: {
      variants: (scope: ScopeLike) => ({
        edit: editingOf(scope),
        preview: !editingOf(scope),
        placeholder: emptyOf(scope),
        hidden: editingOf(scope) && scope.context.autoResize !== true,
        autoresize: scope.context.autoResize === true,
        disabled: scope.context.disabled === true,
        invalid: scope.context.invalid === true,
        readonly: scope.context.readOnly === true,
      }),
      attrs: (scope: ScopeLike) => {
        const focused = editingOf(scope);
        const live = interactive(scope);
        const placeholderShown = emptyOf(scope);
        const removed = focused && scope.context.autoResize !== true;
        return {
          id: scope.id("preview"),
          dir: scope.context.dir,
          "data-state": focused ? "edit" : "preview",
          "data-placeholder-shown": scope.attr(placeholderShown),
          "data-hidden": scope.attr(removed),
          "data-disabled": scope.attr(scope.context.disabled),
          "data-autoresize": scope.attr(scope.context.autoResize === true),
          "data-invalid": scope.attr(scope.context.invalid === true),
          "data-readonly": scope.attr(scope.context.readOnly),
          ...ariaReadOnly(scope.context.readOnly === true ? true : undefined),
          ...ariaDisabled(scope.context.disabled === true ? true : undefined),
          ...ariaInvalid(scope.context.invalid === true ? true : undefined),
          "aria-label": TRANSLATIONS.edit,
          hidden: removed ? true : undefined,
          ...ariaControls(scope, { part: "control" }),
          tabIndex: live ? 0 : undefined,
          onClick: (): void => {
            if (!live) return;
            if (activationModeOf(scope) !== "click") return;
            scope.send({ type: "EDIT", src: "preview.click" });
          },
          onFocus: (): void => {
            if (!live) return;
            if (activationModeOf(scope) !== "focus") return;
            scope.send({ type: "EDIT", src: "preview.focus" });
          },
          onDoubleClick: (event: MouseEvent): void => {
            if (event.defaultPrevented) return;
            if (!live) return;
            if (activationModeOf(scope) !== "dblclick") return;
            scope.send({ type: "EDIT", src: "preview.dblclick" });
          },
          onKeydown: (event: KeyboardEvent): void => {
            if (event.defaultPrevented) return;
            if (isComposing(event)) return;
            if (event.key !== "Enter" && event.key !== " ") return;
            if (!interactive(scope)) return;
            event.preventDefault();
            scope.send({ type: "EDIT", src: "preview.keydown" });
          },
        };
      },
    },
    editTrigger: {
      variants: (scope: ScopeLike) => ({
        edit: editingOf(scope),
        preview: !editingOf(scope),
        disabled: scope.context.disabled === true,
      }),
      id: "edit",
      attrs: (scope: ScopeLike) => {
        const focused = editingOf(scope);
        return {
          id: scope.id("editTrigger"),
          dir: scope.context.dir,
          type: "button",
          "data-state": focused ? "edit" : "preview",
          "data-disabled": scope.attr(scope.context.disabled),
          "aria-label": TRANSLATIONS.edit,
          ...ariaControls(scope, { part: "control" }),
          disabled: scope.context.disabled,
          onClick: (event: MouseEvent): void => {
            if (event.defaultPrevented) return;
            if (!interactive(scope)) return;
            scope.send({ type: "EDIT", src: "edit.click" });
          },
        };
      },
    },
    control: {
      attrs: (scope: ScopeLike) => ({ id: scope.id("control"), dir: scope.context.dir }),
    },
    submitTrigger: {
      variants: (scope: ScopeLike) => ({
        edit: editingOf(scope),
        preview: !editingOf(scope),
        disabled: scope.context.disabled === true,
      }),
      id: "submit",
      attrs: (scope: ScopeLike) => {
        const focused = editingOf(scope);
        return {
          id: scope.id("submitTrigger"),
          dir: scope.context.dir,
          type: "button",
          "data-state": focused ? "edit" : "preview",
          "data-disabled": scope.attr(scope.context.disabled),
          "aria-label": TRANSLATIONS.submit,
          ...ariaControls(scope, { part: "control" }),
          disabled: scope.context.disabled,
          onClick: (event: MouseEvent): void => {
            if (event.defaultPrevented) return;
            if (!interactive(scope)) return;
            scope.send({ type: "SUBMIT", src: "submit.click" });
          },
        };
      },
    },
    cancelTrigger: {
      variants: (scope: ScopeLike) => ({
        edit: editingOf(scope),
        preview: !editingOf(scope),
        disabled: scope.context.disabled === true,
      }),
      id: "cancel",
      attrs: (scope: ScopeLike) => {
        const focused = editingOf(scope);
        return {
          id: scope.id("cancelTrigger"),
          dir: scope.context.dir,
          type: "button",
          "data-state": focused ? "edit" : "preview",
          "data-disabled": scope.attr(scope.context.disabled),
          "aria-label": TRANSLATIONS.cancel,
          ...ariaControls(scope, { part: "control" }),
          disabled: scope.context.disabled,
          onClick: (event: MouseEvent): void => {
            if (event.defaultPrevented) return;
            if (!interactive(scope)) return;
            scope.send({ type: "CANCEL", src: "cancel.click" });
          },
        };
      },
    },
  },
  commands: {
    setValue: { event: ([value]: [value: string]) => ({ type: "VALUE.SET" as const, value }) },
    clearValue: { event: () => ({ type: "VALUE.SET" as const, value: "" }) },
    edit: { event: () => ({ type: "EDIT" as const }) },
    cancel: { event: () => ({ type: "CANCEL" as const }) },
    submit: { event: () => ({ type: "SUBMIT" as const }) },
  },
  readers: {
    editing: { read: (_context: EditableContext, state: EditableState) => state === "edit" },
    empty: { read: (context: EditableContext) => context.value.trim() === "" },
    value: { read: (context: EditableContext) => context.value },
    valueText: {
      read: (context: EditableContext) => {
        const value = context.value;
        if (value.trim() !== "") return value;
        const placeholder = context.placeholder;
        if (typeof placeholder === "object" && placeholder !== null && "preview" in placeholder && typeof placeholder.preview === "string") {
          return placeholder.preview;
        }
        return typeof placeholder === "string" ? placeholder : "";
      },
    },
  },
  events: {
    "value-change": {
      prop: "onValueChange",
      watch: (context: EditableContext) => [context.value],
      detail: (watched: readonly [string]) => ({ value: watched[0] }),
    },
    "edit-change": {
      prop: "onEditChange",
      watch: () => [],
      detail: (watched: readonly [boolean]) => ({ edit: watched[0] }),
      // A controlled close reports nothing: the host wrote the prop.
      select: (event: { readonly type: string } & Record<string, unknown>, _before: EditableContext, _after: EditableContext) => {
        if (event.type === "EDIT") return { edit: true };
        if (event.type === "SUBMIT" || event.type === "CANCEL") return { edit: false };
        return null;
      },
    },
    "value-commit": {
      prop: "onValueCommit",
      watch: () => [],
      detail: (watched: readonly [string]) => ({ value: watched[0] }),
      select: (event: { readonly type: string } & Record<string, unknown>, _before: EditableContext, after: EditableContext, states?: { readonly was: string; readonly is: string }) => {
        // A controlled close carries the last event to tell a commit from a cancel.
        if (states === undefined || states.was !== "edit" || states.is === "edit") return null;
        const committed = event.type === "SUBMIT" ||
          (event.type === "CONTROLLED.PREVIEW" &&
            typeof event["previousEvent"] === "string" && event["previousEvent"] === "SUBMIT");
        if (!committed) return null;
        return { value: after.value };
      },
    },
    "value-revert": {
      prop: "onValueRevert",
      watch: () => [],
      detail: (watched: readonly [string]) => ({ value: watched[0] }),
      select: (event: { readonly type: string } & Record<string, unknown>, _before: EditableContext, after: EditableContext, states?: { readonly was: string; readonly is: string }) => {
        if (states === undefined || states.was !== "edit" || states.is === "edit") return null;
        const committed = event.type === "SUBMIT" ||
          (event.type === "CONTROLLED.PREVIEW" &&
            typeof event["previousEvent"] === "string" && event["previousEvent"] === "SUBMIT");
        if (committed) return null;
        if (event.type !== "CONTROLLED.PREVIEW" && event.type !== "CANCEL") return null;
        return { value: after.previousValue };
      },
    },
  },
};

const reportOutside = (scope: ScopeLike, event: InteractOutsideEvent): void => {
  if (event.defaultPrevented) return;
  if (scope.state !== "edit") return;
  const mode = submitModeOf(scope);
  const focusable = typeof event === "object" && event !== null && "detail" in event && typeof event.detail === "object" && event.detail !== null && "focusable" in event.detail ? event.detail.focusable === true : undefined;
  if (mode === "both" || mode === "blur") {
    scope.send(focusable === undefined
      ? { type: "SUBMIT", src: "interact-outside" }
      : { type: "SUBMIT", src: "interact-outside", focusable });
  } else {
    scope.send(focusable === undefined
      ? { type: "CANCEL", src: "interact-outside" }
      : { type: "CANCEL", src: "interact-outside", focusable });
  }
};

export type EditableApi = ApiOf<typeof def>;
/** Editable for switching between a preview and an inline text input. Includes root, area, label, input, preview and edit/submit/cancel triggers. */
export const editable = defineComponent(def);