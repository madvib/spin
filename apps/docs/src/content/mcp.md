A **skill** gives your agent a way to work. For example, when adding a control, check for an existing primitive before writing new styles. Spin’s **MCP server** gives the agent tools to find out which primitives your project offers today. MCP stands for Model Context Protocol.

> **Example task:** At The Lantern’s box office, tapping the “8:00” label does nothing; staff have to hit the small circle beside the time to select the screening. A request to “make the radio buttons bigger” can pass the build and leave that interaction broken. This page walks through giving the agent the note, scoping the change, and verifying the fix.

## Connect your agent

Open the app in your coding agent and check that it’s connected to the Spin MCP server. If you skipped the integrations during [Quickstart](/docs/getting-started/quickstart), you can [add them now](#set-up-an-existing-project). The skill is optional.

Try a read-only lookup:

> Use Spin to look up the radio control. Which token sets the color of the selected dot? Use the utility tool to find that token’s value for the active brand in each available mode. Don’t edit anything.

With Spin’s standard radio, the answer should match `color.primary` in Studio. If the agent reports a missing project or unknown brand, check which directory the server opened. In a workspace, point it at the app you’re working on.

## Give feedback on the running app

If your development build shows the Spin launcher, choose **Annotate page**, select the “8:00” text, and send this note to the Inbox:

> Tapping the time should select the screening. Right now I have to hit the circle. This happens at the box office, where we use a touchscreen.

Spin records the route, an element selector, the element’s position and size, and your comment. The agent gets that information through MCP, not a screenshot. Without the launcher, give the agent the route and the same note directly.

Now ask the agent to investigate before editing:

> Read the box office issue in Spin’s inbox. Find the markup for that time and check how it’s connected to the radio input. Look up the radio options in Spin. What would you change, and which other screens would it affect?

For a native radio input, the first thing to check is the label. If the time is just text beside the input, putting both inside a `label` makes the time tappable too. The [radio primitive](/components/radio) can also make the circle larger with `radio({ size: "lg" })`. Those changes solve different problems.

## Verify the fix

Once you agree on the scope, give the agent a way to tell when it’s done:

> Fix the box office screen only. Run our build and lint checks. In a browser, start with 6:00 selected and tap the text “8:00”. Check that 8:00 replaces 6:00 and the booking summary updates. Then use the arrow keys to choose 10:00. Tell me which checks you ran and leave the issue open for review.

Spin’s [build checks and lints](/docs/tooling/lints) can catch an unsupported size or a missing token. They can’t tell you whether tapping the time updates the booking. If your agent can’t drive a browser, run that part yourself. Once you’ve reviewed the fix, ask the agent to resolve the issue.

## Review a change that reaches other screens

The time is tappable now, but staff still have trouble seeing which screening is selected in dark mode. Before changing the brand, ask the agent to compare the box office with the customer’s booking page:

> Find the colors used by the selected time and its background on both screens. Do they come from the same tokens? Show me what else would change if we adjusted the selected color. Don’t edit anything yet.

If only the box office has the problem, keep the fix there. If both screens need a change, open [Studio for this project](/docs/getting-started/design-systems#open-your-project-in-studio) and ask for a proposal:

> Use `brand_draft` to try a more distinct primary color in dark mode. Keep the light value as it is. Don’t write the brand file.

Compare the selected time with the other choices. Check the text on a primary button too: a stronger dot can make that button harder to read. Reject the draft if the tradeoff isn’t worth it. To keep it, approve and save it in Studio, then rebuild and check both screens. The draft itself lives in memory; the saved change belongs to the brand, not just the box office.

## What can the agent change?

The MCP tools have different effects. If your client asks for permission to run a tool, check the action as well as the tool name.

| Tool | Reads | Changes |
| --- | --- | --- |
| `component` | Controls, variants, events, and examples | `copy` adds a component or primitive to the project. |
| `utility` | Style properties and token values by mode | Read-only. |
| `icon` | Glyphs in installed collections | Read-only. |
| `findings` | Lint results | `fix` edits a source file. |
| `issues` | Annotated feedback | Creates, resolves, or reopens issues in `.spin/issues.json`. |
| `brand_draft` | The brand being edited | Stages a proposal in Studio for your approval. |

Anything the agent edits directly in your project is not staged for approval. Studio’s approval step applies only to `brand_draft` proposals.

## Set up an existing project

If you skipped the integrations during setup, you can add them without running setup again.

### Install the skill

From the project directory, run:

```bash
npx spin skill install
```

The default location is `.agents/skills/spin/`. If your agent reads a different directory, use the [CLI’s skill directory option](/docs/tooling/cli). Run the command again to refresh the installed instructions and examples. It replaces the generated files, so keep your team’s own guidance separate.

### Connect an MCP client

If your client reads `.mcp.json`, merge the `spin` entry into its existing server list. If Studio already added an entry pointing to your local Spin executable, keep it.

```json title=".mcp.json"
{
  "mcpServers": {
    "spin": {
      "command": "npx",
      "args": ["spin", "mcp"]
    }
  }
}
```

For other clients, configure `npx spin mcp` as a standard input/output server. Let the client launch it from the project directory. If it starts elsewhere, use the absolute path to the installed `spin` executable and pass `mcp --root` followed by the project’s absolute path.
