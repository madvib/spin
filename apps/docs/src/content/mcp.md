Use the MCP server to give a coding agent the project's themes, component contracts, and lint findings. The agent reads the contracts, writes the screen, and runs the lints before handing back.

MCP is optional. Building and shipping a Spin app needs only the bundler plugin and the production build — MCP is the agent integration surface, configured in `.mcp.json`, for agents working from the same facts the build uses.

## First outcome: verify a screen before handing back

Once the client is connected (setup below), the loop an agent runs looks like this:

1. Read `spin://project` to learn the theme names and wiring.
2. Call `utility` with a theme — it requires one, e.g. `{ "theme": "acme" }` — and `component` with `action: "contract"` to get the exact classes and markup.
3. Write the screen, then call `findings` with `action: "list"` to surface lint findings on the project's source.
4. Call `findings` with `action: "fix"` (needs `file`, `ruleId`, `line`, `column`) for each supported fix, or edit by hand for the rest. Re-list until clean, then run the production build as a shell check.

## Quick setup

`npx spin init` writes `.mcp.json` when the file does not already exist. If you have an existing file, or your client uses another configuration, add Spin to that client's MCP config:

```json
{
  "mcpServers": {
    "spin": {
      "command": "npx",
      "args": ["spin", "mcp"]
    }
  }
}
```

`spin mcp` is a long-lived stdio server: connect it through an MCP client, don't run it by hand. The same applies to `spin lsp` for editor diagnostics. Shell checks — your configured linter and the production build — still run as plain commands.

## Give the agent the project skill

For a new project:

```bash
npx spin init --skill
```

For an existing project, install or refresh without rerunning initialization:

```bash
npx spin skill install
```

Add `--brand-skill` to install a separate snapshot of the project's brand and components, and regenerate it after those project facts change. Use `--skill-dir` to choose another client-supported directory.

That installs the Spin skill and its component and primitive references under `.agents/skills/spin/`, alongside the project's brand directory. Installing the package alone does not activate the skill — the agent must discover or load it. Reinstalling replaces the installed instructions and references with the current package's versions.

## Common agent workflows

### Add an interactive component

The agent reads the machine contract with `component` (`action: "contract"`, plus `action: "examples"` for the example list), copies the example with `action: "copy"` — `kind` is `"spin"` by default for machine examples, `"css"` for shipped CSS primitives — and uses the returned file and custom-element tag. The default directory is `spin/components/`; projects can configure another directory or prefix. Copy refuses to replace an existing component. Props and events stay on the element; controllers are only for commands and state reads. `primitive_diff` and `primitive_update` diff or refresh a copied CSS primitive.

### Find and use icons

The agent calls `icon` with `action: "search"` (optional `query` substring, `collection` prefix, `limit` up to 200, default 40) to find glyph names across the installed collections, then `action: "body"` (requires `collection` and `name`) to fetch a glyph's inline SVG body and box for rendering at the theme's icon sizes.

### Resolve project findings

The agent calls `findings` with `action: "list"`, applies one supported fix with `action: "fix"` (requires `file` as the project spells it, plus `ruleId`, `line`, `column`), reads repetition patterns with `action: "corpus"`, normalizes a file's class order with `action: "order"` (requires `file`), or promotes a repeated composition to a project shortcut with `action: "shortcut"` (requires `name` and `classes`). An optional `root` defaults to the daemon root.

### Work through UI issues

The agent calls `issues` with `action: "list"` to read the inbox, `action: "create"` (requires `route` and at least one annotation with `selector`, `boundingBox`, `route`, `tag`, and `comment`) to file, and `action: "resolve"` or `"reopen"` (each requires the issue `id`) as work progresses. All of it is stored in `.spin/issues.json`.

### Stage a brand draft in Studio

When Studio is active, `brand_draft` stages token, palette, or typography changes into the in-memory overlay — `brand` plus any of `tokensJson` (a complete DTCG document), `palette` (`primary` seed with optional `neutral`), or `type` (`display`, `body`, `mono` families). Nothing is written to disk until a human reviews the draft in Studio and chooses **Approve & Save**. Calling it while Studio is inactive returns an error telling you to start Studio.

## Tools

- **`component`** — list primitives and machines (`list`); read one contract (`contract` needs `name`); list a machine's examples (`examples` needs `name`); copy an example or CSS primitive (`copy` needs `name` and `example`, optional `kind` and `root`); diff or update a copied CSS primitive (`primitive_diff`, `primitive_update`).
- **`utility`** — list the utility classes a selected theme can produce, grouped by intent. Requires `theme`.
- **`icon`** — search installed collections (`search`) or fetch a glyph's inline SVG body and box (`body` needs `collection` and `name`).
- **`findings`** — list, fix, and derive from lint findings: `list`, `fix`, `corpus`, `order`, `shortcut`. See the resolve-findings workflow for required arguments.
- **`issues`** — list, create, resolve, or reopen annotated UI issues in `.spin/issues.json`.
- **`brand_draft`** — stage a brand draft in Studio's overlay. Available only while Studio is active.

## Resources

Read-only clients can query:

- `spin://project` — the project summary and wiring.
- `spin://themes/{name}` — one theme as DTCG JSON.
- `spin://findings` — the current project findings.
- `spin://issues` — the annotated UI issue inbox.
