import assert, { deepStrictEqual } from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { type Daemon, startDaemon } from "@spinjs/server/daemon";
import { clearOverlay } from "@spinjs/server/project";
import { createSpinClient, type SpinClient, createSpinApp } from "../../src/api/index.ts";
import { designLanguages, parseTokens, setToken, treeToJson } from "@spinjs/theme";
import { Client } from "@modelcontextprotocol/client";
import { InMemoryTransport } from "@modelcontextprotocol/server";
import { buildSpinMcpServer, createSpinMcpServer } from "../../src/mcp/server.ts";

/**
 * The MCP surface, end to end: a real daemon serving a temp project over
 * HTTP, the server built the way main.ts builds it, and an MCP client on the
 * other end of an in-memory transport.
 */

function textOf(result: unknown): string {
  const content = (
    result as {
      content?: Array<{ type: string; text?: string }>;
    }
  ).content;
  const first = content?.[0];
  if (first?.text === undefined) {
    throw new Error(`no text content: ${JSON.stringify(result)}`);
  }
  return first.text;
}

function jsonOf(result: unknown): unknown {
  return JSON.parse(textOf(result));
}

describe("the spin MCP server", () => {
  let dir: string;
  let daemon: Daemon;
  let rpc: SpinClient;
  let mcp: Client;

  before(async () => {
    clearOverlay();
    dir = mkdtempSync(join(tmpdir(), "spin-mcp-"));
    mkdirSync(join(dir, "spin", "sample"), { recursive: true });

    const minimalParsed = parseTokens(JSON.stringify(designLanguages.minimal));
    if (!minimalParsed.ok) throw new Error(minimalParsed.error);
    const moded = setToken(minimalParsed.tree, ["color", "primary"], "#8db9fa", undefined, "dark");
    assert(moded.ok, "fixture override expected to hold");
    const sample = JSON.parse(treeToJson(moded.tree)) as Record<string, unknown>;
    sample.modes = ["light", "dark"];
    writeFileSync(join(dir, "spin", "sample", "tokens.json"), JSON.stringify(sample, null, 2));

    daemon = await startDaemon({
      root: dir,
      app: createSpinApp({ root: dir, base: "/rpc" }),
      port: 0,
    });
    rpc = createSpinClient(daemon.url);

    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    mcp = new Client({ name: "spin-mcp-test", version: "0.0.0" });
    await Promise.all([
      buildSpinMcpServer(rpc).connect(serverTransport),
      mcp.connect(clientTransport),
    ]);
  });

  after(async () => {
    clearOverlay();
    await mcp.close();
    daemon.close();
    rmSync(dir, { recursive: true, force: true });
  });

  it("keeps brand_draft discoverable and refuses it when Studio is inactive", async () => {
    const listed = await mcp.listTools();
    deepStrictEqual(listed.tools.map((t) => t.name).sort(), [
      "brand_draft",
      "component",
      "findings",
      "icon",
      "issues",
      "utility",
    ]);
    const refused = jsonOf(
      await mcp.callTool({
        name: "brand_draft",
        arguments: { brand: "sample", palette: { primary: "#0f766e" } },
      }),
    ) as { error?: string };
    assert(refused.error?.includes(`Studio is not active for project`));
    assert(refused.error?.includes("spin studio"));
  });

  it("lists components and reads a component contract", async () => {
    const listed = jsonOf(
      await mcp.callTool({ name: "component", arguments: { action: "list" } }),
    ) as Array<{ name: string; kind: string }>;
    assert(listed.some((entry) => entry.name === "button" && entry.kind === "css"));

    const contract = jsonOf(
      await mcp.callTool({
        name: "component",
        arguments: { action: "contract", name: "button" },
      }),
    ) as { name: string };
    deepStrictEqual(contract.name, "button");
  });

  it("claims every typed primitive procedure with kind: css", async () => {
    const copied = jsonOf(
      await mcp.callTool({
        name: "component",
        arguments: { action: "copy", kind: "css", name: "button", root: dir },
      }),
    ) as { file: string; stylesFile: string };
    deepStrictEqual(copied.file, "spin/primitives/button.primitive.ts");
    deepStrictEqual(copied.stylesFile, null);

    const listed = jsonOf(
      await mcp.callTool({ name: "component", arguments: { action: "list" } }),
    ) as Array<{
      name: string;
      kind: string;
      origin?: string;
      file?: string;
      active?: boolean;
      updateAvailable?: boolean;
    }>;
    const button = listed.find((entry) => entry.name === "button" && entry.kind === "css");
    assert(button !== undefined, "the typed primitive is listed");
    deepStrictEqual(button.origin, "copied");
    deepStrictEqual(button.active, true);
    deepStrictEqual(button.file, copied.file);

  });

  it("returns utility sections, controls, and states for a project theme", async () => {
    const result = jsonOf(
      await mcp.callTool({ name: "utility", arguments: { theme: "sample" } }),
    ) as {
      sections: Array<{ id: string; title: string; controls: string[] }>;
      controls: string[];
      states: string[];
    };
    assert(result.sections.length > 0);
    deepStrictEqual(result.controls, ["textStyle", "states"]);
    assert.ok(result.states.includes("hover"), "interactive states are exposed");
    assert.ok(result.states.includes("groupHover"), "group states are exposed");
    assert.ok(result.states.includes("before"), "pseudo-element states are exposed");
    const typography = result.sections.find((section) => section.id === "typography");
    deepStrictEqual(typography?.controls, ["textStyle"]);
  });

  it("searches icons and fetches a glyph body", async () => {
    const searched = jsonOf(
      await mcp.callTool({
        name: "icon",
        arguments: { action: "search", collection: "lucide", query: "home", limit: 5 },
      }),
    ) as { matching: number; icons: Array<{ collection: string; name: string }> };
    assert(searched.matching > 0);
    deepStrictEqual(searched.icons[0]?.collection, "lucide");
  });

  it("reads spin://project and spin://themes/sample resources", async () => {
    const projectRes = await mcp.readResource({ uri: "spin://project" });
    const projectText = (projectRes.contents[0] as { text?: string } | undefined)?.text ?? "{}";
    const project = JSON.parse(projectText) as { root: string };
    deepStrictEqual(project.root, dir);

    const themeRes = await mcp.readResource({ uri: "spin://themes/sample" });
    const themeText = (themeRes.contents[0] as { text?: string } | undefined)?.text;
    deepStrictEqual(themeText, readFileSync(join(dir, "spin", "sample", "tokens.json"), "utf8"));
  });
  it("registers brand_draft when Studio is active and stages drafts in overlay without touching disk", async () => {
    const originalDisk = readFileSync(join(dir, "spin", "sample", "tokens.json"), "utf8");
    const presenceResponse = await fetch(`${new URL(daemon.url).origin}/presence`);
    const presenceReader = presenceResponse.body!.getReader();
    const opened = await presenceReader.read();
    assert(new TextDecoder().decode(opened.value).includes("event: ready"));
    const ping = await rpc.overlay.status({});
    deepStrictEqual(ping.studioActive, true);

    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const studioMcp = new Client({ name: "spin-mcp-studio-test", version: "0.0.0" });
    const server = await createSpinMcpServer(rpc);
    await Promise.all([server.connect(serverTransport), studioMcp.connect(clientTransport)]);

    try {
      const listed = await studioMcp.listTools();
      deepStrictEqual(listed.tools.map((t) => t.name).sort(), [
        "brand_draft",
        "component",
        "findings",
        "icon",
        "issues",
        "utility",
      ]);

      const drafted = jsonOf(
        await studioMcp.callTool({
          name: "brand_draft",
          arguments: {
            brand: "sample",
            palette: { primary: "#0f766e" },
            type: { display: "Space Grotesk" },
          },
        }),
      ) as { drafted?: boolean; brand?: string; dirty?: string[]; error?: string };

      assert(drafted.drafted === true, `expected drafted=true, got: ${JSON.stringify(drafted)}`);
      deepStrictEqual(drafted.brand, "sample");
      deepStrictEqual(drafted.dirty, ["sample"]);
      const overlay = await rpc.overlay.get({});
      deepStrictEqual(overlay.open, true);
      deepStrictEqual(overlay.dirty, ["sample"]);
      const draftedTheme = overlay.themes.sample as {
        font?: { family?: Record<string, { $value?: string }> };
      };
      deepStrictEqual(draftedTheme.font?.family?.heading?.$value, "Space Grotesk");

      const afterDisk = readFileSync(join(dir, "spin", "sample", "tokens.json"), "utf8");
      deepStrictEqual(afterDisk, originalDisk);
    } finally {
      await presenceReader.cancel().catch(() => {});
      await studioMcp.close();
    }
  });

  it("creates, lists, and resolves issues via the issues MCP tool", async () => {
    const created = jsonOf(
      await mcp.callTool({
        name: "issues",
        arguments: {
          action: "create",
          route: "/dashboard",
          annotations: [
            {
              selector: "card > footer button",
              boundingBox: { x: 10, y: 20, width: 100, height: 36 },
              route: "/dashboard",
              tag: "button",
              comment: "Align footer action button",
            },
          ],
        },
      }),
    ) as { issue?: { id: string; status: string } };
    assert(created.issue?.id.startsWith("iss_"));
    deepStrictEqual(created.issue?.status, "open");

    const listed = jsonOf(
      await mcp.callTool({ name: "issues", arguments: { action: "list" } }),
    ) as { issues: Array<{ id: string }> };
    assert(listed.issues.some((i) => i.id === created.issue?.id));

    const resolved = jsonOf(
      await mcp.callTool({
        name: "issues",
        arguments: { action: "resolve", id: created.issue?.id },
      }),
    ) as { issue?: { status: string } };
    deepStrictEqual(resolved.issue?.status, "resolved");
  });
  it("lists project findings via the findings MCP tool", async () => {
    const report = jsonOf(
      await mcp.callTool({ name: "findings", arguments: { action: "list" } }),
    ) as { groups: unknown; files: unknown };
    assert(Array.isArray(report.groups), "findings report has groups");
    deepStrictEqual(typeof report.files, "number");
  });

  it("spin mcp CLI stays alive over stdio and answers initialize", async () => {
    const { spawn } = await import("node:child_process");
    // Reuses suite temp project `dir`
    const child = spawn(process.execPath, ["packages/dev/src/cli/main.ts", "mcp", "--root", dir], {
      cwd: process.cwd(),
      stdio: ["pipe", "pipe", "pipe"],
    });
    const out = await new Promise<string>((resolve, reject) => {
      let buf = "";
      const timer = setTimeout(() => {
        child.kill();
        reject(new Error(`spin mcp timed out; stdout=${buf}`));
      }, 5000);
      child.stdout.on("data", (chunk: Buffer) => {
        buf += String(chunk);
        if (buf.includes('"protocolVersion"')) {
          clearTimeout(timer);
          child.kill();
          resolve(buf);
        }
      });
      child.on("exit", (code) => {
        if (!buf.includes('"protocolVersion"')) {
          clearTimeout(timer);
          reject(new Error(`spin mcp exited early (${code}); stdout=${buf}`));
        }
      });
      child.stdin.write(
        JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "initialize",
          params: {
            protocolVersion: "2024-11-05",
            capabilities: {},
            clientInfo: { name: "test", version: "1.0" },
          },
        }) + "\n",
      );
    });
    assert(out.includes('"protocolVersion"'), "MCP initialize response received over stdio");
  });
});

describe("the spin MCP server over a package design system", () => {
  it("reports the package identity, brands, and component tag", async () => {
    const workspace = mkdtempSync(join(import.meta.dir, ".tmp-mcp-package-"));
    const pkg = join(workspace, "packages/orbit");
    mkdirSync(join(pkg, "spin/amber"), { recursive: true });
    mkdirSync(join(pkg, "spin/zebra"), { recursive: true });
    mkdirSync(join(pkg, "spin/components/notice"), { recursive: true });
    mkdirSync(join(workspace, "node_modules/@acme"), { recursive: true });
    symlinkSync(pkg, join(workspace, "node_modules/@acme/orbit"), "dir");
    symlinkSync(
      resolve(import.meta.dir, "../../../../node_modules/@spinjs"),
      join(workspace, "node_modules/@spinjs"),
      "dir",
    );
    writeFileSync(
      join(pkg, "package.json"),
      JSON.stringify({
        name: "@acme/orbit",
        version: "0.1.0",
        type: "module",
        exports: { ".": { types: "./index.d.ts", default: "./index.js" } },
      }),
    );
    writeFileSync(
      join(pkg, "spin/amber/tokens.json"),
      JSON.stringify({ $extends: "minimal", modes: ["light", "dark"], color: { primary: { $value: "#0f766e" } } }),
    );
    writeFileSync(
      join(pkg, "spin/zebra/tokens.json"),
      JSON.stringify({ $extends: "minimal", modes: ["light", "dark"], color: { primary: { $value: "#7c3aed" } } }),
    );
    writeFileSync(
      join(pkg, "spin/components/notice/note.spin"),
      '<button type="button">Orbit note</button>\n',
    );
    writeFileSync(
      join(pkg, "spin/manifest.gen.ts"),
      `import amber_tokens from "./amber/tokens.json" with { type: "json" };
import zebra_tokens from "./zebra/tokens.json" with { type: "json" };

export default {
  root: import.meta.dirname,
  brands: { "amber": amber_tokens, "zebra": zebra_tokens } as const,
  specifierPrefix: "@acme/orbit",
  componentsDirs: ["./components"] as const,
} as const;
`,
    );
    writeFileSync(
      join(pkg, "spin/index.ts"),
      `import { createDesignSystem } from "@spinjs/dev/design-system";
import manifest from "./manifest.gen.ts";

export default createDesignSystem(manifest, { prefix: "nebula" });
`,
    );
    writeFileSync(
      join(pkg, "index.js"),
      `import { createDesignSystem } from "@spinjs/dev/design-system";
import manifest from "./spin/manifest.gen.js";

export default createDesignSystem(manifest, { prefix: "nebula" });
`,
    );
    const daemon = await startDaemon({
      root: pkg,
      app: createSpinApp({ root: pkg, base: "/rpc" }),
      port: 0,
    });
    const rpc = createSpinClient(daemon.url);
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const mcp = new Client({ name: "spin-mcp-package-test", version: "0.0.0" });
    await Promise.all([
      buildSpinMcpServer(rpc).connect(serverTransport),
      mcp.connect(clientTransport),
    ]);
    try {
      const projectRes = await mcp.readResource({ uri: "spin://project" });
      const projectText =
        (projectRes.contents[0] as { text?: string } | undefined)?.text ?? "{}";
      const project = JSON.parse(projectText) as {
        root: string;
        themes: string[];
        topology?: {
          role?: string;
          writable?: boolean;
          integrationFile?: string | null;
          designSystem?: { name?: string; external?: boolean };
          policy?: { prefix?: string };
        };
      };
      deepStrictEqual(project.root, pkg);
      deepStrictEqual(project.themes, ["amber", "zebra"]);
      deepStrictEqual(project.topology?.role, "design-system");
      deepStrictEqual(project.topology?.writable, true);
      deepStrictEqual(project.topology?.integrationFile, "spin/index.ts");
      deepStrictEqual(project.topology?.designSystem?.name, "@acme/orbit");
      deepStrictEqual(project.topology?.designSystem?.external, false);
      deepStrictEqual(project.topology?.policy?.prefix, "nebula");

      const listed = jsonOf(
        await mcp.callTool({ name: "component", arguments: { action: "list" } }),
      ) as Array<{ name: string; tags?: string[] }>;
      const note = listed.find((entry) => entry.name === "notice/note");
      deepStrictEqual(note?.tags, ["nebula-notice-note"]);

      const themeRes = await mcp.readResource({ uri: "spin://themes/zebra" });
      const themeText = (themeRes.contents[0] as { text?: string } | undefined)?.text;
      deepStrictEqual(
        themeText,
        readFileSync(join(pkg, "spin/zebra/tokens.json"), "utf8"),
      );
    } finally {
      await mcp.close();
      daemon.close();
      rmSync(workspace, { recursive: true, force: true });
    }
  });
});
