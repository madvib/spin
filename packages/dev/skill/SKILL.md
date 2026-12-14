---
name: spin
description: |
  Build and verify UI in a Spin project from its design system: semantic
  primitives, atomic utilities, portable components, Studio, MCP, and the
  production build gate.
---

# Spin UI authoring

Spin starts with a design system. Tokens define the visual contract; utilities,
primitives, and components spend it. Markup never repaints the design system.

## Start with the project

- Read the root `spin.ts` integration. It selects the design system, brand,
  utilities, component directories, and governance scope.
- Use Studio for visual authoring and review. It is the intended human surface;
  do not begin by inventing DTCG JSON.
- Use `@spinjs/dev/design-system` for the built-in system or
  `createDesignSystem(manifest)` for a custom package.
- Your brand's stylesheet entry (`<brand>-ui/styles.css`) is the import manifest.
  It selects reset, theme, primitives, utilities, and local primitive sheets;
  authored rules belong in `spin/primitives/*.css`. The generated design-system
  modules live under each brand's namespace — `<brand>-ui/tokens`,
  `<brand>-ui/primitives`, `<brand>-ui/icons`, `<brand>-ui/components` — so
  with brand `acme` they read `acme-ui/tokens` and friends.
- Read `<brand>-brand/SKILL.md` for this project's resolved values — colors,
  fonts, spacing, breakpoints — under `## Spent Values`. If it is missing or
  stale, refresh it with `spin skill install --brand-skill`. Never read
  values out of built `dist/` output: the skill carries them.

While Spin coexists with another UI system, `include` in `spin.ts` can scope
governance to Spin-owned files. An excluded file is not verified by Spin.
When migration is complete, remove exclusions for the migrated code. Omitted
`include` governs every app file; design-system files are always governed.

For example, keep the project's existing `brand` and add the scope to its
`spin.ts` integration:

```ts
import designSystem from "./spin/index.ts";

export default designSystem({
  brand: "acme",
  include: ["**/*", "!src/legacy/**"],
});
```

## Primitives first

Primitives are typed calls, not tags or class strings. Import them from your
brand's namespace (`<brand>-ui/primitives`), tokens from `<brand>-ui/tokens`,
and recipes helpers from `@spinjs/runtime`. Selections are literal — the
compiler proves every variant it emits; a dynamic selection is a build error.

```ts
import { button, card } from "<brand>-ui/primitives";
import { tokens } from "<brand>-ui/tokens";
import { cx, ui } from "@spinjs/runtime";

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  n.className = cls;
  if (text) n.textContent = text;
  return n;
};

const save = el("button", button({ tone: "primary", size: "md" }), "Save change");
const panel = el("article", card().root);
panel.append(el("h3", card().title, "Release"));
```

In `.spin` markup the same calls ride `class={}` expressions. For an
exclusive accordion, let the browser own disclosure state:

```html
<details name="faq">
  <summary>When does the release ship?</summary>
  <p>After the checks pass.</p>
</details>
```

A primitive owns its visual baseline. Use its declared variants and size steps;
do not repaint its skin or typography with utilities. Change the theme token when
the decision should apply everywhere.

Reach for a primitive by what it is for; selections carry the skin:

- Actions: `button` (tones `primary`/`secondary`/`outline`/`ghost`/`danger`/…,
  sizes `xs`/`sm`/`md`/`lg`/`icon`), `kbd`, `join`, `breadcrumbs`
- Inputs: `input`, `select`, `label`, `checkbox`, `radio`, `switchInput`,
  `range`, `meter`, `fieldset` (a textarea is `field()` on a native
  `<textarea>`)
- Containers: `card` (slot primitive: root/header/title/description/action/
  content/footer/figure), `details`/`summary`, `dialog` (slot primitive),
  `fieldset`, `panel`, `hr`
- Display: `table`, `stat`, `swatch`
- Feedback: `alert` (slot primitive: root/icon/body/title/description/action), `badge`, `progress`, `skeleton`
- Typography: `prose` for long-form, `hide` for visually-hidden text

For each primitive's slots, variants, and tokens, read
[references/primitives.md](references/primitives.md).

Slot calls are independent: variants selected on the root call do not
carry into separate slot calls — select per call what that slot declares.

## Utilities compose the layout

Layout is typed calls, not class strings: `ui({...})` for one-off surfaces,
`Row`/`Stack`/`Box`/`Grid` patterns for arrangement (containment defaults
included), `cx(...)` to compose. Values are token refs, keywords from the
closed sets, numbers for geometry, or `pct()`/`rem()` steps:
`Row({…})` and kin return class strings — put them on a plain element's
`className`, never as JSX components.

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
resolve — put design values in the theme and spend them through tokens.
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
recipe class. The `style` attribute is for values the compiler cannot
see — measured geometry and runtime colors (see Runtime values); the
static skin still lives in the typed calls.

Containment is layout's first rule, and most layout defects are its
violations: a region that scrolls owns exactly the axes it scrolls
(`scrollArea({ axis: "horizontal" })` for wide tables — content clipped
on a non-scrolling axis is invisible, not scrolled); scrolling flex/grid
children carry `minHeight: 0` / `minWidth: 0` or they force the
scrollport wider/taller than its box; a canvas or stage scales by
transform, never by laying out at desktop size inside a phone viewport;
rows that must hold one line at 390px set flex bases that fit
(measured: bases + gaps ≤ ~330px) or shrink with `minWidth: 0`. Verify
at 390px before calling layout done.

Do not guess vocabulary. There are no `font-*`/`text-*` size utilities, no
`dark:` variant, no arbitrary CSS values: spend `textStyle` voices
(`"body"`, `"label"`, `"title"`), `tokens.spacing[*]` steps, and closed-set
keywords (`justifyContent: "between"`, not `"space-between"`). Durations and
easings are motion tokens (`tokens.motion.duration.fast`,
`tokens.motion.easing.standard`), never milliseconds or CSS easing strings.
A misguessed name is corrected by the build gate's did-you-mean suggestion —
run the build and read it.

## Runtime values

Default static. Typed calls compile at build time; a variable in a value
position is a build error, not a runtime style. Spend the token or number
and let the rule bake it.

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
} from "@spinjs/runtime";

const stage = ui({
  transform: [translate(v("--pan-x", 0), v("--pan-y", 0)), scale(v("--zoom", 1))],
});
```

Direct properties take it too — measured box geometry (a splitter pane
width, a drag ghost size) reads `width: v("--sidebar-w", tokens.spacing[64])`
while pointer state writes the custom property; the compiled rule carries
the static fallback until the first write.

When the value is a measured number rather than a var (tooltip or ring
geometry from `getBoundingClientRect()`), split the styling: the numbers
ride the `style` attribute, the static skin (border, radius, shadow) stays
in the `ui()` class.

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

`el.style.color`, `.width`, `.transform`, `.backgroundImage` and their kin
bypass the theme and the lint. Setting `--*` is lint-clean; that is the
one runtime write.

Tokens are the vars. `tokens.color.primary` compiles to
`var(--color-primary)`, so setting `--color-primary` on a subtree root
rebinds every descendant that spends the token — live, scoped, and
without touching the theme build:

```ts
subtree.style.setProperty("--color-primary", value);
```

The dot-grid canvas is a radial stop over a token-sized background:

```ts
const canvas = ui({
  backgroundImage: radialGradient([tokens.color.border, pct(12)], ["transparent", pct(13)]),
  backgroundSize: tokens.spacing[4],
});
```

`apps/studio` is the specimen for interactive surfaces — copy its
surfaces (the canvas stage, the preview paint in `src/lib/preview.ts`)
rather than inventing an escape.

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
  primitive call; a custom primitive sheet only for a reusable baseline.

## Components carry interaction

Do not hand-roll select, combobox, menu, dialog, tabs, popover, or date-picker
state and ARIA.

For `.spin` syntax, framework bindings, and actions, read
[references/components.md](references/components.md).

The host framework supplies layout, application data, and orchestration; the
native element or Spin component owns widget state, focus, keyboard behavior,
and ARIA. Render compiled elements directly and listen for their events.

### Split the work by plane

Interaction logic is Spin's; composition and application logic are the
host's. A novel interaction — canvas pan/zoom, drag-to-rebind, a selection
model, undo history — is a machine consumed from a `.spin` component, not
state, effects, and event arithmetic in the host framework. The host
renders the element, passes props, reads events, and owns data and
networking.

Keep authored files under ~300 lines (`spin/max-file-lines` warns past
that). The split is the plane boundary: machines and `.spin` components
under `spin/`, primitives under `spin/primitives/`, one feature's
composition per host module. A file growing past the limit is usually two
planes fused — separate them rather than raising the limit.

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
returns its behavior bag; the object passed to it carries theme-backed utility
classes.

Commands are methods on the element itself. Hold the element by ref and call
the command by name; read state back from the events it reports:

```tsx
let el: HTMLElementTagNameMap["acme-select-basic"] | undefined;
<acme-select-basic ref={(node) => { el = node; }} prop:items={items} />;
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
import { definePrimitive } from "@spinjs/runtime";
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

- `component` — list, inspect, copy, diff, and update components.
- `utility` — list the classes a named theme can produce. Find names from
  `spin://project` or the `spin://themes/{name}` resource list, then pass the
  required `theme` argument, for example `{ "theme": "acme" }`.
- `icon` — search collections and fetch SVG bodies.
- `findings` — list, fix, and derive from lint findings.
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
- `spin/max-file-lines` warns past 300 lines in an authored file. Treat it
  as the split-by-plane signal above, not noise to silence.
- Studio, MCP, and the LSP can also report theme and primitive CSS diagnostics
  such as `spin/themed-css`; those are service findings, not linter rule names.

Then look at the screen. Screenshot it at a desktop width and at 390px and
inspect both: fix truncated or overflowing text, cramped or overlapping
controls, and any horizontal scroll. Resize through an intermediate width to
confirm the layout holds, exercise the interactions (open the menu, submit
the form, toggle the switch), and rebuild. A passing build with a clipped
layout is not done.

A screen is complete when it uses the design system, compiles cleanly, and keeps
behavior in primitives or components rather than ad-hoc application code.
