/** Every machine-backed component factory, behind one door. */

export { accordion } from "./accordion/accordion.platform.ts";
export { angleSlider } from "./angle-slider/angle-slider.machine.ts";
export { asyncList } from "./async-list/async-list.machine.ts";
export { avatar } from "./avatar/avatar.machine.ts";
export { carousel } from "./carousel/carousel.machine.ts";
export { cascade } from "./cascade-select/cascade.machine.ts";
export { colorPicker } from "./color-picker/color-picker.machine.ts";
export { combobox } from "./combobox/combobox.machine.ts";
export { dateInput } from "./date-input/date-input.machine.ts";
export { datePicker } from "./date-picker/date-picker.machine.ts";
export { dialog } from "./dialog/dialog.platform.ts";
export { drawer } from "./drawer/drawer.platform.ts";
export { editable } from "./editable/editable.machine.ts";
export { fieldGroup } from "./field-group/field-group.platform.ts";
export { fileUpload } from "./file-upload/file-upload.machine.ts";
export { floatingPanel } from "./floating-panel/floating-panel.machine.ts";
export { hoverCard } from "./hover-card/hover-card.platform.ts";
export { imageCropper } from "./image-cropper/image-cropper.machine.ts";
export { listbox } from "./listbox/listbox.machine.ts";
export { menu } from "./menu/menu.machine.ts";
export { modePicker } from "./mode-picker/mode-picker.machine.ts";
export { navigationMenu } from "./navigation-menu/navigation-menu.machine.ts";
export { numberInput } from "./number-input/number-input.machine.ts";
export { pagination } from "./pagination/pagination.machine.ts";
export { pinInput } from "./pin-input/pin-input.machine.ts";
export { popover } from "./popover/popover.platform.ts";
export { ratingGroup } from "./rating-group/rating-group.machine.ts";
export { select } from "./select/select.machine.ts";
export { signaturePad } from "./signature-pad/signature-pad.machine.ts";
export { slider } from "./slider/slider.machine.ts";
export { splitter } from "./splitter/splitter.machine.ts";
export { steps } from "./steps/steps.machine.ts";
export { switchComponent } from "./switch/switch.machine.ts";
export { tabs } from "./tabs/tabs.machine.ts";
export { tags } from "./tags-input/tags.machine.ts";
export { themePicker } from "./theme-picker/theme-picker.machine.ts";
export { timer } from "./timer/timer.machine.ts";
export { toast } from "./toast/toast.machine.ts";
export { toc } from "./toc/toc.machine.ts";
export { toggleGroup } from "./toggle-group/toggle-group.machine.ts";
export { tooltip } from "./tooltip/tooltip.platform.ts";
export { tour } from "./tour/tour.machine.ts";
export { treeView } from "./tree-view/tree-view.machine.ts";
export { attachAccordion, type AccordionApi } from "./accordion/accordion.platform.ts";
export { attachDialog, type DialogApi } from "./dialog/dialog.platform.ts";
export { attachDrawer, type DrawerApi } from "./drawer/drawer.platform.ts";
export { attachFieldGroup, type FieldGroupApi } from "./field-group/field-group.platform.ts";
export { attachHoverCard, type HoverCardApi } from "./hover-card/hover-card.platform.ts";
export { attachPopover, type PopoverApi } from "./popover/popover.platform.ts";
export { attachTooltip, type TooltipApi } from "./tooltip/tooltip.platform.ts";
export { selectMachine } from "./select/select.machine.ts";
export type { TocArgs, TocItem, TocItemState, TocRow, TocState } from "./toc/toc.machine.ts";
export * from "./runtime/machine/fsm/machine.ts";

/** A purpose group for the machine rail: the shape every gallery reuses. */
export interface ComponentCategory {
  readonly id: string;
  readonly label: string;
  readonly members: readonly string[];
}

const CATEGORY_META: readonly { readonly id: string; readonly label: string }[] = [
  { id: "inputs", label: "Inputs" }, { id: "selectors", label: "Selection" }, { id: "navigation", label: "Navigation" }, { id: "display", label: "Display" }, { id: "overlays", label: "Overlays" }, { id: "layout", label: "Layout" }, { id: "media", label: "Media" },
];

const UNIFIED_META: readonly {
  readonly id: string;
  readonly label: string;
  readonly primitives: readonly string[];
}[] = [
  { id: "actions-navigation", label: "Actions & Navigation", primitives: ["button", "breadcrumbs", "join", "kbd"] },
  { id: "inputs", label: "Inputs", primitives: ["checkbox", "radio", "switch", "meter", "label", "field", "range"] },
  { id: "selection", label: "Selection", primitives: [] },
  { id: "overlays", label: "Overlays", primitives: ["dialog", "details", "tooltip"] },
  { id: "containers-layout", label: "Containers & Layout", primitives: ["card", "fieldset", "hr", "panel"] },
  { id: "display-media", label: "Display & Media", primitives: ["table", "stat", "alert", "badge", "progress", "skeleton", "swatch"] },
  { id: "typography-icons", label: "Typography & Icons", primitives: ["prose", "icon"] },
];

/**
 * The machine registry: one row per machine component, from which the
 * rail categories, unified groups, icons, and platform list below all
 * derive. Adding a machine is one row here plus its export statement.
 */
export interface MachineRegistryEntry {
  readonly id: string;
  readonly exportName: string;
  readonly category: string;
  readonly unified: string;
  readonly icon: string;
  readonly platform?: boolean;
}

export const MACHINES: readonly MachineRegistryEntry[] = [
  { id: "angle-slider", exportName: "angleSlider", category: "inputs", unified: "inputs", icon: "compass" },
  { id: "color-picker", exportName: "colorPicker", category: "inputs", unified: "inputs", icon: "palette" },
  { id: "date-input", exportName: "dateInput", category: "inputs", unified: "inputs", icon: "calendar-days" },
  { id: "date-picker", exportName: "datePicker", category: "inputs", unified: "inputs", icon: "calendar" },
  { id: "editable", exportName: "editable", category: "inputs", unified: "inputs", icon: "pencil" },
  { id: "file-upload", exportName: "fileUpload", category: "inputs", unified: "inputs", icon: "upload" },
  { id: "field-group", exportName: "fieldGroup", category: "inputs", unified: "inputs", icon: "text-cursor", platform: true },
  { id: "number-input", exportName: "numberInput", category: "inputs", unified: "inputs", icon: "hash" },
  { id: "pin-input", exportName: "pinInput", category: "inputs", unified: "inputs", icon: "key-round" },
  { id: "rating-group", exportName: "ratingGroup", category: "inputs", unified: "inputs", icon: "star" },
  { id: "slider", exportName: "slider", category: "inputs", unified: "inputs", icon: "sliders-horizontal" },
  { id: "tags-input", exportName: "tags", category: "inputs", unified: "inputs", icon: "tags" },
  { id: "toggle-group", exportName: "toggleGroup", category: "inputs", unified: "inputs", icon: "toggle-left" },
  { id: "cascade-select", exportName: "cascade", category: "selectors", unified: "selection", icon: "list-tree" },
  { id: "combobox", exportName: "combobox", category: "selectors", unified: "selection", icon: "chevrons-up-down" },
  { id: "listbox", exportName: "listbox", category: "selectors", unified: "selection", icon: "list" },
  { id: "menu", exportName: "menu", category: "selectors", unified: "actions-navigation", icon: "menu" },
  { id: "navigation-menu", exportName: "navigationMenu", category: "selectors", unified: "actions-navigation", icon: "navigation" },
  { id: "select", exportName: "select", category: "selectors", unified: "selection", icon: "chevron-down" },
  { id: "tree-view", exportName: "treeView", category: "selectors", unified: "selection", icon: "folder-tree" },
  { id: "accordion", exportName: "accordion", category: "navigation", unified: "overlays", icon: "chevrons-up-down", platform: true },
  { id: "mode-picker", exportName: "modePicker", category: "navigation", unified: "actions-navigation", icon: "sun-moon" },
  { id: "theme-picker", exportName: "themePicker", category: "navigation", unified: "actions-navigation", icon: "palette" },
  { id: "toc", exportName: "toc", category: "navigation", unified: "actions-navigation", icon: "list-tree" },
  { id: "async-list", exportName: "asyncList", category: "display", unified: "display-media", icon: "list-filter" },
  { id: "avatar", exportName: "avatar", category: "display", unified: "display-media", icon: "circle-user" },
  { id: "carousel", exportName: "carousel", category: "display", unified: "display-media", icon: "gallery-horizontal" },
  { id: "pagination", exportName: "pagination", category: "display", unified: "actions-navigation", icon: "chevrons-left-right" },
  { id: "steps", exportName: "steps", category: "display", unified: "actions-navigation", icon: "list-ordered" },
  { id: "tabs", exportName: "tabs", category: "display", unified: "actions-navigation", icon: "layout-list" },
  { id: "timer", exportName: "timer", category: "display", unified: "display-media", icon: "timer" },
  { id: "tour", exportName: "tour", category: "display", unified: "overlays", icon: "route" },
  { id: "dialog", exportName: "dialog", category: "overlays", unified: "overlays", icon: "app-window", platform: true },
  { id: "drawer", exportName: "drawer", category: "overlays", unified: "overlays", icon: "panel-right", platform: true },
  { id: "floating-panel", exportName: "floatingPanel", category: "overlays", unified: "overlays", icon: "panel-top" },
  { id: "hover-card", exportName: "hoverCard", category: "overlays", unified: "overlays", icon: "square-mouse-pointer", platform: true },
  { id: "popover", exportName: "popover", category: "overlays", unified: "overlays", icon: "message-circle", platform: true },
  { id: "toast", exportName: "toast", category: "overlays", unified: "overlays", icon: "bell" },
  { id: "tooltip", exportName: "tooltip", category: "overlays", unified: "overlays", icon: "message-circle-off", platform: true },
  { id: "splitter", exportName: "splitter", category: "layout", unified: "containers-layout", icon: "columns-2" },
  { id: "image-cropper", exportName: "imageCropper", category: "media", unified: "display-media", icon: "crop" },
  { id: "signature-pad", exportName: "signaturePad", category: "media", unified: "display-media", icon: "pen-line" },
];

export const COMPONENT_GROUPS: readonly ComponentCategory[] = CATEGORY_META.map((group) => ({
  id: group.id,
  label: group.label,
  members: MACHINES.filter((m) => m.category === group.id).map((m) => m.id),
}));

export const UNIFIED_COMPONENT_GROUPS: readonly ComponentCategory[] = UNIFIED_META.map((group) => ({
  id: group.id,
  label: group.label,
  members: [
    ...group.primitives,
    ...MACHINES.filter((m) => m.unified === group.id).map((m) => `component-${m.id}`),
  ],
}));

export const COMPONENT_ICONS: Readonly<Record<string, string>> = Object.fromEntries(
  MACHINES.map((m) => [m.id, m.icon]),
);

/**
 * Platform-backed glue, no machine. Everything else on the rail runs a
 * statechart and needs the runtime.
 */
export const PLATFORM_COMPONENTS: readonly string[] = MACHINES.filter((m) => m.platform === true).map(
  (m) => m.id,
);
