# AGENTS.md — spin

spin is a **verification layer + primitives for agent-authored UI**. It gives
agents a closed vocabulary (design tokens), a way to express styles, components
to build from, and oracles that mechanically verify the result.

## Core principles

1. **The theme is the only way to style.** No inline styles, no ad-hoc CSS
   files, no one-off hex values. If a visual decision exists, it exists as a
   theme token.
2. **Typed calls are the only way to apply styles.** `ui()`, patterns, and primitives only. No
   `<style>` blocks, no CSS modules, no runtime style injection, no string class names.
3. **Primitives are the only way to build components.** No ad-hoc markup
   assemblies that duplicate a primitive's behavior.
4. **Design tokens are the only values.** Colors, spacing, radii, shadows,
   typography come from the token set. If you cannot name the token, you do not
   have the design decision.

## Conventions

- **Bun workspace.** Library packages stay zero-install (the `@spinjs/*`
  workspace names). Apps run under Bun too and may use `node_modules` via
  Bun's npm support.
- **TypeScript only.** Strict mode, built-in types, no ambient declaration
  files.
- **Tests first (TDD).** Write the failing test, then the implementation. A
  behavior without a test does not exist; a test without a behavior does not
  either.
- **No runtime APIs.** The only runtime surface spin exposes is the CSS custom
  properties that carry theme tokens. No JS plugins, no registration calls, no
  globals.
- **Closed vocabulary.** Anything not in the token set / token list does not
  ship. Additions are explicit, reviewed changes to the theme — never an escape
  hatch at the call site.
- **No agent-authored `*.md` in the repo.** No `docs/`, `specs/`, `DESIGN.md`,
  or hand-written prose files. Operational docs that would go stale go in
  `.agents/specs/` (git-ignored). Code, tests, and `README.md` per package are
  the only authored files. The two exceptions are `packages/theme/skill/` (the
  house skill is the theme module's manual and a product that ships alongside
  the language it describes) and `apps/docs/src/content/` (the public
  documentation site's markdown copy modules).

### Comments: minimal by default

Do not add explanatory comments. Aim for effectively none. Only keep a comment
that is load-bearing: a non-obvious invariant, a subtle correctness reason, or
a "why it must be this way" the code cannot express on its own (an ordering
constraint, a workaround's reason, a contract a caller must hold). Everything
else — restating what the code does, section banners, narration of obvious
steps, tutorial asides, TODO chatter — makes the code worse and must be stripped.

Agents over-comment by default; consciously resist it. When in doubt, leave the
comment out. If deleting a comment would not mislead a reader, delete it.

Never in the repo:

- **Strategy and rationale** — why the architecture is shaped this way, what was
  considered and rejected, how the pieces relate as a system. That lives in the
  untracked design doc (`.local/PRINCIPLES.md`; `.agents/specs/` for scratch
  work), never as a file-header essay.
- **Changelogs and history** — "fixed the X bug", "previously this did Y", issue
  numbers, dates. Git records what changed; a comment explaining that a line
  used to be different is stale the moment it is written.
- **Cross-file signposting** — "see other-file.ts for how this is used". Links
  rot; the type system and tests carry the contract.
- **Conversation references** — another module, application, or conversation;
  questions; narrated decisions. If a decision needs a paragraph of
  justification it belongs in a commit message, where history lives.

## Packages

| Package              | Role                                                                                                  |
| -------------------- | ----------------------------------------------------------------------------------------------------- |
| `@spinjs/components` | The machine components and reactive runtime (`/runtime`, `/react`, `/solid`, `/controller`, plus per-component subpaths). |
| `@spinjs/dev`        | The published toolchain: themes, the `spin` plugin, Studio, the daemon, lints, LSP, CLI, and MCP server. |

Public subpaths: `@spinjs/dev/vite`, `/theme`, `/diagnostics`, `/eslint`, `/cli`, `/mcp`, `/lsp`, `/api`, `/skill`, `/examples`. Internal workspace layers (`@spinjs/{theme,spinnaret,primitives,diagnostics,server,build}`) stay `private: true` and bundle into `@spinjs/dev`.

### The element library

The primitives live in `packages/primitives/`: typed definitions in `src/primitives/` (one file per element, beside the fixtures that show it), and the frozen stylesheets they were migrated from in `src/sheets/` with the manifest that states each element's contract with the theme. New behavior goes in the typed definitions; the sheets exist only so projects can fork a primitive's CSS.

The lint plugin and the docs site read that manifest; nothing maintains a second list.

Supporting trees:

- `apps/reference/` — the reference application: every primitive and gate,
  exercised.
- `apps/reference/visual/` — the reference's config for the visual check:
  routes, themes, geometry claims, page conventions — and the baseline it is
  measured against.
- `internal/check/` — the visual check harness: the browser probes and the
  runner every app's config feeds. Internal tooling; nothing here is published.
- `apps/studio/e2e/` — the studio's end-to-end tests: the editor driven in a
  browser, read back through its own RPC.

### Package rules

- A module outside `@spinjs/theme` MUST NOT hardcode a token value. Read it
  from the theme.
- Nothing references UnoCSS. It is not installed; icons resolve through `@spinjs/spinnaret/icons` and the `@iconify-json/*` data packages.
- Only `@spinjs/server` reads or writes a project's files on disk.
- `@spinjs/diagnostics` MUST NOT re-implement theme resolution; it asks `@spinjs/theme`.
  Dependencies point downward: `dev` → `{build,server,diagnostics,spinnaret,primitives,theme}`
  and `components`; `@spinjs/components/runtime` depends on no workspace package.
- Every package owns its `package.json`, exports from `src/` subpaths during
  development (`publishConfig.exports` swaps in `dist/` for published packages),
  and defines `test` / `lint` / `fmt` scripts.

## Testing culture

These are rules, not preferences. A test that violates them is worse than a
missing test, because it silently rewrites the contract.

- **NO negative assertions.** Never assert that something _doesn't_ happen or
  isn't present ("no unknown class", "no inline style"). Negative assertions
  pass when the check is broken, and they encode nothing a consumer can observe.
  Assert the positive output you produced.
- **NO pins.** Never assert an exact full output that exists only to detect
  incidental churn (byte-for-token snapshots of every value, exhaustive lists of
  incidental defaults). If a value is contractual, test it directly; if not,
  don't freeze it.
- **NO tombstone tests.** A test that only proves something exists, doesn't
  throw, is non-empty, or got longer proves nothing. Every test must be capable
  of failing.
- **NO tests that leak implementation details.** Test the observable contract:
  the value a consumer reads, the CSS variable that lands in the output, the
  error a caller sees. Never assert on internal call order, private structure,
  chosen algorithm, or source text.
- **NO testing other people's code.** Don't write tests asserting on a
  dependency's behavior, on Bun internals, or on a browser feature that we
  merely consume. Test our contract.
- **NO mocking our own code.** Mocking our own implementation in a test proves
  the test's mock, not our code. If a test needs a mock of something we own, the
  design is wrong — fix the design (inject at a real boundary) or test the real
  thing.

### What a test earns its place for

Behavior, boundaries, invariants, transitions, precedence, and real errors.
Deterministic, isolated, and safe for the full suite to run. A test that no
plausible bug could fail is a tombstone test — delete it.
