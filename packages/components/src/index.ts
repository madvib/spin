/**
 * The component library's root export.
 *
 * Elements register through `elements.ts` (one import defines them all).
 * Machine-defs are the per-element seam files, exported here as the catalog:
 * each def is a component's public machine contract, and it is small — a
 * bridge factory, the commands, and the event map.
 *
 * The catalog is deliberately short: a machine earns its place only when the
 * component has distinct MODES with different legal events. Widgets whose
 * entire behavior is one mode of derived values — scroll geometry, image
 * load status, a continuous slider value, a page index — are signals and
 * actions, not machines, and the preset's primitives already own the
 * form-control widgets.
 */

export { asyncList } from "./async-list/async-list.presentation.ts";
export { modePicker } from "./mode-picker/mode-picker.presentation.ts";
export { themePicker } from "./theme-picker/theme-picker.presentation.ts";
export { carousel } from "./carousel/carousel.presentation.ts";
export { cascade } from "./cascade-select/cascade.presentation.ts";
export { combobox } from "./combobox/combobox.presentation.ts";
export { listbox } from "./listbox/listbox.presentation.ts";
export { colorPicker } from "./color-picker/color-picker.presentation.ts";
export { imageCropper } from "./image-cropper/image-cropper.presentation.ts";
export { signaturePad } from "./signature-pad/signature-pad.presentation.ts";
export { ratingGroup } from "./rating-group/rating-group.presentation.ts";
export { slider } from "./slider/slider.presentation.ts";
export { splitter } from "./splitter/splitter.presentation.ts";
export { steps } from "./steps/steps.presentation.ts";
export { switchControl } from "./switch/switch.controller-def.ts";
export { switchManifest } from "./switch/switch.controller-def.ts";
export { pagination } from "./pagination/pagination.presentation.ts";
export { angleSlider } from "./angle-slider/angle-slider.presentation.ts";
export { toggleGroup } from "./toggle-group/toggle-group.presentation.ts";
export { accordion } from "./accordion/accordion.controller-def.ts";
export { accordionManifest } from "./accordion/accordion.controller-def.ts";
export { avatar } from "./avatar/avatar.presentation.ts";
export { dateInput } from "./date-input/date-input.presentation.ts";
export { datePicker } from "./date-picker/date-picker.presentation.ts";
export { dialog } from "./dialog/dialog.controller-def.ts";
export { dialogManifest } from "./dialog/dialog.controller-def.ts";
export { drawer } from "./drawer/drawer.controller-def.ts";
export { drawerManifest } from "./drawer/drawer.controller-def.ts";
export { editable } from "./editable/editable.presentation.ts";
export { tour } from "./tour/tour.presentation.ts";
export { navigationMenu } from "./navigation-menu/navigation-menu.presentation.ts";
export { fileUpload } from "./file-upload/file-upload.presentation.ts";
export { fieldGroup } from "./field-group/field-group.controller-def.ts";
export { fieldGroupManifest } from "./field-group/field-group.controller-def.ts";
export { floatingPanel } from "./floating-panel/floating-panel.presentation.ts";
export { hoverCard } from "./hover-card/hover-card.controller-def.ts";
export { hoverCardManifest } from "./hover-card/hover-card.controller-def.ts";
export { menu } from "./menu/menu.presentation.ts";
export { numberInput } from "./number-input/number-input.presentation.ts";
export { pinInput } from "./pin-input/pin-input.presentation.ts";
export { popover } from "./popover/popover.controller-def.ts";
export { popoverManifest } from "./popover/popover.controller-def.ts";
export {
  attachPopover,
  type PopoverApi,
} from "./popover/popover.controller-def.ts";
export { select } from "./select/select.presentation.ts";
export { tags } from "./tags-input/tags.presentation.ts";
export { timer } from "./timer/timer.presentation.ts";
export { tabs } from "./tabs/tabs.presentation.ts";
export { toast } from "./toast/toast.presentation.ts";
export { toc } from "./toc/toc.presentation.ts";
export { tooltip } from "./tooltip/tooltip.controller-def.ts";
export { tooltipManifest } from "./tooltip/tooltip.controller-def.ts";
export { treeView } from "./tree-view/tree-view.presentation.ts";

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
 * rail categories, unified groups, icons, and controller list below all
 * derive. Adding a machine is one row here plus its export statement.
 */
export interface MachineRegistryEntry {
  readonly id: string;
  readonly exportName: string;
  readonly category: string;
  readonly unified: string;
  readonly icon: string;
  readonly controller?: boolean;
}

export const MACHINES: readonly MachineRegistryEntry[] = [
  { id: "angle-slider", exportName: "angleSlider", category: "inputs", unified: "inputs", icon: "i-lucide-compass" },
  { id: "color-picker", exportName: "colorPicker", category: "inputs", unified: "inputs", icon: "i-lucide-palette" },
  { id: "date-input", exportName: "dateInput", category: "inputs", unified: "inputs", icon: "i-lucide-calendar-days" },
  { id: "date-picker", exportName: "datePicker", category: "inputs", unified: "inputs", icon: "i-lucide-calendar" },
  { id: "editable", exportName: "editable", category: "inputs", unified: "inputs", icon: "i-lucide-pencil" },
  { id: "file-upload", exportName: "fileUpload", category: "inputs", unified: "inputs", icon: "i-lucide-upload" },
  { id: "field-group", exportName: "fieldGroup", category: "inputs", unified: "inputs", icon: "i-lucide-text-cursor", controller: true },
  { id: "number-input", exportName: "numberInput", category: "inputs", unified: "inputs", icon: "i-lucide-hash" },
  { id: "pin-input", exportName: "pinInput", category: "inputs", unified: "inputs", icon: "i-lucide-key-round" },
  { id: "rating-group", exportName: "ratingGroup", category: "inputs", unified: "inputs", icon: "i-lucide-star" },
  { id: "slider", exportName: "slider", category: "inputs", unified: "inputs", icon: "i-lucide-sliders-horizontal" },
  { id: "tags-input", exportName: "tags", category: "inputs", unified: "inputs", icon: "i-lucide-tags" },
  { id: "toggle-group", exportName: "toggleGroup", category: "inputs", unified: "inputs", icon: "i-lucide-toggle-left" },
  { id: "cascade-select", exportName: "cascade", category: "selectors", unified: "selection", icon: "i-lucide-list-tree" },
  { id: "combobox", exportName: "combobox", category: "selectors", unified: "selection", icon: "i-lucide-chevrons-up-down" },
  { id: "listbox", exportName: "listbox", category: "selectors", unified: "selection", icon: "i-lucide-list" },
  { id: "menu", exportName: "menu", category: "selectors", unified: "actions-navigation", icon: "i-lucide-menu" },
  { id: "navigation-menu", exportName: "navigationMenu", category: "selectors", unified: "actions-navigation", icon: "i-lucide-navigation" },
  { id: "select", exportName: "select", category: "selectors", unified: "selection", icon: "i-lucide-chevron-down" },
  { id: "tree-view", exportName: "treeView", category: "selectors", unified: "selection", icon: "i-lucide-folder-tree" },
  { id: "accordion", exportName: "accordion", category: "navigation", unified: "overlays", icon: "i-lucide-chevrons-up-down", controller: true },
  { id: "mode-picker", exportName: "modePicker", category: "navigation", unified: "actions-navigation", icon: "i-lucide-sun-moon" },
  { id: "theme-picker", exportName: "themePicker", category: "navigation", unified: "actions-navigation", icon: "i-lucide-palette" },
  { id: "toc", exportName: "toc", category: "navigation", unified: "actions-navigation", icon: "i-lucide-list-tree" },
  { id: "async-list", exportName: "asyncList", category: "display", unified: "display-media", icon: "i-lucide-list-filter" },
  { id: "avatar", exportName: "avatar", category: "display", unified: "display-media", icon: "i-lucide-circle-user" },
  { id: "carousel", exportName: "carousel", category: "display", unified: "display-media", icon: "i-lucide-gallery-horizontal" },
  { id: "pagination", exportName: "pagination", category: "display", unified: "actions-navigation", icon: "i-lucide-chevrons-left-right" },
  { id: "steps", exportName: "steps", category: "display", unified: "actions-navigation", icon: "i-lucide-list-ordered" },
  { id: "tabs", exportName: "tabs", category: "display", unified: "actions-navigation", icon: "i-lucide-layout-list" },
  { id: "timer", exportName: "timer", category: "display", unified: "display-media", icon: "i-lucide-timer" },
  { id: "tour", exportName: "tour", category: "display", unified: "overlays", icon: "i-lucide-route" },
  { id: "dialog", exportName: "dialog", category: "overlays", unified: "overlays", icon: "i-lucide-app-window", controller: true },
  { id: "drawer", exportName: "drawer", category: "overlays", unified: "overlays", icon: "i-lucide-panel-right", controller: true },
  { id: "floating-panel", exportName: "floatingPanel", category: "overlays", unified: "overlays", icon: "i-lucide-panel-top" },
  { id: "hover-card", exportName: "hoverCard", category: "overlays", unified: "overlays", icon: "i-lucide-square-mouse-pointer", controller: true },
  { id: "popover", exportName: "popover", category: "overlays", unified: "overlays", icon: "i-lucide-message-circle", controller: true },
  { id: "toast", exportName: "toast", category: "overlays", unified: "overlays", icon: "i-lucide-bell" },
  { id: "tooltip", exportName: "tooltip", category: "overlays", unified: "overlays", icon: "i-lucide-message-circle-off", controller: true },
  { id: "splitter", exportName: "splitter", category: "layout", unified: "containers-layout", icon: "i-lucide-columns-2" },
  { id: "image-cropper", exportName: "imageCropper", category: "media", unified: "display-media", icon: "i-lucide-crop" },
  { id: "signature-pad", exportName: "signaturePad", category: "media", unified: "display-media", icon: "i-lucide-pen-line" },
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
 * Controllers: platform-backed glue, no machine. Everything else on the
 * rail runs a statechart and needs the runtime.
 */
export const CONTROLLERS: readonly string[] = MACHINES.filter((m) => m.controller === true).map(
  (m) => m.id,
);
