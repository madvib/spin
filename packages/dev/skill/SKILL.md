---
name: spin
description: |
  Build and check UI in a Spin project. Use the project's theme, style
  functions, components and production build.
---

# Spin UI authoring

Start with what the user is trying to do. Use the same controls, spacing,
and interactions as nearby screens. Keep application logic in the app.

## Start with the project

- Read `spin.ts` for the selected brand, component directories, and files to check.
- Import `"<brand>-ui/styles.css"` once in the app entry. Use
  `<brand>-ui/primitives` for controls, `<brand>-ui/tokens` for theme values,
  `<brand>-ui/icons` for icons and `<brand>-ui/components` to register components.
  These imports come from Spin, not additional npm packages. A project with a
  `specifierPrefix` uses that prefix instead of the brand name plus `-ui`.
- Read `<brand>-brand/SKILL.md` for colors, fonts, spacing and breakpoints.
  Refresh a missing or stale copy with `npx spin skill install --brand-skill`.
  Use the token names in code, not their current values.
- Use Studio to preview changes to the whole theme. Changing a shared color
  to fix one screen changes every other place that uses it too.

While Spin coexists with another UI system, `include` in `spin.ts` can scope
checks to the files that use Spin. Without `include`, Spin checks the whole
app. Keep the existing brand when adding a migration scope, for example:

```ts
import designSystem from "./spin/index.ts";

export default designSystem({
  brand: "your-brand",
  include: ["**/*", "!src/legacy/**"],
});
```

## Primitives first

A primitive is a function that styles an HTML element. Apply its result to
`className` (React or DOM) or `class`. A bare button does not get the button
styles. Use literal options so Spin can generate the CSS at build time.

```ts
import { button, card } from "<brand>-ui/primitives";
import { tokens } from "<brand>-ui/tokens";
import { ui } from "@spinjs/spin";

const panel = document.createElement("article");
panel.className = card().root;
const row = document.createElement("div");
row.className = ui({ display: "flex", gap: tokens.spacing[2] });
const save = document.createElement("button");
save.type = "submit";
save.className = button({ tone: "primary" });
save.textContent = "Save changes";
row.append(save);
panel.append(row);
```

In `.spin` markup, use the same calls inside `class={}`. Prefer native
behavior when it meets the need. For example, disclosures with a shared
`name` allow just one panel to stay open:

```html
<details name="faq">
  <summary>When does the release ship?</summary>
  <p>After the checks pass.</p>
</details>
```

Use `field()` on native inputs, selects and textareas. Use `button()` for
actions. For a control with several parts, keep the result of one call, such
as `const notice = alert({ tone: "warning" })`, and apply `notice.root`,
`notice.title` and `notice.description` to the corresponding elements.
Find the available options in [references/primitives.md](references/primitives.md).

## Utilities compose the layout

Use `ui({...})` for individual styles, `Row`/`Stack`/`Box`/`Grid` for
layouts and `cx(...)` to combine results. Import these from `@spinjs/spin`.
They return class names, not JSX components.

```ts
const bar = ui({
  display: "flex",
  alignItems: "center",
  justifyContent: "between",
  gap: tokens.spacing[4],
  padding: tokens.spacing[4],
  backgroundColor: tokens.color.surface,
  borderRadius: tokens.radius.lg,
  states: { hover: { backgroundColor: tokens.color.surface_raised } },
});
```

Every value must resolve through the theme: a token ref, a closed-set
keyword, or a number. Raw CSS strings, hex, and `var(--…)` literals do not
resolve. Put design values in the theme and refer to them by name.
Responsive values are `{ base, sm, md, lg, xl }` objects (mobile first);
state variants are `states: { hover, focusVisible, groupHover, … }`. There
is no `dark:` variant: dark mode is a theme mode selected with
`[data-mode]`, never a variant prefix.

Responsive keys come in two kinds. A plain breakpoint key (`md`) answers
the window width. A container key answers the width of a container
element: mark an ancestor with `containerType: "inline-size"` (plus
`containerName: "sidebar"` to name it), then write `"@md"` for the
nearest container or `"@sidebar.md"` for that container in the same
per-prop objects — in `ui()` and in patterns alike. Use containers when
the same component must adapt to where it sits (a card in a rail versus
in the main column): window breakpoints cannot express that, and a
ResizeObserver or a hand-written `.css` file is the workaround — reach
for neither. Generated content lives in pseudo-element states:
`states: { before: { content: text("✓ ") } }` (also `after`, `marker`,
`selection`).

Compose branches from whole typed calls: `cx(cond && ui({ display: "none" }))`
or one literal primitive call per variant — the compiler expands static
ternaries/logicals and rejects dynamic selections. Hang runtime state on
`data-*` attributes where a selector needs it; toggle visibility with a
class returned by `ui()`. For measured geometry, see Runtime values.

For wide tables, use `scrollArea({ axis: "horizontal" })`. A scrolling
child in flex or grid may need `minWidth: 0` or `minHeight: 0` to shrink.
Check narrow screens with real text and data.

Use `textStyle` for typography (`"body"`, `"label"`, `"title"`).
For alignment use `justifyContent: "between"`, not `"space-between"`.
Use motion tokens (`tokens.motion.duration.fast`,
`tokens.motion.easing.standard`) for transition timing.

## Runtime values

Spin generates CSS before the page runs. For a finite set of choices,
branch between complete calls rather than passing a variable as an option.

When a value genuinely moves at runtime — measured geometry, drag
position, pan/zoom, a machine's live number — read it through a custom
property with `v()`. The fallback is the static default: what SSR paints
and what holds until the first write. A fallback is a token, a number,
`pct()`, or `"transparent"`. `v()` composes in `translate()` /
`translateX()` / `translateY()` / `scale()` axes, `calc` args
(`add`/`sub`/`mul`/`div`/`min`/`max`), gradient stops, and direct
properties:

```ts
import { tokens } from "<brand>-ui/tokens";
import {
  definePrimitive,
  pct,
  radialGradient,
  scale,
  translate,
  ui,
  v,
} from "@spinjs/spin";

const stage = ui({
  transform: [translate(v("--pan-x", 0), v("--pan-y", 0)), scale(v("--zoom", 1))],
});
```

Direct properties take it too — measured box geometry (a splitter pane
width, a drag ghost size) reads `width: v("--sidebar-w", tokens.spacing[64])`
while pointer state writes the custom property; the compiled rule carries
the static fallback until the first write.

On a primitive rule, declare the defaults in `vars` and reference them
without a fallback. A `v()` with no fallback and no `vars` assignment on
the same rule is a compile error:

```ts
const ghost = definePrimitive("drag-ghost", {
  base: {
    vars: { "--x": 0, "--y": 0 },
    transform: [translate(v("--x"), v("--y"))],
  },
});
```

Runtime writes custom properties only — never theme properties:

```ts
stageEl.style.setProperty("--pan-x", `${pan.x}px`);
stageEl.style.setProperty("--zoom", String(zoom));
ghostEl.style.setProperty("--x", `${x}px`);
ghostEl.style.setProperty("--y", `${y}px`);
```

Do not overwrite theme variables or write visual properties directly.
For example, keep even a dot grid tied to the theme:

```ts
const canvas = ui({
  backgroundImage: radialGradient([tokens.color.border, pct(12)], ["transparent", pct(13)]),
  backgroundSize: tokens.spacing[4],
});
```

### Anti-patterns: runtime escapes

- **Injected `<style>` / CSS strings behind `data-*` hooks.** Generating
  stylesheet text at runtime bypasses compile and lint. Replacement: a
  compiled `ui()` / primitive rule reading `v()`; hang state on `data-*`
  only where a compiled rule already reads it.
- **`el.style.<themeProp>` writes.** Replacement: `el.style.setProperty("--*", …)`
  against a `v()` (with fallback or `vars`) in the compiled rule.
- **Hand-rolled DOM/CSS bypassing recipes.** Manual class strings,
  interpolated fragments, inline `style=` with raw values, or a bespoke
  stylesheet for one screen. Replacement: `ui()`, a pattern, or a
  primitive call. Define a custom primitive for a repeated style.

## Components carry interaction

Do not hand-roll select, combobox, menu, dialog, tabs, popover, or date-picker
state and ARIA.

For `.spin` syntax, framework bindings, and actions, read
[references/components.md](references/components.md).

The host framework supplies layout, application data, and orchestration; the
native element or Spin component owns widget state, focus, keyboard behavior,
and ARIA. Render compiled elements directly and listen for their events.

### Where behavior belongs

Your app owns data, navigation and network requests. Put reusable interaction
logic in a machine and its `.spin` template. For example, a picker controls
its highlight and keyboard navigation; the app decides which items to load
and what happens after a selection.

Copy an example:

```bash
npx spin component list
npx spin component contract select
npx spin component copy select basic
```

With the default component directory, the file lands at
`spin/components/select/basic.spin`. A project can choose another directory or
prefix: use the file and tag returned by the copy command. Copy refuses to
replace an existing component; review and edit that file instead. Register
before framework render or hydration:

```ts
import "<brand>-ui/components";
```

Props and `CustomEvent`s live on the element. A part call such as `s.Trigger()`
returns attributes and event handlers. Keep the spread when changing the
styles passed to it.

Commands are methods on the element itself. Hold the element by ref and call
the command by name; read state back from the events it reports:

```tsx
let el: HTMLElementTagNameMap["your-prefix-select-basic"] | undefined;
<your-prefix-select-basic ref={(node) => { el = node; }} prop:items={items} />;
el?.setOpen(true);
```

There is no controller layer and no subscription to spin-owned signals: the
last event detail you recorded is the current value. Keep the reference only
while the element is mounted — the component owns its machine and disposes it
with itself.

Actions provide element-scoped DOM behavior with `update` and `destroy`
lifecycles. They may mutate the node and write measured runtime geometry, but not
visual styles. Release every listener, timer, and observer.

## Custom primitives

Copy a shipped primitive with `spin primitive copy`, or define your own with
`definePrimitive` in `spin/primitives/<name>.primitive.ts` and import it from
your brand's namespace (`<brand>-ui/primitives`):

```ts
import { definePrimitive } from "@spinjs/spin";
import { tokens } from "<brand>-ui/tokens";

export const callout = definePrimitive("callout", {
  base: { padding: tokens.spacing[4] },
});
```

A custom primitive is a reusable design-system element, not a one-off style
for a single screen. First use a shipped primitive and theme-backed layout
utilities; define a primitive only when the design system needs a reusable
visual baseline. Author it with typed style calls — no raw CSS, no `<style>`
blocks, no `style=` attributes, no CSS custom-property lookups by hand.

## Agent tools

Connect `spin mcp` through an MCP client when available. It runs as a
long-lived stdio server, not as a one-shot shell check:

`spin init` creates `.mcp.json` when it is absent. If the file already exists,
or your client uses a different configuration, add the Spin server to that
client's configuration.

- `component` — list and inspect controls, see examples, and copy them.
- `utility` — look up style properties and theme values by mode. Find names from
  `spin://project` or the `spin://themes/{name}` resource list, then pass the
  required `theme` argument, for example `{ "theme": "your-brand" }`.
- `icon` — search collections and fetch SVG bodies.
- `findings` — list lint issues or apply a supported fix.
- `issues` — work through annotated UI issues.
- `brand_draft` — stage changes in Studio for human review; available only while
  Studio is active.

Never invent tool names. Read `spin://project`, `spin://themes/{name}`,
`spin://findings`, or `spin://issues` when the client needs project facts.

## Verification

Run the project's production build and its check command before finishing. The
build gate rejects classes the theme cannot produce.

Run the configured linter for earlier feedback, or use MCP findings or an
attached language-server client. `spin lsp` is a long-lived stdio server, not
a one-shot shell check:

- `spin/closed-vocabulary` reports vocabulary problems earlier and checks
  declared icon collections. The build checks whether glyphs generate CSS.
- Other rules check redundant classes, theme overrides, semantic elements,
  paired inks, and handwritten theme values. They are outside the build gate,
  but generated oxlint and recommended ESLint settings enable most as errors.
  Respect the project's configured severities.
- `spin/max-file-lines` warns past 300 lines. Consider separating the
  component's behavior from the screen that uses it.

Then look at the screen. Screenshot it at a desktop width and at 390px and
inspect both: fix truncated or overflowing text, cramped or overlapping
controls, and any horizontal scroll. Resize through an intermediate width to
confirm the layout holds, exercise the interactions (open the menu, submit
the form, toggle the switch), and rebuild. A passing build with a clipped
layout is not done.

A screen is complete when it uses the design system, compiles cleanly, and keeps
behavior in primitives or components rather than ad-hoc application code.
