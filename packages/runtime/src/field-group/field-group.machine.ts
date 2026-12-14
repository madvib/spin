import {
  attachPartClass,
  defineComponent,
  resolvePartStyle,
  type PartStyleConfig,
} from "@spinjs/runtime/runtime";

const SCOPE = "field-group";

export type FieldGroupInvalidStyle = PartStyleConfig<"invalid" | "valid">;

export interface FieldGroupApi {
  readonly invalid: boolean;
  Root(style?: FieldGroupInvalidStyle): Record<string, unknown>;
  Label(style?: FieldGroupInvalidStyle): Record<string, unknown>;
  Control(style?: FieldGroupInvalidStyle): Record<string, unknown>;
  Icon(style?: FieldGroupInvalidStyle): Record<string, unknown>;
  Action(style?: FieldGroupInvalidStyle): Record<string, unknown>;
  Helper(style?: FieldGroupInvalidStyle): Record<string, unknown>;
  Error(style?: FieldGroupInvalidStyle): Record<string, unknown>;
}

let instanceCounter = 0;

export function attachFieldGroup(el: Element): FieldGroupApi {
  const has = (part: string): boolean => {
    if (typeof el.querySelector !== "function") return false;
    try {
      return el.querySelector(`[data-part="${part}"]`) !== null;
    } catch {
      return false;
    }
  };
  const invalid = has("error");
  const instance = el.id !== "" ? el.id : `${SCOPE}-${++instanceCounter}`;
  const labelId = `${instance}:label`;
  const controlId = `${instance}:control`;
  const helperId = `${instance}:helper`;
  const errorId = `${instance}:error`;

  const describedBy: string[] = [];
  if (has("helper")) describedBy.push(helperId);
  if (invalid) describedBy.push(errorId);

  const states = { invalid, valid: !invalid };

  const bag = (
    part: string,
    props: Record<string, unknown>,
    style?: FieldGroupInvalidStyle,
  ): Record<string, unknown> =>
    attachPartClass(
      { "data-scope": SCOPE, "data-part": part, ...props },
      resolvePartStyle(style, states),
    );

  return {
    get invalid(): boolean {
      return invalid;
    },
    Root: (style) => bag("root", {}, style),
    Label: (style) => bag("label", { id: labelId, htmlFor: controlId }, style),
    Control: (style) =>
      bag(
        "control",
        {
          id: controlId,
          "aria-labelledby": labelId,
          ...(describedBy.length > 0 ? { "aria-describedby": describedBy.join(" ") } : {}),
          ...(invalid ? { "aria-invalid": "true" } : {}),
        },
        style,
      ),
    Icon: (style) => bag("icon", { "data-icon": "" }, style),
    Action: (style) => bag("action", { "data-action": "" }, style),
    Helper: (style) => bag("helper", { id: helperId }, style),
    Error: (style) => bag("error", { id: errorId, role: "alert" }, style),
  };
}

export const fieldGroup = defineComponent({
  name: SCOPE,
  attach: {
    attach: attachFieldGroup,
    parts: ["root", "label", "control", "icon", "action", "helper", "error"],
    readers: ["invalid"],
    methods: [],
    commands: [],
  },
  parts: {},
  commands: {},
  events: {},
});
