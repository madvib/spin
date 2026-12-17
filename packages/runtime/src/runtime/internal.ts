/** The compiler's ABI: symbols the emitter writes into generated code, reached by module path. */

export {
  type ElementAction,
  runAction,
  type SlotLookup,
} from "./directives/use.ts";
export { on } from "./directives/use.ts";
export {
  bindAttr,
  bindChecked,
  bindDynamic,
  type Binding,
  bindProp,
  bindText,
  bindValue,
  type Writable,
} from "./directives/bind.ts";
export {
  bindFor,
  type BindForOptions,
  type RenderedItem,
} from "./directives/for.ts";
export {
  bindIf,
  type BindIfOptions,
  type BranchRender,
} from "./directives/if.ts";
export {
  type ReactiveText,
  type Rendered,
  text,
  tpl,
  view,
} from "./directives/tpl.ts";
export { parse } from "@spinjs/spinnaret/markup";
export {
  type AttributeParser,
  type BuildContext,
  define,
  type ElementSpec,
} from "./scope/element.ts";
export {
  batch,
  computed,
  effect,
  own,
  type OwnerScope,
  scope,
  signal,
  trigger,
  untrack,
} from "./core/signal.ts";
export { load } from "./directives/load.ts";
export { bindActionProps, bindSpread } from "./directives/spread.ts";
