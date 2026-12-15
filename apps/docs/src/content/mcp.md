Try asking your coding agent to add a delivery picker to an order form. It needs to know more than how to write a select: which colors does this app use? Is there already a picker? What should it do if the build reports an error?

Spin offers two ways to give it that context. The **skill** is a set of instructions and examples the agent can read from your project. The **MCP server** lets an agent look things up in the current project and take actions. You can use either or both.

## Give the agent a first task

Start with a read-only request so you can check that the agent is looking at the right project:

> Find our active theme and the components we already use. Show me how you’d add a fruit picker to the order form using our existing styles. Don’t edit files yet.

Check the brand name, imports and proposed tag. When you’re ready, ask the agent to make the change, run the production build and try the picker with the keyboard. If you want to review a palette change before it’s saved, ask for a Studio draft instead of a direct file edit.

## Install or refresh the skill

From an initialized project, run:

```bash
npx spin skill install --brand-skill
```

The default location is `.agents/skills/spin/`. The instructions include examples for your project’s import names. `--brand-skill` also writes a separate description of the current brand. Refresh it when the theme or available components change. Reinstalling replaces the generated instructions and references.

Use `--skill-dir` if your client looks elsewhere, for example `npx spin skill install --skill-dir .claude/skills`. Check that your agent has actually loaded the skill. For a new app, you can ask for it during setup with `npx spin init --skill --brand-skill`.

## Connect the MCP server

MCP stands for Model Context Protocol. If your client supports it, check the project’s `.mcp.json` first. The initializer creates this file if one doesn’t already exist. Otherwise, add the Spin entry to your client’s existing server settings:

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

Let the client launch the process from your project directory. It communicates over standard input and output, so running it in a terminal by itself will look like it’s waiting. If the client starts elsewhere, add `"--root"` and the path to your app to `args`.

## What can the agent do?

| Tool | What to ask for | Effect |
| --- | --- | --- |
| `utility` | Which properties and values can I use for this theme? | Reads styles and resolved values by mode. Pass the theme name, for example `{ "theme": "acme" }`. |
| `component` | Find a select, explain its events or copy the basic example. | Reads options and examples. The `copy` action writes a file in the project. |
| `icon` | Find a delivery icon in the installed collections. | Searches names or returns an SVG body and its dimensions. |
| `findings` | Explain the lint results and apply one supported fix. | Lists findings. The `fix` action edits a source file. |
| `issues` | Show UI feedback on checkout or mark an issue resolved. | Reads and updates `.spin/issues.json`. |
| `brand_draft` | Preview a new primary color in Studio. | Stages a change for review without writing the theme file. |

## Use a tool directly

- **Components:** start with `list`. Use `contract` with a `name` for properties and events, then `examples` to find a starting point. `copy` takes a `name` and `example`. The default `kind` is `spin` for interactive components; `css` copies a typed primitive definition. Use the returned file and tag rather than guessing a prefix. Existing component files are protected from replacement.
- **Icons:** `search` accepts `query`, `collection` and `limit`. Use `body` with `collection` and `name` for an individual glyph.
- **Findings:** use `list` first, then pass `file`, `ruleId`, `line` and `column` from the result to `fix`. Review the change and run the build.
- **Issues:** use `list`, `create`, `resolve` or `reopen`. To create an issue include a route and at least one annotation with `selector`, `boundingBox`, `route`, `tag` and `comment`. To resolve or reopen it, pass the issue ID.

## Review a proposed theme change

Open Studio and connect the MCP server to the same running project with `--url` when needed. `brand_draft` requires an active Studio. Pass `brand` and one or more of `tokensJson` (a complete token document), `palette` (a primary color and optional neutral) or `type` (display, body and monospace families). Preview the result in Studio. Only **Approve & Save** writes the staged changes to disk.

## Read-only resources

Clients that support resources can read `spin://project` for the project summary, `spin://themes/{name}` for the token document, `spin://findings` for the latest diagnostics and `spin://issues` for annotated feedback.
