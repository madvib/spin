/**
 * Primitive catalog metadata, curated at the preset's deletion.
 *
 * TOMBSTONE DATA — edit by hand when primitives change. Tags, taxonomy,
 * icons (as semantic names — rails call icon()), scaffold tokens, and
 * fixture notes: the descriptive half of the catalog. Variants, slots,
 * and reads derive live from the definitions beside this file.
 */
import type { PrimitiveCategory } from "./taxonomy.ts";

export interface CatalogEntry {
  readonly name: string;
  readonly tags: readonly string[];
  readonly category?: PrimitiveCategory;
  readonly icon?: string;
  readonly component: readonly { path: string; type: string; value: string }[];
  readonly note?: string;
  readonly onLoad?: string;
}

export const CATALOG_ENTRIES: readonly CatalogEntry[] = [
  {
    "name": "a11y",
    "tags": [],
    "component": []
  },
  {
    "name": "alert",
    "tags": [
      "alert"
    ],
    "category": "feedback",
    "icon": "triangle-alert",
    "component": [
      {
        "path": "alert.padding",
        "type": "dimension",
        "value": "0.5rem"
      },
      {
        "path": "alert.padding-inline",
        "type": "dimension",
        "value": "1rem"
      }
    ],
    "note": "A surface with a strong edge in its tone — the tone marks the alert, the surface stays the surface. `role=alert` takes a heavier edge than `role=status`."
  },
  {
    "name": "badge",
    "tags": [
      "badge"
    ],
    "category": "feedback",
    "icon": "badge-check",
    "component": [
      {
        "path": "badge.edge",
        "type": "dimension",
        "value": "{border.width}"
      }
    ],
    "note": "The smallest component: a tag that carries the base and spends a tone. Tones are variants or classes, `-muted` suffixes are quieter, sm and lg change the size."
  },
  {
    "name": "breadcrumbs",
    "tags": [
      "a",
      "li"
    ],
    "category": "actions",
    "icon": "chevron-right",
    "component": [],
    "note": "A trail of links; the last step is `aria-current`, not a link. The separator is content, not a component."
  },
  {
    "name": "button",
    "tags": [
      "button",
      "span"
    ],
    "category": "actions",
    "icon": "mouse-pointer-click",
    "component": [],
    "note": "Buttons allow the user to take actions or make choices. The <button> tag carries the base style with no class required.",
    "onLoad": "document.querySelectorAll('[data-toggle-group]').forEach((group) => group.addEventListener('click', (e) => { const btn = e.target.closest('button'); if (!btn) return; group.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === btn))); }));"
  },
  {
    "name": "card",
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
    "component": [
      {
        "path": "card.padding",
        "type": "dimension",
        "value": "1rem"
      },
      {
        "path": "card.width",
        "type": "dimension",
        "value": "32rem"
      },
      {
        "path": "card.width-narrow",
        "type": "dimension",
        "value": "24rem"
      },
      {
        "path": "card.width-wide",
        "type": "dimension",
        "value": "48rem"
      }
    ],
    "note": "A surface with eight parts, each its own tag. Sizes are classes on the tag; `card-ghost` drops the chrome."
  },
  {
    "name": "checkbox",
    "tags": [
      "input"
    ],
    "category": "inputs",
    "icon": "square-check",
    "component": [
      {
        "path": "checkbox.depth",
        "type": "number",
        "value": "1"
      }
    ],
    "note": "A working checkbox with no class: the input carries the base and draws its own tick. `checked` and `disabled` are attributes; indeterminate is `data-mixed`.",
    "onLoad": "document.querySelectorAll('[data-mixed]').forEach((el) => { el.indeterminate = true; });"
  },
  {
    "name": "details",
    "tags": [
      "details",
      "summary"
    ],
    "category": "containers",
    "icon": "list",
    "component": [],
    "note": "A working disclosure with no class: the tag carries the base and open is the state. A stack of details with a shared name is an exclusive accordion; the platform closes the others."
  },
  {
    "name": "dialog",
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
    "component": [],
    "note": "A native modal: focus trapping, Escape and inertness are the platform's. Ours is a card that looks like every other card.",
    "onLoad": "document.querySelectorAll('[data-open]').forEach((el) => el.addEventListener('click', () => document.querySelector('#' + el.dataset.open)?.showModal()));"
  },
  {
    "name": "field",
    "tags": [
      "input",
      "select",
      "textarea"
    ],
    "category": "inputs",
    "icon": "form",
    "component": [],
    "note": "A text field works with no class: the tag carries the box and states are attributes. `aria-invalid` carries validity — unjudged, passed, failed."
  },
  {
    "name": "fieldset",
    "tags": [
      "fieldset",
      "legend"
    ],
    "category": "containers",
    "icon": "boxes",
    "component": [],
    "note": "A fieldset groups related fields and disables them at once; the legend reads as the group's name."
  },
  {
    "name": "hr",
    "tags": [
      "hr"
    ],
    "category": "containers",
    "icon": "minus",
    "component": [],
    "note": "A bare `<hr>` drawn from the theme's border token — thicken the borders and the divider thickens with them. `divider-vertical` turns the rule on its side; `divider-dashed` breaks it."
  },
  {
    "name": "icon",
    "tags": [],
    "category": "typography",
    "icon": "image",
    "component": [
      {
        "path": "icon.sm",
        "type": "dimension",
        "value": "0.875em"
      },
      {
        "path": "icon.md",
        "type": "dimension",
        "value": "1em"
      },
      {
        "path": "icon.lg",
        "type": "dimension",
        "value": "1.25em"
      }
    ],
    "note": "Glyph sizes from the theme's icon ladder. The step is set against the root, so it is a jump you can see rather than two pixels of prose."
  },
  {
    "name": "join",
    "tags": [],
    "category": "actions",
    "icon": "rows-3",
    "component": [],
    "note": "A join merges adjacent controls into one object: shared edges square off, the seam collapses to one border. Geometry only — each child keeps its own paint."
  },
  {
    "name": "kbd",
    "tags": [
      "kbd"
    ],
    "category": "actions",
    "icon": "keyboard",
    "component": [],
    "note": "A keycap for keyboard input — what to press, not what the computer printed. Combinations are keycaps joined by `+`."
  },
  {
    "name": "label",
    "tags": [
      "label"
    ],
    "category": "inputs",
    "icon": "tag",
    "component": [],
    "note": "A working label with no class: the caption above the control it names."
  },
  {
    "name": "meter",
    "tags": [
      "meter"
    ],
    "category": "inputs",
    "icon": "gauge",
    "component": [],
    "note": "A gauge over a known range: the platform classifies the value against `low`, `high` and `optimum`; the fills are the theme's semantic colors."
  },
  {
    "name": "panel",
    "tags": [
      "hr"
    ],
    "category": "containers",
    "icon": "panel-top",
    "component": [],
    "note": "The surface every dropdown, menu, and popover shares: one rounded bordered raised panel, one spaced option column — not six hand-rolled copies."
  },
  {
    "name": "progress",
    "tags": [
      "progress"
    ],
    "category": "feedback",
    "icon": "loader",
    "component": [],
    "note": "A native bar with a real value and a real indeterminate state. An indeterminate bar sweeps, because a static empty bar reads as a failure to load."
  },
  {
    "name": "prose",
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
    "component": [],
    "note": "The document column: a `<prose>` states nothing about type — it adds the furniture of a long-form read: the quotation's inset, the media's box, the code block's chrome, the marks."
  },
  {
    "name": "radio",
    "tags": [
      "input"
    ],
    "category": "inputs",
    "icon": "circle-dot",
    "component": [],
    "note": "A working radio with no class: the input carries the base. A group is labelled inputs sharing a name."
  },
  {
    "name": "range",
    "tags": [
      "input"
    ],
    "category": "inputs",
    "icon": "sliders-horizontal",
    "component": [],
    "note": "A continuous or stepped slider on native `<input type=\"range\">`. Sets `--range-progress` to paint the filled track segment.",
    "onLoad": "document.querySelectorAll('input[type=\"range\"][data-range-live]').forEach((el) => { const sync = () => { const min = Number(el.min || 0); const max = Number(el.max || 100); const val = Number(el.value || 0); const pct = max > min ? ((val - min) / (max - min)) * 100 : 0; el.style.setProperty('--range-progress', pct + '%'); }; sync(); el.addEventListener('input', sync); });"
  },
  {
    "name": "skeleton",
    "tags": [],
    "category": "feedback",
    "icon": "square-dashed",
    "component": [],
    "note": "A placeholder block that pulses — no JavaScript. `skeleton-text` takes a line's height, `skeleton-circle` is face-sized."
  },
  {
    "name": "stat",
    "tags": [],
    "category": "display",
    "icon": "sigma",
    "component": [],
    "note": "A labelled number: title, value and description as part classes on a `stat` container. A row of them is a `stat-row`, and a row wraps."
  },
  {
    "name": "swatch",
    "tags": [
      "swatch"
    ],
    "category": "display",
    "icon": "palette",
    "component": [],
    "note": "A bordered dot painted from --swatch; size via s-sm/s-md/s-lg."
  },
  {
    "name": "switch",
    "tags": [
      "input"
    ],
    "category": "inputs",
    "icon": "toggle-right",
    "component": [
      {
        "path": "switch.depth",
        "type": "number",
        "value": "1"
      }
    ],
    "note": "A checkbox wearing `role=\"switch\"`: same input, same states, a track instead of a box. The label says what the switch turns on.",
    "onLoad": "document.querySelectorAll('[data-mixed]').forEach((el) => { el.indeterminate = true; });"
  },
  {
    "name": "table",
    "tags": [
      "caption",
      "table",
      "td",
      "th"
    ],
    "category": "display",
    "icon": "table-2",
    "component": [
      {
        "path": "table.rule",
        "type": "color",
        "value": "#e5e5e5"
      },
      {
        "path": "table.zebra",
        "type": "color",
        "value": "#f0f0f0"
      }
    ],
    "note": "A document, not a spreadsheet: figures align on the digit, cells are separated by a rule. `striped` stripes rows, `wrap` wraps prose cells."
  },
  {
    "name": "tooltip",
    "tags": [
      "tooltip"
    ],
    "category": "feedback",
    "icon": "message-circle",
    "component": [],
    "note": "A hover chip for one-line notes — hidden until its anchor is hovered or focused, never body copy."
  }
];
