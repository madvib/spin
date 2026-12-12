import {
  attachPartClass,
  attrParsers,
  defineComponent,
  resolvePartStyle,
  signal,
  type PartStyleConfig,
} from "@spinjs/components/runtime";

/**
 * Switch on the platform: a button owning `role="switch"`, because the
 * native input cannot contain the thumb and on/off labels the track
 * carries. The browser owns the click and keyboard activation; `attach`
 * owns the checked state both render from, reports it through
 * `checked-change`, and mirrors it onto a hidden checkbox when the
 * template renders one, so forms see the value under the control's name.
 * Track and thumb geometry are template styles (the `switch` primitive
 * remains the native-input idiom for label-adjacent switches).
 */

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
  const readChecked = (): boolean => el.getAttribute("checked") === "true";
  const checkedState = signal(readChecked());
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

  const instance = el.id !== "" ? el.id : `${"switch-"}${++instanceCounter}`;
  const controlId = `${instance}:control`;

  const bag = (
    part: string,
    props: Record<string, unknown>,
    style?: SwitchCheckedStyle,
  ): Record<string, unknown> =>
    attachPartClass(
      { "data-scope": "switch", "data-part": part, ...props },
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

export const switchComponent = defineComponent({
  name: "switch",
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
