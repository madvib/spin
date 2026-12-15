// Primitive + declaration schema. Property names verify against csstype;
// strings are closed keywords/notations — open text stays fenced behind
// helpers like text().
import type { Properties } from "csstype";
import type {
  AutoFill,
  AutoFit,
  AxisFn,
  Blur,
  Calc,
  Ch,
  ClipShape,
  Em,
  FlexTriple,
  Gradient,
  RadialGradient,
  Keyframes,
  Mix,
  Neg,
  Pct,
  Rem,
  ScaleFn,
  ShadowLayer,
  Side,
  Text,
  TokenRef,
  Translate,
  VarRef,
  Dvh,
  Vh,
  Vw,
} from "./values.ts";

const SUPPORTED = [
  "display",
  "alignItems",
  "gap",
  "borderRadius",
  "color",
  "backgroundColor",
  "paddingInline",
  "paddingBlock",
  "padding",
  "lineHeight",
  "width",
  "height",
  "maxWidth",
  "minWidth",
  "marginInline",
  "flexDirection",
  "justifyContent",
  "flexWrap",
  "flex",
  "textAlign",
  "whiteSpace",
  "position",
  "containerType",
  "containerName",
  "filter",
  "backgroundPosition",
  "objectPosition",
  "mixBlendMode",
  "maskImage",
  "maskSize",
  "maskRepeat",
  "maskPosition",
  "gridAutoColumns",
  "gridAutoRows",
  "placeContent",
  "contain",
  "contentVisibility",
  "fontStretch",
  "textBoxTrim",
  "inset",
  "insetInline",
  "insetBlock",
  "top",
  "left",
  "overflow",
  "scrollbarGutter",
  "overflowX",
  "pointerEvents",
  "fontVariantNumeric",
  "borderColor",
  "borderStyle",
  "borderWidth",
  "borderRight",
  "borderLeft",
  "fontFamily",
  "fontSize",
  "fontWeight",
  "letterSpacing",
  "cursor",
  "userSelect",
  "touchAction",
  "textDecoration",
  "boxShadow",
  "backdropFilter",
  "WebkitBackdropFilter",
  "verticalAlign",
  "textTransform",
  "aspectRatio",
  "transitionDuration",
  "transitionTimingFunction",
  "transitionProperty",
  "WebkitTapHighlightColor",
  "minHeight",
  "outlineWidth",
  "outlineStyle",
  "outlineColor",
  "outlineOffset",
  "borderInlineStartColor",
  "borderInlineEndColor",
  "borderStartStartRadius",
  "borderStartEndRadius",
  "borderEndStartRadius",
  "borderEndEndRadius",
  "gridTemplateColumns",
  "gridTemplateRows",
  "gridColumn",
  "gridRow",
  "rowGap",
  "columnGap",
  "marginBlock",
  "transform",
  "perspective",
  "willChange",
  "tableLayout",
  "visibility",
  "zIndex",
  "isolation",
  "margin",
  "listStyleType",
  "marginBlockStart",
  "marginBlockEnd",
  "marginInlineStart",
  "marginInlineEnd",
  "bottom",
  "right",
  "overflowY",
  "opacity",
  "flexGrow",
  "flexBasis",
  "boxSizing",
  "borderCollapse",
  "borderSpacing",
  "maxHeight",
  "blockSize",
  "inlineSize",
  "minInlineSize",
  "interpolateSize",
  "alignSelf",
  "justifyItems",
  "appearance",
  "MozAppearance",
  "WebkitAppearance",
  "textDecorationLine",
  "textDecorationColor",
  "textDecorationThickness",
  "textUnderlineOffset",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "paddingBlockStart",
  "paddingBlockEnd",
  "paddingInlineStart",
  "paddingInlineEnd",
  "marginTop",
  "marginRight",
  "marginBottom",
  "marginLeft",
  "transitionDelay",
  "transitionBehavior",
  "transformOrigin",
  "overflowWrap",
  "wordBreak",
  "resize",
  "borderBlockStartColor",
  "border",
  "borderTop",
  "borderBottom",
  "borderInlineStart",
  "borderInlineEnd",
  "borderBlockStart",
  "borderBlockEnd",
  "clipPath",
  "content",
  "animation",
  "rotate",
  "scale",
  "translate",
  "backgroundImage",
  "backgroundSize",
  "backgroundRepeat",
  "outline",
  "borderInlineStartWidth",
  "borderInlineWidth",
  "insetBlockStart",
  "insetBlockEnd",
  "insetInlineStart",
  "insetInlineEnd",
  "transition",
  "backgroundClip",
  "animationName",
  "animationDuration",
  "animationTimingFunction",
  "animationDelay",
  "animationIterationCount",
  "animationDirection",
  "animationFillMode",
  "animationPlayState",
  "anchorName",
  "positionAnchor",
  "positionArea",
  "textOverflow",
  "order",
  "placeItems",
  "writingMode",
  "scrollbarWidth",
  "fontStyle",
  "flexShrink",
  "alignContent",
  "scrollMargin",
  "scrollMarginTop",
  "gridAutoFlow",
  "borderTopWidth",
  "borderTopStyle",
  "borderBottomWidth",
  "borderBottomStyle",
  "borderLeftWidth",
  "borderLeftStyle",
  "borderRightWidth",
  "borderRightStyle",
  "borderTopColor",
  "borderBottomColor",
  "borderLeftColor",
  "borderRightColor",
  "borderInlineEndWidth",
  "objectFit",
  "scrollSnapType",
  "scrollSnapAlign",
  "scrollBehavior",
  "overscrollBehavior",
  "fill",
  "accentColor",
  "imageRendering",
  "stroke",
  "justifySelf",
] as const satisfies readonly (keyof Properties)[];

export type CssProp = (typeof SUPPORTED)[number];

/** The properties utilities accept, in cascade order. */
export const CSS_PROPS: readonly string[] = SUPPORTED;

export const isCssProp = (prop: string): prop is CssProp =>
  (SUPPORTED as readonly string[]).includes(prop);

export type StyleValue =
  | TokenRef
  | Mix
  | Blur
  | Neg
  | Pct
  | Rem
  | Em
  | Vw
  | Vh
  | Dvh
  | Ch
  | Translate
  | Side
  | Calc
  | ClipShape
  | Text
  | AutoFill
  | AutoFit
  | ScaleFn
  | AxisFn
  | Keyframes
  | VarRef
  | Gradient
  | RadialGradient
  | FlexTriple
  | ShadowLayer
  | TransitionStep
  | string
  | number
  | readonly StyleValue[];

export type StyleFn = Translate | ScaleFn | AxisFn;
/** Transition steps name camelCase props (mapped at emit) or discrete literals. */
export type TransitionProp = CssProp | "overlay" | "content-visibility";
export interface TransitionStep {
  readonly property: TransitionProp;
  readonly duration: TokenRef;
  readonly easing: TokenRef | "allow-discrete";
}
/** Nested rule bodies: one level, no vars, no deeper nests. */
export type FlatDecls = Omit<StyleDecls, "nest" | "vars">;
/** Custom-property assignments: tokens, lengths, or transparent. */
export type DeclVars = Readonly<Record<string, TokenRef | number | "transparent">>;
export type StyleDecls = Partial<Record<CssProp, StyleValue>> & {
  /** Named type composite (font.style.*), expanded at compile. */
  readonly textStyle?: string;
  /** Descendant rules: `&` substitutes the parent selector, else appended. Several bodies share one selector for at-rule pairs. */
  readonly nest?: Readonly<Record<string, FlatDecls | readonly FlatDecls[]>>;
  /** Custom properties, emitted first so declarations can reference them. */
  readonly vars?: DeclVars;
  /** At-rule wrapper for the block. */
  readonly at?: "starting-style";
};

export type StateKey =
  | "hover"
  | "focus"
  | "focusVisible"
  | "focusWithin"
  | "active"
  | "disabled"
  | "busy"
  | "popoverOpen"
  | "checked"
  | "indeterminate"
  | "open"
  | "modal"
  | "placeholder"
  | "groupHover"
  | "groupFocus"
  | "first"
  | "last"
  | "before"
  | "after"
  | "marker"
  | "selection"
  | "motionReduce";

export interface Primitive {
  readonly base?: StyleDecls;
  readonly variants?: Record<string, Record<string, StyleDecls>>;
  readonly defaultVariants?: Record<string, string>;
  readonly compoundVariants?: {
    readonly when: Record<string, string>;
    readonly state?: StateKey;
    readonly apply: StyleDecls;
  }[];
  readonly states?: Partial<Record<StateKey, StyleDecls>>;
}

export type CallablePrimitive<Selection = Record<string, string>> = ((sel?: Selection) => string) & {
  readonly definition: Primitive;
  readonly primitiveName: string;
};

type Selection<V> = keyof V extends never
  ? Record<string, never>
  : { [Axis in keyof V]?: keyof V[Axis] & string };

export function definePrimitive<V extends NonNullable<Primitive["variants"]> = Record<never, never>>(
  name: string,
  definition: Omit<Primitive, "variants"> & { readonly variants?: V },
): CallablePrimitive<Selection<V>> {
  const fn = ((sel: Record<string, string> = {}) => {
    const full = { ...definition.defaultVariants, ...sel };
    return [name, ...Object.entries(full).map(([axis, value]) => `${name}--${axis}-${value}`)].join(
      " ",
    );
  }) as CallablePrimitive<Selection<V>>;
  (fn as { definition: Primitive }).definition = definition;
  (fn as { primitiveName: string }).primitiveName = name;
  return fn;
}
