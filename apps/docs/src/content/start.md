Spin styles ordinary HTML elements, so a `<button>` or `<input>` has a usable appearance as soon as you set it up. Use utility classes to arrange them on a page.

For more involved controls, such as a searchable select, Spin provides working examples with keyboard and focus handling. You can copy an example into your project and change its markup without building that behavior yourself.

Choose a starting theme, then adjust its colors, fonts, and spacing in Studio, Spin's visual editor. Your changes apply to both the HTML elements and the interactive components.

Follow the [Quickstart](/docs/getting-started/quickstart) to add Spin to a React app and build a small form.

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

> **Public Alpha · 0.3.0** — Spin includes a theme engine, Studio, HTML primitives, layout utilities, and 38 interactive components under the MIT license. Expect API and token refinements before 1.0.
