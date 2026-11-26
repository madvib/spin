Most teams do not need another component library. They need their colors, typography, spacing, element defaults, and interactive behavior to agree.

You feel the mismatch when a button uses one radius, a card uses another, and a select brings its own focus ring. Fixing each screen by hand takes time, and the next theme change opens the same work again.

Spin starts with the design system. It turns visual decisions into one executable contract, then carries that contract into utilities, primitives, and interactive components. Design and code stop being separate handoffs.

## One connected path

1. **The design system** holds colors, typography, spacing, radii, shadows, motion, and element defaults.
2. **Studio** gives humans a visual workbench for shaping that system against real UI.
3. **Utilities and primitives** spend the resolved theme in semantic HTML and page layout.
4. **Interactive components** add accessible behavior while using the same design vocabulary.
5. **The production build** compiles the layers together and fails when markup escapes the contract.

Change a decision once and the interface follows. Humans set the creative direction; coding agents compose inside the same boundaries.

## Start with the surface you need

Designers can start in [Studio](/studio). Developers can start with the [Quickstart](/docs/getting-started/quickstart) and generated defaults. Agents can work from the same tokens, utilities, primitives, and component contracts.

The [Design systems guide](/docs/getting-started/design-systems) explains the model. You do not need to author DTCG JSON or a shared package before you can build something real.

> **Public Alpha · 0.3.0** — Spin includes a theme engine, Studio, HTML primitives, layout utilities, and 38 interactive components under the MIT license. Expect API and token refinements before 1.0.
