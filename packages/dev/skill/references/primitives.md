# Spin primitives reference

Generated from the primitives, patterns, and utilities reference
(`@spinjs/spinnaret`) and the design languages' `font.style` entries
(`@spinjs/theme`). Do not edit by hand — run `bun run skill` in
`packages/dev` to regenerate.

## Primitives

### alert

Call `alert()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Slots: `root`, `icon`, `body`, `title`, `description`, `action`.

Closed variants: `style: filled`, `style: muted`, `style: outline`, `style: solid`, `tone: accent`, `tone: danger`, `tone: neutral`, `tone: primary`, `tone: secondary`, `tone: success`, `tone: warning`.

### badge

Call `badge()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Closed variants: `dot: true`, `pill: true`, `size: lg`, `size: sm`, `style: muted`, `style: solid`, `tone: accent`, `tone: danger`, `tone: info`, `tone: neutral`, `tone: primary`, `tone: secondary`, `tone: success`, `tone: warning`.

Brand tokens a brand states for this primitive:
- `badge.edge` (dimension).

### breadcrumbs

Call `breadcrumbs()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Slots: `root`, `list`.

Closed variants: `arrow: true`, `box: true`.

### button

Call `button()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Closed variants: `shape: pill`, `shape: square`, `size: icon`, `size: lg`, `size: md`, `size: sm`, `size: xs`, `tone: bare`, `tone: contrast`, `tone: danger`, `tone: danger-outline`, `tone: danger-subtle`, `tone: ghost`, `tone: outline`, `tone: primary`, `tone: secondary`, `tone: subtle`, `width: full`.

Brand tokens a brand states for this primitive:
- `button.active-x` (dimension).
- `button.active-y` (dimension).
- `button.hover-lift-x` (dimension).
- `button.hover-lift-y` (dimension).

### card

Call `card()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Slots: `root`, `header`, `title`, `description`, `action`, `content`, `footer`, `figure`.

Closed variants: `align: between`, `align: end`, `ghost: true`, `interactive: true`, `padding: compact`, `padding: spacious`, `radius: round`, `radius: sharp`, `width: default`, `width: narrow`, `width: wide`.

Brand tokens a brand states for this primitive:
- `card.padding` (dimension).
- `card.width` (dimension).

### checkbox

Call `checkbox()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Closed variants: `size: lg`, `size: md`, `size: sm`.

Brand tokens a brand states for this primitive:
- `checkbox.checked-border` (color).
- `checkbox.depth` (number).
- `checkbox.shadow` (shadow).

### details

Call `details()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Slots: `root`, `content`, `inner`.

No variants.

### dialog

Call `dialog()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Slots: `root`, `header`, `title`, `description`, `action`, `content`, `footer`.

Closed variants: `size: lg`, `size: md`, `size: sm`.

### field-group

Call `fieldGroup()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Slots: `root`, `label`, `control`, `icon`, `action`, `helper`, `error`.

No variants.

### field

Call `field()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Closed variants: `bare: true`, `size: lg`, `size: md`, `size: sm`.

### fieldset

Call `fieldset()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

No variants.

### hide

Call `hide()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

No variants.

### hr

Call `hr()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Closed variants: `style: dashed`, `style: vertical`.

### join

Call `join()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Slots: `root`, `item`.

Closed variants: `orientation: vertical`.

### kbd

Call `kbd()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

No variants.

### label

Call `label()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Closed variants: `required: true`.

### loader

Call `loader()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Closed variants: `size: lg`, `size: md`, `size: sm`.

### meter

Call `meter()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Closed variants: `size: lg`, `size: md`, `size: sm`.

### panel

Call `panel()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Slots: `root`, `list`.

No variants.

### progress

Call `progress()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Closed variants: `indeterminate: true`, `size: lg`, `size: md`, `size: sm`, `striped: true`.

### prose

Call `prose()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

No variants.

### radio

Call `radio()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Closed variants: `size: lg`, `size: md`, `size: sm`.

### range

Call `range()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Closed variants: `size: lg`, `size: md`, `size: sm`.

### scroll-area

Call `scrollArea()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Closed variants: `axis: horizontal`.

### skeleton

Call `skeleton()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Closed variants: `shape: circle`, `shape: text`.

### stat

Call `stat()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Slots: `root`, `row`, `title`, `value`, `delta`, `desc`.

Closed variants: `tone: danger`, `tone: neutral`, `tone: success`, `tone: warning`.

### swatch

Call `swatch()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Closed variants: `size: lg`, `size: md`, `size: sm`.

### switch

Call `switchInput()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Closed variants: `size: lg`, `size: md`, `size: sm`.

Brand tokens a brand states for this primitive:
- `switch.checked-border` (color).
- `switch.radius` (dimension).
- `switch.shadow` (shadow).
- `switch.thumb-radius` (dimension).

### table

Call `table()` from `<brand>-ui/primitives` — your brand's design-system namespace; a direct `@spinjs/runtime/primitives` import is a build error by design.

Closed variants: `bordered: true`, `density: compact`, `density: spacious`, `striped: true`, `wrap: true`.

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

Tuple: family {font.family.sans}, size {font.size.2xl}, weight {font.weight.medium}, tracking {font.tracking.tight}, leading {font.leading.tight}.

### "heading"

Tuple: family {font.family.sans}, size {font.size.xl}, weight {font.weight.semibold}, tracking {font.tracking.normal}, leading {font.leading.tight}.

### "subtitle"

Tuple: family {font.family.sans}, size {font.size.lg}, weight {font.weight.medium}, tracking {font.tracking.normal}, leading {font.leading.snug}.

### "subtitle-emphasized"

Tuple: family {font.style.subtitle.family}, size {font.style.subtitle.size}, weight {font.weight.semibold}, tracking {font.style.subtitle.tracking}, leading {font.style.subtitle.leading}.

### "lead"

Tuple: family {font.family.body}, size {font.size.lg}, weight {font.weight.regular}, tracking {font.tracking.normal}, leading {font.leading.relaxed}.

### "body"

Tuple: family {font.family.body}, size {font.size.md}, weight {font.weight.regular}, tracking {font.tracking.normal}, leading {font.leading.relaxed}.

### "body-sm"

Tuple: family {font.style.body.family}, size {font.size.sm}, weight {font.style.body.weight}, tracking {font.style.body.tracking}, leading {font.style.body.leading}.

### "quote"

Tuple: family {font.family.serif}, size {font.size.lg}, weight {font.weight.regular}, tracking {font.tracking.normal}, leading {font.leading.relaxed}.

### "code"

Tuple: family {font.family.mono}, size {font.size.sm}, weight {font.weight.regular}, tracking {font.tracking.normal}, leading {font.leading.normal}.

### "label"

Tuple: family {font.family.sans}, size {font.size.sm}, weight {font.weight.medium}, tracking {font.tracking.wide}, leading {font.leading.snug}.

### "label-regular"

Tuple: family {font.style.label.family}, size {font.style.label.size}, weight {font.style.body.weight}, tracking {font.style.label.tracking}, leading {font.style.label.leading}.

### "caption"

Tuple: family {font.family.sans}, size {font.size.xs}, weight {font.weight.regular}, tracking {font.tracking.normal}, leading {font.leading.snug}.

### "overline"

Tuple: family {font.family.sans}, size {font.size.xs}, weight {font.weight.semibold}, tracking {font.tracking.wider}, leading {font.leading.snug}.

### "body-emphasized"

Tuple: family {font.style.body.family}, size {font.style.body.size}, weight {font.weight.medium}, tracking {font.style.body.tracking}, leading {font.style.body.leading}.

### "caption-emphasized"

Tuple: family {font.style.caption.family}, size {font.style.caption.size}, weight {font.weight.medium}, tracking {font.style.caption.tracking}, leading {font.style.caption.leading}.
