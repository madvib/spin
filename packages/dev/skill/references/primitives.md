# Spin primitives reference

Generated from the primitives, patterns, and utilities reference
(`@spinjs/recipes`) and the design languages' `font.style` entries
(`@spinjs/theme`). Do not edit by hand — run `bun run skill` in
`packages/dev` to regenerate.

## Primitives

### alert

Call `alert()` from `@spinjs/recipes/primitives/alert`.

Closed variants: `style: muted`, `style: solid`, `tone: accent`, `tone: danger`, `tone: neutral`, `tone: primary`, `tone: secondary`, `tone: success`, `tone: warning`.

Brand tokens a brand states for this primitive:
- `alert.padding` (dimension).
- `alert.padding-inline` (dimension).

### badge

Call `badge()` from `@spinjs/recipes/primitives/badge`.

Closed variants: `size: lg`, `size: sm`, `style: muted`, `style: solid`, `tone: accent`, `tone: danger`, `tone: info`, `tone: neutral`, `tone: primary`, `tone: secondary`, `tone: success`, `tone: warning`.

Brand tokens a brand states for this primitive:
- `badge.edge` (dimension).

### breadcrumbs

Call `breadcrumbs()` from `@spinjs/recipes/primitives/breadcrumbs`.

Slots: `root`, `list`.

Closed variants: `arrow: true`, `box: true`.

### button

Call `button()` from `@spinjs/recipes/primitives/button`.

Closed variants: `size: icon`, `size: lg`, `size: sm`, `size: xs`, `tone: bare`, `tone: contrast`, `tone: danger`, `tone: ghost`, `tone: outline`, `tone: primary`, `tone: secondary`, `tone: subtle`.

Brand tokens a brand states for this primitive:
- `button.active-x` (dimension).
- `button.active-y` (dimension).
- `button.hover-lift-x` (dimension).
- `button.hover-lift-y` (dimension).

### card

Call `card()` from `@spinjs/recipes/primitives/card`.

Slots: `root`, `header`, `title`, `description`, `action`, `content`, `footer`, `figure`.

Closed variants: `ghost: true`, `interactive: true`, `width: default`, `width: narrow`, `width: wide`.

Brand tokens a brand states for this primitive:
- `card.padding` (dimension).
- `card.width` (dimension).
- `card.width-narrow` (dimension).
- `card.width-wide` (dimension).

### checkbox

Call `checkbox()` from `@spinjs/recipes/primitives/checkbox`.

No variants.

Brand tokens a brand states for this primitive:
- `checkbox.checked` (shadow).
- `checkbox.checked-border` (color).
- `checkbox.resting` (shadow).

### details

Call `details()` from `@spinjs/recipes/primitives/details`.

No variants.

### dialog

Call `dialog()` from `@spinjs/recipes/primitives/dialog`.

No variants.

### field

Call `field()` from `@spinjs/recipes/primitives/field`.

Closed variants: `bare: true`, `size: lg`, `size: sm`.

### fieldset

Call `fieldset()` from `@spinjs/recipes/primitives/fieldset`.

No variants.

### hide

Call `hide()` from `@spinjs/recipes/primitives/hide`.

No variants.

### hr

Call `hr()` from `@spinjs/recipes/primitives/hr`.

Closed variants: `style: dashed`, `style: vertical`.

### join

Call `join()` from `@spinjs/recipes/primitives/join`.

Slots: `root`, `item`.

No variants.

### kbd

Call `kbd()` from `@spinjs/recipes/primitives/kbd`.

No variants.

### label

Call `label()` from `@spinjs/recipes/primitives/label`.

No variants.

### meter

Call `meter()` from `@spinjs/recipes/primitives/meter`.

No variants.

### panel

Call `panel()` from `@spinjs/recipes/primitives/panel`.

Slots: `root`, `list`.

No variants.

### progress

Call `progress()` from `@spinjs/recipes/primitives/progress`.

Closed variants: `indeterminate: true`.

### prose

Call `prose()` from `@spinjs/recipes/primitives/prose`.

No variants.

Brand tokens a brand states for this primitive:
- `prose.measure` (dimension).

### radio

Call `radio()` from `@spinjs/recipes/primitives/radio`.

No variants.

### range

Call `range()` from `@spinjs/recipes/primitives/range`.

No variants.

### skeleton

Call `skeleton()` from `@spinjs/recipes/primitives/skeleton`.

Closed variants: `shape: circle`, `shape: text`.

### stat

Call `stat()` from `@spinjs/recipes/primitives/stat`.

Slots: `root`, `row`, `title`, `value`, `desc`.

No variants.

### swatch

Call `swatch()` from `@spinjs/recipes/primitives/swatch`.

Closed variants: `size: lg`, `size: md`, `size: sm`.

### switch

Call `switch()` from `@spinjs/recipes/primitives/switch`.

No variants.

Brand tokens a brand states for this primitive:
- `switch.checked-border` (color).
- `switch.radius` (dimension).
- `switch.shadow` (shadow).
- `switch.thumb-radius` (dimension).

### table

Call `table()` from `@spinjs/recipes/primitives/table`.

Closed variants: `striped: true`, `wrap: true`.

Brand tokens a brand states for this primitive:
- `table.rule` (color).
- `table.zebra` (color).

## Semantic role molecules

Spend the role, not the value: the theme states each molecule per language.

- `tokens.radius.control` — corners for interactive controls.
- `tokens.radius.surface` — corners for cards, panels, and dialogs.
- `tokens.radius.badge` — corners for tags and badges.
- `tokens.shadow.control`, `tokens.shadow.control_hover`, `tokens.shadow.control_active` — resting, hovered, and pressed elevation for controls.
- `tokens.shadow.surface` — elevation for cards, panels, and dialogs.
- `tokens.color.border_control` — edge color for framed controls.

## Named text styles

Spend `textStyle: "<name>"` to read in that voice.

### "brand"

Tuple: family {font.family.brand}, size {font.size.lg}, weight {font.weight.bold}, tracking {font.tracking.tight}, leading {font.leading.none}.

### "display"

Tuple: family {font.family.serif}, size {font.size.3xl}, weight {font.weight.bold}, tracking {font.tracking.tight}, leading {font.leading.tight}.

### "title"

Tuple: family {font.family.sans}, size {font.size.2xl}, weight {font.weight.semibold}, tracking {font.tracking.normal}, leading {font.leading.snug}.

### "heading"

Tuple: family {font.family.sans}, size {font.size.xl}, weight {font.weight.semibold}, tracking {font.tracking.normal}, leading {font.leading.snug}.

### "subtitle"

Tuple: family {font.family.sans}, size {font.size.lg}, weight {font.weight.medium}, tracking {font.tracking.normal}, leading {font.leading.snug}.

### "lead"

Tuple: family {font.family.sans}, size {font.size.lg}, weight {font.weight.regular}, tracking {font.tracking.normal}, leading {font.leading.relaxed}.

### "body"

Tuple: family {font.family.sans}, size {font.size.md}, weight {font.weight.regular}, tracking {font.tracking.normal}, leading {font.leading.relaxed}.

### "quote"

Tuple: family {font.family.serif}, size {font.size.lg}, weight {font.weight.regular}, tracking {font.tracking.normal}, leading {font.leading.relaxed}.

### "code"

Tuple: family {font.family.mono}, size {font.size.sm}, weight {font.weight.regular}, tracking {font.tracking.normal}, leading {font.leading.normal}.

### "label"

Tuple: family {font.family.sans}, size {font.size.sm}, weight {font.weight.medium}, tracking {font.tracking.wide}, leading {font.leading.snug}.

### "caption"

Tuple: family {font.family.sans}, size {font.size.xs}, weight {font.weight.regular}, tracking {font.tracking.normal}, leading {font.leading.snug}.

### "overline"

Tuple: family {font.family.sans}, size {font.size.xs}, weight {font.weight.semibold}, tracking {font.tracking.wider}, leading {font.leading.snug}.

### "body-emphasized"

Tuple: family {font.style.body.family}, size {font.style.body.size}, weight {font.weight.semibold}, tracking {font.style.body.tracking}, leading {font.style.body.leading}.

### "caption-emphasized"

Tuple: family {font.style.caption.family}, size {font.style.caption.size}, weight {font.weight.semibold}, tracking {font.style.caption.tracking}, leading {font.style.caption.leading}.
