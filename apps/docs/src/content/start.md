Spin builds design systems and component libraries. You define your brand — colors, type, spacing — once, and Spin uses it everywhere: buttons and inputs look right, layouts share the same spacing, and interactive components match the rest of the app. Change the theme and every screen follows. Spin works in any framework — React, Vue, Svelte, Solid, or plain HTML — and with Vite, webpack, Rollup, rspack, Rolldown, esbuild, or Bun.

Interactive components come with their behavior finished: keyboard support, focus handling, and accessibility. Copy one into your project, change how it looks, and keep the behavior. Studio, the visual editor for the theme, plus a CLI, build lints, a language server, and an MCP server for coding agents, all work from the same theme — so the design you edit visually and the design in code stay one thing.

Follow the [Quickstart](/docs/getting-started/quickstart) to add Spin to your app — any framework, any bundler — and build a small form.

## What should I use?

| I want to… | Start with… |
| --- | --- |
| Add a button, input, or table | Native HTML and [primitives](/docs/primitives/overview) |
| Arrange a page or size a region | [Layout utilities](/docs/utilities/layout) |
| Change colors, type, or shape across the app | [Theme files](/docs/theme/customization) or [Studio](/studio) |
| Add a select, menu, or other managed interaction | [Interactive components](/docs/components/overview) |
| Change the default styling of one kind of element | [Custom primitives](/docs/primitives/custom-css) |
| Call a component's commands from outside it | [Element API](/docs/components/element-api), when props and events are not enough |
| Understand a build error or lint finding | [Build gate and lints](/docs/tooling/lints) |

## Checking your work

The production build reports classes it cannot generate, such as a misspelled utility. It checks the classes it finds in your source files; dynamically constructed class names may not be detected. See [Build gate and lints](/docs/tooling/lints) for what the build checks and how to fix a finding.

Adding Spin to an existing app? The [adoption guide](/docs/getting-started/paths) shows how to introduce it gradually.
