`spin mcp` connects coding agents to the project's real component, utility, icon, diagnostic, and issue data. Agents query the same contracts the build uses instead of guessing class names or component APIs.

MCP is not required to build or ship a Spin app. It is the agent integration surface.

## Quick setup

`npx spin init` writes `.mcp.json` for you. Or add Spin to an existing MCP client config:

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

To scaffold the project skill as well:

```bash
npx spin init --skill
```

That writes `.agents/skills/spin/SKILL.md` with the project's brand, component, and verification conventions.

## Common agent workflows

### Build a screen from the design system

The agent calls `utility` for the classes the active theme can produce, `component` for primitive and machine contracts, then writes markup and runs `findings` to verify it.

### Add an interactive component

The agent reads the machine contract with `component`, copies the example into `spin/components/`, and uses the compiled custom element directly. Props and events stay on the element; controllers are only for commands and state reads.

### Find and use icons

The agent searches the installed collections with `icon` and fetches a glyph's inline SVG when needed.

### Resolve project findings

The agent lists findings, applies a supported fix, reads repeated class patterns, puts class lists in order, or declares a project shortcut.

### Work through UI issues

The agent reads and creates annotated issues, then resolves or reopens them as work progresses.

### Stage a brand draft in Studio

When Studio is active, `brand_draft` stages token, palette, or typography changes in the in-memory overlay. Nothing is written to disk until a human reviews the draft in Studio and chooses **Approve & Save**.

## Tools

- **`component`** — list primitives and machines, read contracts and examples, copy examples or CSS primitives, and diff or update copied primitives.
- **`utility`** — list the utility classes a selected theme can produce, grouped by intent.
- **`icon`** — search installed icon collections or fetch a glyph's inline SVG body.
- **`findings`** — list, fix, and derive from lint findings; inspect repetitions, order class lists, or declare shortcuts.
- **`issues`** — list, create, resolve, or reopen annotated UI issues in `.spin/issues.json`.
- **`brand_draft`** — stage a brand draft in Studio's overlay. Available only while Studio is active.

## Resources

Read-only clients can query:

- `spin://project` — the project summary and wiring.
- `spin://themes/{name}` — one theme as DTCG JSON.
- `spin://findings` — the current project findings.
- `spin://issues` — the annotated UI issue inbox.
