// The browser-safe surface: values, callables, and compilers with no
// Node-only imports. oxc lives behind usage/project (the root entry),
// so app bundles never resolve it.
export {
  add,
  animate,
  autoFill,
  autoFit,
  blur,
  ch,
  cx,
  div,
  em,
  flex,
  icon,
  inset,
  insetShadow,
  dotGrid,
  linearGradient,
  radialGradient,
  max,
  min,
  mix,
  mul,
  neg,
  outset,
  pct,
  polygon,
  rem,
  scale,
  side,
  sub,
  text,
  translate,
  translateX,
  translateY,
  dvh,
  v,
  vh,
  vw,
} from "./values.ts";
export type {
  AutoFill,
  AutoFit,
  AxisFn,
  Blur,
  BorderStyle,
  Calc,
  CalcArg,
  CalcOp,
  Ch,
  ClipPoint,
  ClipShape,
  Em,
  FlexTriple,
  Geometry,
  Gradient,
  RadialGradient,
  GradientDirection,
  GradientStop,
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
  TranslateAxis,
  VarFallback,
  VarRef,
  Dvh,
  Vh,
  Vw,
} from "./values.ts";
export { definePrimitive } from "./schema.ts";
export type {
  CallablePrimitive,
  CssProp,
  DeclVars,
  FlatDecls,
  Primitive,
  StateKey,
  StyleDecls,
  StyleFn,
  StyleValue,
  TransitionProp,
  TransitionStep,
} from "./schema.ts";
export { compileSlotPrimitive, defineSlotPrimitive } from "./slots.ts";
export type {
  CallableSlotPrimitive,
  CompiledSlots,
  SlotClasses,
  SlotPrimitiveDef,
} from "./slots.ts";
export {
  acceptsKeyword,
  balancedSelector,
  compilePrimitive,
  cssPropertyName,
  emitDeclarations,
  emitValue,
  keywordsFor,
  varAssignCss,
  NUMERIC_PROPS,
  TOKEN_PROPS,
} from "./compiler.ts";
export type { Compiled, CompileOptions, CompositeTable, PropTrace } from "./compiler.ts";
export { Box, Grid, Row, Stack, compilePattern, hashProps, resolveProps } from "./patterns.ts";
export {
  compileUtilities,
  escapeClassName,
  flattenUiProps,
  serializeValue,
  stableStringify,
  ui,
  utilityClassName,
} from "./utilities.ts";
export type {
  FlattenedUi,
  ResponsiveMap,
  UiProps,
  UtilitiesOut,
  UtilityDecl,
} from "./utilities.ts";
export type {
  Align,
  BoxProps,
  CompiledPattern,
  Direction,
  Display,
  Justify,
  Responsive,
} from "./patterns.ts";
export { gate, scanSource } from "./fence.ts";
export type { FenceMode, GateResult, Violation } from "./fence.ts";
export { closest } from "./diagnostics.ts";
export type { Diagnostic, DiagnosticCode } from "./diagnostics.ts";
export { CONTRAST_FLOOR, checkContrast } from "./contrast.ts";
export type { ContrastPair, Palette } from "./contrast.ts";
