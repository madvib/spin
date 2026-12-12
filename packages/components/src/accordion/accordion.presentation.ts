import {
  attachPartClass,
  attrParsers,
  coerceAttrValue,
  defineComponent,
  resolvePartStyle,
  signal,
  type PartStyleConfig,
} from "@spinjs/components/runtime";

/**
 * Accordion on the platform: buttons own `aria-expanded`, the panel is
 * the grid-row wrapper the details primitive uses (0fr closed, 1fr
 * open) so height is asserted every frame with no measurement pass.
 * There is no machine here — `attach` owns the open set, single vs
 * multiple, disabled items, and arrow-key roving; the template owns the
 * track and panel surfaces through the bags.
 *
 * Declarative reads at attach time: `multiple` (several items may stay
 * open), `data-default-value` (comma list of initially open values),
 * `data-disabled-values` (comma list of values that cannot open).
 */

export interface AccordionValueChange {
  readonly value: readonly string[];
}

export type AccordionOpenStyle = PartStyleConfig<"open" | "closed">;

export interface AccordionApi {
  readonly value: readonly string[];
  toggle(value: string): void;
  expand(value: string): void;
  collapse(value: string): void;
  Root(style?: AccordionOpenStyle): Record<string, unknown>;
  Item(value: string, style?: AccordionOpenStyle): Record<string, unknown>;
  Trigger(value: string, style?: AccordionOpenStyle): Record<string, unknown>;
  Panel(value: string, style?: AccordionOpenStyle): Record<string, unknown>;
  Chevron(value: string, style?: AccordionOpenStyle): Record<string, unknown>;
}

let instanceCounter = 0;

function listAttr(el: Element, name: string): string[] {
  const raw = el.getAttribute(name);
  if (raw === null || raw === "") return [];
  return raw.split(",").map((part) => part.trim()).filter((part) => part !== "");
}

export function attachAccordion(el: Element): AccordionApi {
  const multiple = el.hasAttribute("multiple");
  const disabled = new Set(listAttr(el, "data-disabled-values"));
  const openState = signal<string[]>(listAttr(el, "data-default-value").filter((v) => !disabled.has(v)));
  let reported: string | undefined;

  const emit = (value: readonly string[]): void => {
    el.dispatchEvent(
      new CustomEvent("value-change", { detail: { value: [...value] }, bubbles: true }),
    );
  };

  const setValue = (next: string[]): void => {
    openState(next);
    const key = next.join(",");
    if (reported === key) return;
    reported = key;
    emit(next);
  };

  const isOpen = (value: string): boolean => openState().includes(value);

  const toggle = (value: string): void => {
    if (disabled.has(value)) return;
    if (multiple) {
      setValue(isOpen(value) ? openState().filter((v) => v !== value) : [...openState(), value]);
    } else {
      setValue(isOpen(value) ? [] : [value]);
    }
  };

  const expand = (value: string): void => {
    if (disabled.has(value) || isOpen(value)) return;
    setValue(multiple ? [...openState(), value] : [value]);
  };

  const collapse = (value: string): void => {
    if (!isOpen(value)) return;
    setValue(openState().filter((v) => v !== value));
  };

  el.addEventListener("keydown", (event) => {
    const key = (event as KeyboardEvent).key;
    if (key !== "ArrowDown" && key !== "ArrowUp" && key !== "Home" && key !== "End") return;
    const triggers = [...el.querySelectorAll<HTMLElement>('[data-part="trigger"]:not([disabled])')];
    if (triggers.length === 0) return;
    const current = triggers.indexOf(document.activeElement as HTMLElement);
    let next: number;
    if (key === "Home") next = 0;
    else if (key === "End") next = triggers.length - 1;
    else {
      next = current + (key === "ArrowDown" ? 1 : -1);
      if (next < 0 || next >= triggers.length) return;
    }
    triggers[next]?.focus();
    event.preventDefault();
  });

  const instance = el.id !== "" ? el.id : `${"accordion-"}${++instanceCounter}`;

  const bag = (
    part: string,
    value: string,
    props: Record<string, unknown>,
    style?: AccordionOpenStyle,
  ): Record<string, unknown> => {
    const open = isOpen(value);
    return attachPartClass(
      {
        "data-scope": "accordion",
        "data-part": part,
        "data-value": value,
        "data-state": open ? "open" : "closed",
        ...props,
      },
      resolvePartStyle(style, { open, closed: !open }),
    );
  };

  return {
    get value(): readonly string[] {
      return [...openState()];
    },
    toggle,
    expand,
    collapse,
    Root: (style) =>
      attachPartClass(
        {
          "data-scope": "accordion",
          "data-part": "root",
          ...(multiple ? { "data-multiple": "true" } : {}),
        },
        resolvePartStyle(style, { open: openState().length > 0, closed: openState().length === 0 }),
      ),
    Item: (value, style) =>
      bag(
        "item",
        value,
        disabled.has(value) ? { "data-disabled": "true" } : {},
        style,
      ),
    Trigger: (value, style) =>
      bag(
        "trigger",
        value,
        {
          id: `${instance}:trigger:${value}`,
          type: "button",
          "aria-expanded": isOpen(value),
          "aria-controls": `${instance}:panel:${value}`,
          ...(disabled.has(value) ? { disabled: true, "aria-disabled": "true" } : {}),
          onClick: () => toggle(value),
        },
        style,
      ),
    Panel: (value, style) => {
      const open = isOpen(value);
      return bag(
        "panel",
        value,
        {
          id: `${instance}:panel:${value}`,
          role: "region",
          "aria-labelledby": `${instance}:trigger:${value}`,
          style: {
            gridTemplateRows: open ? "1fr" : "0fr",
            visibility: open ? "visible" : "hidden",
          },
        },
        style,
      );
    },
    Chevron: (value, style) =>
      bag(
        "chevron",
        value,
        {
          "aria-hidden": "true",
          style: { transform: isOpen(value) ? "rotate(180deg)" : "rotate(0deg)" },
        },
        style,
      ),
  };
}

export const accordion = defineComponent({
  name: "accordion",
  attach: {
    attach: attachAccordion,
    parts: ["root", "item", "trigger", "panel", "chevron"],
    readers: ["value"],
    methods: ["toggle", "expand", "collapse"],
    commands: ["toggle", "expand", "collapse"],
  },
  parts: {},
  commands: {},
  events: {
    "value-change": {
      prop: "onValueChange",
      watch: () => [],
      detail: () => ({ value: [] as string[] }),
    },
  },
  elementProps: {
    multiple: attrParsers.bool,
    "data-default-value": coerceAttrValue,
    "data-disabled-values": coerceAttrValue,
  },
});
