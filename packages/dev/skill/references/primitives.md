# Spin primitives reference

Generated from the primitives, patterns, and utilities reference
(`@spinjs/spinnaret`) and the design languages' `font.style` entries
(`@spinjs/theme`). Do not edit by hand — run `bun run skill` in
`packages/dev` to regenerate.

## Primitives

### alert

Call `alert()` from `@spinjs/components/primitives`.

Closed variants: `style: muted`, `style: solid`, `tone: accent`, `tone: danger`, `tone: neutral`, `tone: primary`, `tone: secondary`, `tone: success`, `tone: warning`.

### badge

Call `badge()` from `@spinjs/components/primitives`.

Closed variants: `size: lg`, `size: sm`, `style: muted`, `style: solid`, `tone: accent`, `tone: danger`, `tone: info`, `tone: neutral`, `tone: primary`, `tone: secondary`, `tone: success`, `tone: warning`.

Brand tokens a brand states for this primitive:
- `badge.edge` (dimension).

### breadcrumbs

Call `breadcrumbs()` from `@spinjs/components/primitives`.

Slots: `root`, `list`.

Closed variants: `arrow: true`, `box: true`.

### button

Call `button()` from `@spinjs/components/primitives`.

Closed variants: `size: icon`, `size: lg`, `size: sm`, `size: xs`, `tone: bare`, `tone: contrast`, `tone: danger`, `tone: ghost`, `tone: outline`, `tone: primary`, `tone: secondary`, `tone: subtle`.

Brand tokens a brand states for this primitive:
- `button.active-x` (dimension).
- `button.active-y` (dimension).
- `button.hover-lift-x` (dimension).
- `button.hover-lift-y` (dimension).

### card

Call `card()` from `@spinjs/components/primitives`.

Slots: `root`, `header`, `title`, `description`, `action`, `content`, `footer`, `figure`.

Closed variants: `ghost: true`, `interactive: true`, `width: default`, `width: narrow`, `width: wide`.

Brand tokens a brand states for this primitive:
- `card.padding` (dimension).

### checkbox

Call `checkbox()` from `@spinjs/components/primitives`.

No variants.

Brand tokens a brand states for this primitive:
- `checkbox.checked-border` (color).
- `checkbox.depth` (number).
- `checkbox.shadow` (shadow).

### details

Call `details()` from `@spinjs/components/primitives`.

No variants.

### dialog

Call `dialog()` from `@spinjs/components/primitives`.

No variants.

### field

Call `field()` from `@spinjs/components/primitives`.

Closed variants: `bare: true`, `size: lg`, `size: sm`.

### fieldset

Call `fieldset()` from `@spinjs/components/primitives`.

No variants.

### hide

Call `hide()` from `@spinjs/components/primitives`.

No variants.

### hr

Call `hr()` from `@spinjs/components/primitives`.

Closed variants: `style: dashed`, `style: vertical`.

### join

Call `join()` from `@spinjs/components/primitives`.

Slots: `root`, `item`.

No variants.

### kbd

Call `kbd()` from `@spinjs/components/primitives`.

No variants.

### label

Call `label()` from `@spinjs/components/primitives`.

No variants.

### meter

Call `meter()` from `@spinjs/components/primitives`.

No variants.

### panel

Call `panel()` from `@spinjs/components/primitives`.

Slots: `root`, `list`.

No variants.

### progress

Call `progress()` from `@spinjs/components/primitives`.

Closed variants: `indeterminate: true`.

### prose

Call `prose()` from `@spinjs/components/primitives`.

No variants.

### radio

Call `radio()` from `@spinjs/components/primitives`.

No variants.

### range

Call `range()` from `@spinjs/components/primitives`.

Closed variants: `axis: horizontal`.

### skeleton

Call `skeleton()` from `@spinjs/components/primitives`.

Closed variants: `shape: circle`, `shape: text`.

### stat

Call `stat()` from `@spinjs/components/primitives`.

Slots: `root`, `row`, `title`, `value`, `delta`, `desc`.

Closed variants: `tone: danger`, `tone: neutral`, `tone: success`, `tone: warning`.

### swatch

Call `swatch()` from `@spinjs/components/primitives`.

Closed variants: `size: lg`, `size: md`, `size: sm`.

### switch

Call `switch()` from `@spinjs/components/primitives`.

No variants.

Brand tokens a brand states for this primitive:
- `switch.checked-border` (color).
- `switch.radius` (dimension).
- `switch.shadow` (shadow).
- `switch.thumb-radius` (dimension).

### table

Call `table()` from `@spinjs/components/primitives`.

Closed variants: `striped: true`, `wrap: true`.

### tooltip

Call `tooltip()` from `@spinjs/components/primitives`.

No variants.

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

Tuple: family {font.family.serif}, size {font.size.3xl}, weight {font.weight.semibold}, tracking {font.tracking.tight}, leading {font.leading.tight}.

### "title"

Tuple: family {font.family.sans}, size {font.size.2xl}, weight {font.weight.semibold}, tracking {font.tracking.normal}, leading {font.leading.snug}.

### "heading"

Tuple: family {font.family.sans}, size {font.size.xl}, weight {font.weight.semibold}, tracking {font.tracking.normal}, leading {font.leading.tight}.

### "subtitle"

Tuple: family {font.family.sans}, size {font.size.lg}, weight {font.weight.medium}, tracking {font.tracking.normal}, leading {font.leading.snug}.

### "lead"

Tuple: family {font.family.body}, size {font.size.lg}, weight {font.weight.regular}, tracking {font.tracking.normal}, leading {font.leading.relaxed}.

### "body"

Tuple: family {font.family.body}, size {font.size.md}, weight {font.weight.regular}, tracking {font.tracking.normal}, leading {font.leading.relaxed}.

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

Tuple: family {font.style.body.family}, size {font.style.body.size}, weight {font.weight.medium}, tracking {font.style.body.tracking}, leading {font.style.body.leading}.

### "caption-emphasized"

Tuple: family {font.style.caption.family}, size {font.style.caption.size}, weight {font.weight.medium}, tracking {font.style.caption.tracking}, leading {font.style.caption.leading}.
