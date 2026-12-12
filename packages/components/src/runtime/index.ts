export {
  batch,
  computed,
  effect,
  own,
  scope,
  signal,
  trigger,
  untrack,
  type OwnerScope,
  type Signal,
} from "./core/signal.ts";

import type { CustomEventsOf, MachineController } from "./component/define.ts";

export { attrParsers, define, scopeOf, uniqueId, writeProp, type AttributeParser, type BuildContext, type ElementSpec } from "./scope/element.ts";
export { focuser, ids, measurer, type IdFn } from "./component/ids.ts";
export {
  coerceAttrValue,
  coerceBool,
  coerceInt,
  coerceJsonArray,
  coerceList,
  coerceObjectArrayItems,
  coerceString,
  isRecord,
  props,
  resolveSfcProps,
  type SfcPropDecl,
} from "./props.ts";
export {
  attachPartClass,
  authoredProps,
  type ControllerFor,
  defineComponent,
  type MachineControllerFor,
  pickCallback,
  resolvePartStyle,
  textProp,
  type DefinedComponent,
  type SpinElementCommands,
  type SpinElementEvents,
  type SpinElementProps,
  type ElementCommandsOf,
} from "./component/synthesize.ts";
export {
  clampValue,
  closestIndex,
  getNextStepValue,
  getPercentValue,
  getPreviousStepValue,
  getValuePercent,
  getValueRanges,
  isInteractive,
  round10,
  snapValueToStep,
} from "./math/index.ts";
export {
  dataAttr,
  isComposing,
  type AnyEvent,
  type ApiOf,
  type ClassInput,
  type CommandDef,
  type ComponentDef,
  type CustomEventsOf,
  type DeepReadonly,
  type EventDef,
  type MachineController,
  type PartDef,
  type PartPropsFn,
  type PartStyleConfig,
  type PartVariantsOf,
  type PartView,
  type PropParser,
  type SlotCallFn,
  type SlotDef,
  type SlotView,
  type SlotViewFor,
  type ViewFor,
} from "./component/define.ts";
/**
 * The machine contract: what a `<name>.presentation.ts` module provides.
 *
 * `createBridge` builds the live api from scope props; `events` is the
 * authored out-side: each CustomEvent name maps to the callback prop that
 * fires it and the detail mapper. The plugin codegen turns each entry into
 * a machine prop that dispatches on `el`. A misspelled `on` never fires,
 * so presentations annotate against this rather than widening to `unknown`.
 */
export interface MachineEventContract<TDetail = unknown> {
  /** The callback prop name, e.g. `onValueChange`. */
  readonly on: string;
  /**
   * Maps the callback payload to the event's `detail`. `any` in, typed
   * out: payload shapes are per-machine and untyped at this seam,
   * so the mapper narrows and the event carries the narrowed type.
   */
  readonly detail: (change: any) => TDetail;
}
export interface MachineDef {
  /**
   * Builds the bridge from scope props, the element root, and the machine
   * id. Props arrive as a live reader (the element's prop store), never a
   * snapshot. The returned api is what the markup spreads; `controller` is
   * the plain JS handle to the same machine instance.
   */
  readonly createBridge: (
    props: () => Record<string, unknown>,
    root: () => Element,
    id: string,
  ) => { readonly api: object; readonly controller: MachineController; dispose(): void };
  /**
   * Every command name, event-backed and view alike. The element installs
   * only `viewCommands`; event-backed commands go through the controller.
   */
  readonly commands?: readonly string[];
  /** View-only command names the element installs as methods. */
  readonly viewCommands?: readonly string[];
  /**
   * Authored out-side: each CustomEvent name maps to a callback prop the
   * bridge reports through and the detail mapper. The plugin codegen turns
   * each entry into a machine prop that dispatches on `el`. A misspelled
   * `on` never fires, so presentations annotate against this rather than
   * widening to `unknown`.
   */
  readonly events?: Readonly<Record<string, MachineEventContract>>;
}

/**
 * The platform-tier def: a thin layer over what the browser already does.
 *
 * Same slot as a MachineDef — markup `consume`s it the same way, commands
 * install the same way, events map the same way, and the app-controller
 * surface is identical. The difference is only who owns the state: here the
 * platform does, and `attach` wires the native behavior to the declared
 * commands and events. This is the progressive-enhancement tier: no machine,
 * no bridge machinery, just the adapter that makes the platform's controller
 * look like ours.
 */
export interface ControllerManifest {
  readonly parts: readonly string[];
  readonly slots: readonly string[];
  readonly readers: readonly string[];
  readonly methods: readonly string[];
  readonly commands: readonly string[];
  readonly events: readonly string[];
}

export interface ControllerDef<Api extends object = object> {
  /** Wires the element's native behavior; returns the api markup spreads. */
  attach(el: Element): Api;
  /** Part keys exposed by this controller. */
  readonly parts?: readonly string[];
  /** Reader keys exposed by this controller. */
  readonly readers?: readonly string[];
  /** Method keys exposed by this controller. */
  readonly methods?: readonly string[];
  /** Commands the element installs, as with a machine def. */
  readonly commands?: readonly string[];
  /** Authored events, as with a machine def. */
  readonly events?: Readonly<Record<string, MachineEventContract>>;
}

/**
 * Build a platform-tier controller def that is also callable in `<script>`:
 * the call typechecks the markup's binding (`const ctl = popover()`), while
 * the compiler wires the live element through `attach(el)`.
 */
export function defineController<
  const D extends ControllerDef<any>,
>(
  def: D,
):
  & D
  & (() => D extends { attach(el: Element): infer Api extends object } ? Api : never)
  & { readonly __events?: CustomEventsOf<D>; readonly manifest: ControllerManifest } {
  const callable = (): never => {
    throw new Error(
      "[spin] controller() is a <script> binding compiled by spin-components; the element wires attach(el)",
    );
  };
  const manifest: ControllerManifest = {
    parts: def.parts ?? [],
    slots: [],
    readers: def.readers ?? [],
    methods: def.methods ?? [],
    commands: def.commands ?? [],
    events: Object.keys(def.events ?? {}),
  };
  return Object.assign(callable, def, { manifest }) as never;
}
export {
  consume,
  createScopeTable,
  type Handle,
  type ScopeTable,
} from "./scope/table.ts";


export { createAction, runAction, type ElementAction, type SlotLookup } from "./directives/use.ts";
export { ACTIONS } from "./actions/index.ts";
export { on } from "./directives/use.ts";
export {
  bindAttr,
  bindChecked,
  bindDynamic,
  bindProp,
  bindText,
  bindValue,
  classOf,
  placeSlot,
  projectSlots,
  type Binding,
  type Writable,
} from "./directives/bind.ts";
export { bindFor, type BindForOptions, type RenderedItem } from "./directives/for.ts";
export { bindIf, type BindIfOptions, type BranchRender } from "./directives/if.ts";
export { text, tpl, view, type ReactiveText, type Rendered } from "./directives/tpl.ts";
export * from "./syntax/index.ts";

/**
 * The ARIA vocabulary: the attribute sets a part states.
 *
 * A primitive states the attributes it owns and nothing else, so a part
 * spreads it beside the attributes it owns itself.
 */
export {
  ariaAutocomplete,
  ariaBusy,
  ariaControls,
  ariaCurrent,
  ariaDescription,
  ariaDescribedBy,
  ariaDisabled,
  ariaFlag,
  ariaHidden,
  ariaInvalid,
  ariaLabelledBy,
  ariaOrientation,
  ariaOwns,
  ariaPressed,
  ariaReadOnly,
  ariaRequired,
  ariaRoleDescription,
  ariaState,
  comboboxInput,
  disclosureTrigger,
  listSurface,
  liveRegion,
  optionRow,
  sliderThumb,
  type AriaAutocomplete,
  type AriaCurrent,
  type AriaFragment,
  type AriaHasPopup,
  type AriaLive,
  type AriaOrientation,
  type AriaPartRef,
  type AriaState,
  type AriaTarget,
  type AriaValue,
} from "./aria.ts";

export { load, type LoaderActions, type LoaderScope } from "./directives/load.ts";
export { bindActionProps, bindSpread } from "./directives/spread.ts";

/**
 * The machine API: one function, one object.
 *
 * `createMachine({ context, initial, states, assigns, conds })` — the
 * config says what the machine IS, the assigns and the guards say what
 * it DOES, each bound to the event it answers. A machine knows nothing
 * about props, hosts, or markup.
 */
export {
  createMachine,
  interpret,
  type Assign,
  type AssignFor,
  type Config,
  type EventMap,
  type EventName,
  type EventNames,
  type EventObject,
  type EventOf,
  type EventUnion,
  type GuardFor,
  type Machine,
  type MachineSpec,
  type Service,
  type State,
  type Transition,
  type Transitions,
} from "./machine/fsm/machine.ts";
export { defaultTwin, resolveTwins } from "./props.ts";
