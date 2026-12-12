Spin is a styling system for web apps. You define your brand once — colors, type, spacing, radii — as theme tokens. Spin generates everything that spends them: styles for ordinary HTML elements, layout utilities, and a library of interactive components. Restyle the theme and the whole app follows; the production build fails on any style that tries to step outside it.

For controls with real behavior — a searchable select, a menu, a date picker — Spin ships working components with keyboard handling, focus, and ARIA done. Copy one into your project, adjust its markup and skin, and keep the behavior.

Start from a design language or your own tokens, then tune colors, fonts, and spacing in Studio, Spin's visual editor. One edit there restyles the elements, the layout utilities, and the components together, because they all spend the same tokens.

Follow the [Quickstart](/docs/getting-started/quickstart) to add Spin to your app — any framework, any bundler — and build a small form.

## What should I use?

| I want to… | Start with… |
| --- | --- |
| Add a button, input, or table | Native HTML and [primitives](/docs/primitives/overview) |
| Arrange a page or size a region | [Layout utilities](/docs/utilities/layout) |
| Change colors, type, or shape across the app | [Theme files](/docs/theme/customization) or [Studio](/studio) |
| Add a select, menu, or other managed interaction | [Interactive components](/docs/components/overview) |
| Change the default styling of one kind of element | [Custom primitives](/docs/primitives/custom-css) |
| Control a component from outside it | [Controllers](/docs/components/controllers), when props and events are not enough |
| Understand a build error or lint finding | [Build gate and lints](/docs/tooling/lints) |

## Checking your work

The production build reports classes it cannot generate, such as a misspelled utility. It checks the classes it finds in your source files; dynamically constructed class names may not be detected. See [Build gate and lints](/docs/tooling/lints) for what the build checks and how to fix a finding.

Adding Spin to an existing app? The [adoption guide](/docs/getting-started/paths) shows how to introduce it gradually.
