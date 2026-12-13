/**
 * Curated catalog metadata by primitive name: tags, taxonomy, icons
 * (semantic names — rails call icon()), notes, and scaffold scripts.
 * Names and order derive from PRIMITIVE_REGISTRY; variants, slots, and
 * reads derive live from the definitions beside this file.
 */
import { PRIMITIVE_REGISTRY } from "./primitives/registry.gen.ts";
import type { PrimitiveCategory } from "./taxonomy.ts";

type CatalogSeed = Omit<CatalogEntry, "name" | "component">;

const MIXED_ONLOAD =
  "document.querySelectorAll('[data-mixed]').forEach((el) => { el.indeterminate = true; });";

export interface CatalogEntry {
  readonly name: string;
  readonly tags: readonly string[];
  readonly category?: PrimitiveCategory;
  readonly icon?: string;
  readonly component: readonly { path: string; type: string; value: string }[];
  readonly note?: string;
  readonly onLoad?: string;
}

const CURATED: Readonly<Record<string, CatalogSeed>> = {
  "a11y": {
    "tags": []
  },
  "alert": {
    "tags": [
      "alert"
    ],
    "category": "feedback",
    "icon": "triangle-alert",
    "note": "A surface with a strong edge in its tone — the tone marks the alert, the surface stays the surface. `role=alert` takes a heavier edge than `role=status`."
  },
  "badge": {
    "tags": [
      "badge"
    ],
    "category": "feedback",
    "icon": "badge-check",
    "note": "The smallest component: a tag that carries the base and spends a tone. Tones are variants or classes, `-muted` suffixes are quieter, sm and lg change the size."
  },
  "breadcrumbs": {
    "tags": [
      "a",
      "li"
    ],
    "category": "actions",
    "icon": "chevron-right",
    "note": "A trail of links; the last step is `aria-current`, not a link. The separator is content, not a component."
  },
  "button": {
    "tags": [
      "button",
      "span"
    ],
    "category": "actions",
    "icon": "mouse-pointer-click",
    "note": "Buttons allow the user to take actions or make choices. The <button> tag carries the base style with no class required.",
    "onLoad": "document.querySelectorAll('[data-toggle-group]').forEach((group) => group.addEventListener('click', (e) => { const btn = e.target.closest('button'); if (!btn) return; group.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === btn))); }));"
  },
  "card": {
    "tags": [
      "card",
      "card-action",
      "card-content",
      "card-description",
      "card-figure",
      "card-footer",
      "card-header",
      "card-title"
    ],
    "category": "containers",
    "icon": "square",
    "note": "A surface with eight parts, each its own tag. Sizes are classes on the tag; `card-ghost` drops the chrome."
  },
  "checkbox": {
    "tags": [
      "input"
    ],
    "category": "inputs",
    "icon": "square-check",
    "note": "A working checkbox with no class: the input carries the base and draws its own tick. `checked` and `disabled` are attributes; indeterminate is `data-mixed`.",
    "onLoad": MIXED_ONLOAD,
  },
  "details": {
    "tags": [
      "details",
      "summary"
    ],
    "category": "containers",
    "icon": "list",
    "note": "A working disclosure with no class: the tag carries the base and open is the state. A stack of details with a shared name is an exclusive accordion; the platform closes the others."
  },
  "dialog": {
    "tags": [
      "dialog",
      "footer",
      "h1",
      "h2",
      "h3",
      "header"
    ],
    "category": "containers",
    "icon": "message-square",
    "note": "A native modal: focus trapping, Escape and inertness are the platform's. Ours is a card that looks like every other card.",
    "onLoad": "document.querySelectorAll('[data-open]').forEach((el) => el.addEventListener('click', () => document.querySelector('#' + el.dataset.open)?.showModal()));"
  },
  "field": {
    "tags": [
      "input",
      "select",
      "textarea"
    ],
    "category": "inputs",
    "icon": "form",
    "note": "A text field works with no class: the tag carries the box and states are attributes. `aria-invalid` carries validity — unjudged, passed, failed."
  },
  "field-group": {
    "tags": [
      "field-group",
      "form",
      "input"
    ],
    "category": "inputs",
    "icon": "text-cursor",
    "note": "The composite around a field control: label, adorned control, helper or error text. The control slot is the positioning context for adornments."
  },
  "fieldset": {
    "tags": [
      "fieldset",
      "legend"
    ],
    "category": "containers",
    "icon": "boxes",
    "note": "A fieldset groups related fields and disables them at once; the legend reads as the group's name."
  },
  "hr": {
    "tags": [
      "hr"
    ],
    "category": "containers",
    "icon": "minus",
    "note": "A bare `<hr>` drawn from the theme's border token — thicken the borders and the divider thickens with them. `divider-vertical` turns the rule on its side; `divider-dashed` breaks it."
  },
  "hide": {
    "tags": [
      "hide"
    ],
    "category": "typography",
    "icon": "eye-off",
    "note": "Visually hidden until focused: the skip-link pattern, and screen-reader-only notes that sighted users never see."
  },
  "icon": {
    "tags": [],
    "category": "typography",
    "icon": "image",
    "note": "Glyph sizes from the theme's icon ladder. The step is set against the root, so it is a jump you can see rather than two pixels of prose."
  },
  "join": {
    "tags": [],
    "category": "actions",
    "icon": "rows-3",
    "note": "A join merges adjacent controls into one object: shared edges square off, the seam collapses to one border. Geometry only — each child keeps its own paint."
  },
  "kbd": {
    "tags": [
      "kbd"
    ],
    "category": "actions",
    "icon": "keyboard",
    "note": "A keycap for keyboard input — what to press, not what the computer printed. Combinations are keycaps joined by `+`."
  },
  "label": {
    "tags": [
      "label"
    ],
    "category": "inputs",
    "icon": "tag",
    "note": "A working label with no class: the caption above the control it names."
  },
  "loader": {
    "tags": [
      "loader",
      "spinner",
      "loading"
    ],
    "category": "feedback",
    "icon": "loader-circle",
    "note": "A spinning ring for work with no measurable end. Pair it with text for screen readers; the ring itself is decorative."
  },
  "meter": {
    "tags": [
      "meter"
    ],
    "category": "inputs",
    "icon": "gauge",
    "note": "A gauge over a known range: the platform classifies the value against `low`, `high` and `optimum`; the fills are the theme's semantic colors."
  },
  "panel": {
    "tags": [
      "hr"
    ],
    "category": "containers",
    "icon": "panel-top",
    "note": "The surface every dropdown, menu, and popover shares: one rounded bordered raised panel, one spaced option column — not six hand-rolled copies."
  },
  "progress": {
    "tags": [
      "progress"
    ],
    "category": "feedback",
    "icon": "loader",
    "note": "A native bar with a real value and a real indeterminate state. An indeterminate bar sweeps, because a static empty bar reads as a failure to load."
  },
  "prose": {
    "tags": [
      "a",
      "abbr",
      "b",
      "blockquote",
      "body",
      "canvas",
      "code",
      "dd",
      "del",
      "dl",
      "dt",
      "embed",
      "figcaption",
      "figure",
      "footer",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "iframe",
      "img",
      "ins",
      "li",
      "mark",
      "object",
      "ol",
      "p",
      "pre",
      "prose",
      "samp",
      "small",
      "strong",
      "sub",
      "sup",
      "svg",
      "ul",
      "video"
    ],
    "category": "typography",
    "icon": "whole-word",
    "note": "The document column: a `<prose>` states nothing about type — it adds the furniture of a long-form read: the quotation's inset, the media's box, the code block's chrome, the marks."
  },
  "radio": {
    "tags": [
      "input"
    ],
    "category": "inputs",
    "icon": "circle-dot",
    "note": "A working radio with no class: the input carries the base. A group is labelled inputs sharing a name."
  },
  "range": {
    "tags": [
      "input"
    ],
    "category": "inputs",
    "icon": "sliders-horizontal",
    "note": "A continuous or stepped slider on native `<input type=\"range\">`. Sets `--range-progress` to paint the filled track segment.",
    "onLoad": "document.querySelectorAll('input[type=\"range\"][data-range-live]').forEach((el) => { const sync = () => { const min = Number(el.min || 0); const max = Number(el.max || 100); const val = Number(el.value || 0); const pct = max > min ? ((val - min) / (max - min)) * 100 : 0; el.style.setProperty('--range-progress', pct + '%'); }; sync(); el.addEventListener('input', sync); });"
  },
  "skeleton": {
    "tags": [],
    "category": "feedback",
    "icon": "square-dashed",
    "note": "A placeholder block that pulses — no JavaScript. `skeleton-text` takes a line's height, `skeleton-circle` is face-sized."
  },
  "scroll-area": {
    "tags": [
      "scroll-area",
      "scroll",
      "overflow"
    ],
    "category": "containers",
    "icon": "scroll",
    "note": "A scroll container with a thin token-sized bar. Size and borders are the consumer's via ui()."
  },
  "stat": {
    "tags": [],
    "category": "display",
    "icon": "sigma",
    "note": "A labelled number: title, value and description as part classes on a `stat` container. A row of them is a `stat-row`, and a row wraps."
  },
  "swatch": {
    "tags": [
      "swatch"
    ],
    "category": "display",
    "icon": "palette",
    "note": "A bordered dot painted from --swatch; size via s-sm/s-md/s-lg."
  },
  "switch": {
    "tags": [
      "input"
    ],
    "category": "inputs",
    "icon": "toggle-right",
    "note": "A checkbox wearing `role=\"switch\"`: same input, same states, a track instead of a box. The label says what the switch turns on.",
    "onLoad": MIXED_ONLOAD,
  },
  "table": {
    "tags": [
      "caption",
      "table",
      "td",
      "th"
    ],
    "category": "display",
    "icon": "table-2",
    "note": "A document, not a spreadsheet: figures align on the digit, cells are separated by a rule. `striped` stripes rows, `wrap` wraps prose cells."
  },
};

function catalogEntry(name: string): CatalogEntry {
  return { name, ...CURATED[name]!, component: [] };
}

// `a11y` and `icon` are docs-only pseudo-entries with no primitive
// definition; every other entry's name and position is the registry's.
const ordered = PRIMITIVE_REGISTRY.map((row) => catalogEntry(row.name));
ordered.splice(ordered.findIndex((entry) => entry.name === "hide") + 1, 0, catalogEntry("icon"));

export const CATALOG_ENTRIES: readonly CatalogEntry[] = [catalogEntry("a11y"), ...ordered];
