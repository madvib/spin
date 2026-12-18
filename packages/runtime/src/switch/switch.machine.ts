import {
  attachPartClass,
  attrParsers,
  coerceBool,
  defineComponent,
  resolvePartStyle,
  signal,
  type PartStyleConfig,
} from "../runtime/index.ts";

const SCOPE = "switch";

/** A button owns `role="switch"` (a native input cannot contain thumb and labels); checked mirrors onto a hidden checkbox when rendered. */

export interface SwitchCheckedChange {
  readonly checked: boolean;
}

export type SwitchCheckedStyle = PartStyleConfig<"checked" | "unchecked">;

export interface SwitchApi {
  readonly checked: boolean;
  toggle(): void;
  setChecked(next: boolean): void;
  Root(style?: SwitchCheckedStyle): Record<string, unknown>;
  Control(style?: SwitchCheckedStyle): Record<string, unknown>;
  Thumb(style?: SwitchCheckedStyle): Record<string, unknown>;
  OnLabel(style?: SwitchCheckedStyle): Record<string, unknown>;
  OffLabel(style?: SwitchCheckedStyle): Record<string, unknown>;
  Hidden(style?: SwitchCheckedStyle): Record<string, unknown>;
}

let instanceCounter = 0;

export function attachSwitch(el: Element): SwitchApi {
  const checkedState = signal(
    coerceBool(el.getAttribute("checked"), false) ?? false,
  );
  let reported: boolean | undefined;

  const emit = (checked: boolean): void => {
    el.dispatchEvent(
      new CustomEvent("checked-change", { detail: { checked }, bubbles: true }),
    );
  };

  const setChecked = (next: boolean): void => {
    checkedState(next);
    if (reported === next) return;
    reported = next;
    emit(next);
  };

  const toggle = (): void => setChecked(!checkedState());

  const isChecked = (): boolean => checkedState();
  const states = (): { checked: boolean; unchecked: boolean } => ({
    checked: isChecked(),
    unchecked: !isChecked(),
  });

  const instance = el.id !== "" ? el.id : `${SCOPE}-${++instanceCounter}`;
  const controlId = `${instance}:control`;

  const bag = (
    part: string,
    props: Record<string, unknown>,
    style?: SwitchCheckedStyle,
  ): Record<string, unknown> =>
    attachPartClass(
      { "data-scope": SCOPE, "data-part": part, ...props },
      resolvePartStyle(style, states()),
    );

  return {
    get checked(): boolean {
      return isChecked();
    },
    toggle,
    setChecked,
    Root: (style) => bag("root", {}, style),
    Control: (style) =>
      bag(
        "control",
        {
          id: controlId,
          type: "button",
          role: "switch",
          get ["aria-checked"](): boolean {
            return isChecked();
          },
          "data-state": isChecked() ? "checked" : "unchecked",
          onClick: toggle,
        },
        style,
      ),
    Thumb: (style) =>
      bag(
        "thumb",
        {
          "aria-hidden": "true",
          style: {
            transform: isChecked() ? "translateX(var(--switch-travel, 1.25rem))" : "translateX(0)",
          },
        },
        style,
      ),
    OnLabel: (style) =>
      bag(
        "on-label",
        {
          "aria-hidden": "true",
          style: { opacity: isChecked() ? 1 : 0 },
        },
        style,
      ),
    OffLabel: (style) =>
      bag(
        "off-label",
        {
          "aria-hidden": "true",
          style: { opacity: isChecked() ? 0 : 1 },
        },
        style,
      ),
    Hidden: (style) =>
      bag(
        "hidden",
        {
          type: "checkbox",
          "aria-hidden": "true",
          tabIndex: -1,
          get checked(): boolean {
            return isChecked();
          },
        },
        style,
      ),
  };
}

/** Switch toggling a boolean value. Provides root, control, thumb, on/off label and hidden checkbox parts. */
export const switchComponent = defineComponent({
  name: SCOPE,
  attach: {
    attach: attachSwitch,
    parts: ["root", "control", "thumb", "on-label", "off-label", "hidden"],
    readers: ["checked"],
    methods: ["toggle", "setChecked"],
    commands: ["toggle", "setChecked"],
  },
  parts: {},
  commands: {},
  events: {
    "checked-change": {
      prop: "onCheckedChange",
      watch: () => [],
      detail: () => ({ checked: false }),
    },
  },
  elementProps: {
    checked: attrParsers.bool,
  },
});
