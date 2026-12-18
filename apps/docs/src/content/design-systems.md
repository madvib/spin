A Spin design system is the directory or package your app imports. It holds the named design decisions and UI definitions that your app and Spin’s tools both read. In a single app it lives in `spin/`; as a shared package it has the same contents behind package exports.

## What the design system owns

- **Brands and tokens.** Each brand records its choices in `spin/<brand>/tokens.json`. A [token](/docs/theme/overview) names a design decision, such as `color.primary`, `spacing.2` or a typography style.
- **Icons.** The icon definitions and aliases your app imports from the design system’s `/icons` subpath.
- **Primitives and components.** Primitives style native HTML elements; copied `.spin` components hold editable markup and interactive behavior. Files you add under `spin/primitives/` and `spin/components/` belong to your project.
- **Generated entry and styles.** Spin builds the index, manifest, type declarations, and stylesheet that turn the directory or package into the imports your app uses. Edit your source files and brand tokens, not generated output.

## Design system, brand, design language

Three names refer to different things:

- The **design system name** is the prefix your app imports. Studio asks for it when you create the design system.
- A **brand** is a set of token choices. Its overrides live in `spin/<brand>/tokens.json`, and an app selects one brand at a time.
- A **design language** is the set of defaults a brand starts from, such as Minimal or Editorial.

Your app imports the design system, not a brand. Changing the active brand changes token values without changing any imports in your components.

> **Example:** A ticketing app might import its design system as `@lantern/ui`. Its `spin.ts` selects the `lantern` brand, stored in `spin/lantern/tokens.json`. If the system later adds a festival brand called `after-hours`, that brand gets its own directory and an app can select it without changing its component imports.

## How your app consumes it

For a single app, the design system lives in `spin/`. The `spin.ts` file at the app root is separate: it is the app’s integration file, selecting the brand and limiting which source files Spin checks. A generated `spin.ts` for the local design system looks like this:

```ts title="spin.ts"
import designSystem from "./spin/index.ts";

export default designSystem({ brand: "your-brand" });
```

Replace `your-brand` with the first brand name you chose. The [Spin plugin](/docs/getting-started/install) makes the local design system available under the import name you chose, without adding a package dependency. Load its stylesheet once where the app loads global styles:

```ts title="src/main.ts"
import "@<your-design-system>/styles.css";
```

Replace `@<your-design-system>` with the import name you chose. The same prefix provides the subpaths your app imports, such as `@<your-design-system>/tokens`, `@<your-design-system>/icons`, and `@<your-design-system>/primitives`.

## Open your project in Studio

During Vite development, use the Spin launcher in your app. To open Studio independently of the app’s dev server, run this from the project directory and follow the Studio link in the terminal:

```bash
npx spin studio
```

Check the active brand before you edit. In a local design system, you can preview a color in both modes before you save it to `spin/<brand>/tokens.json`.

## Share the system across apps

When several apps need the same tokens, icons, primitives, and components, create the design system as a package in Studio. Each app adds the package as a dependency, connects the [Spin plugin to its build](/docs/getting-started/install), and loads the stylesheet once. Its `spin.ts` imports the package and still chooses that app’s brand:

```ts title="spin.ts"
import designSystem from "@<your-design-system>";

export default designSystem({ brand: "your-brand" });
```

The app’s component imports keep the same prefix, now supplied by the package. Treat the package as read-only from the app. Make shared edits in the project that owns the package. For a different look in one app, select another brand supplied by the package.

Run the consuming app’s build and open a screen that uses the design system. Check the selected brand there, not just in the package preview. Your build, Studio, language server and [agent tools](/docs/tooling/mcp) all use the app’s `spin.ts` to find that brand.

## Configuration in `spin.ts`

`spin.ts` is the one configuration file every Spin tool reads — the bundler plugin, Studio, the language server, the lints, and the agent tools all resolve the same integration from it. Put configuration there, not in bundler options: values set only in your bundler’s config are invisible to the other tools.

Most projects set only `brand`, usually through `designSystem({ brand })`. The full surface, for when you need it:

| Key | Meaning | Default |
| --- | --- | --- |
| `themes` | Theme documents this app serves, by name | From the imported design system, or the embedded `spin/` directory |
| `palettes`, `spacings` | Facet documents layered over themes | None |
| `brand` | The brand this app selects | The sole brand, if there is one |
| `prefix` | Custom-element tag prefix for project components | Derived from your `package.json` name |
| `specifierPrefix` | Import prefix of the generated design-system modules | `<brand>-ui` per brand; a packaged design system declares its package name here |
| `dsRoot` | Directory holding the design system | `spin/` |
| `componentsDir`, `componentsDirs` | Where project components live | `spin/components/` |
| `primitivesDir`, `primitivesDirs` | Where project primitives live | `spin/primitives/` |
| `stylesFile` | The stylesheet entry Spin generates styles into | The design system’s stylesheet entry |
| `icons.collection` | Iconify collection behind `icon()` | The brand’s saved collection |
| `utilities` | Utility tiers this project may use; `"*"` allows all | In app code, layout and spacing only (the zone lint) |
| `include` | Files Spin checks, as globs | The app’s sources |

Bundler options are for build-host concerns only — source converters, content scanning, and the Studio mount — never for project configuration.
