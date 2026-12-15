const imports = `import { ui } from "@spinjs/runtime";
import { button, field } from "acme-ui/primitives";
import { tokens } from "acme-ui/tokens";`;
const fruits = `const fruits = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
  { value: "cherry", label: "Cherry" },
];`;
const entry = `import "acme-ui/styles.css";`;
const componentsEntry = `import "acme-ui/components";`;
const vanillaForm = `const form = document.createElement("form");
form.className = ui({ display: "grid", gap: tokens.spacing[4], padding: tokens.spacing[6] });

const heading = document.createElement("h1");
heading.textContent = "Delivery details";

const orderLabel = document.createElement("label");
orderLabel.htmlFor = "order";
orderLabel.textContent = "Order name";

const order = document.createElement("input");
order.id = "order";
order.className = field();
order.value = "Weekly box";

form.append(heading, orderLabel, order);`;
const resetButton = `const reset = document.createElement("button");
reset.type = "reset";
reset.className = button({ tone: "primary" });
reset.textContent = "Reset name";

form.append(reset);
document.querySelector("#app")!.append(form);`;
const reactForm = `    <form className={ui({ display: "grid", gap: tokens.spacing[4], padding: tokens.spacing[6] })}>
      <h1>Delivery details</h1>
      <label htmlFor="order">Order name</label>
      <input id="order" className={field()} defaultValue="Weekly box" />`;
const reactReset = `      <button type="reset" className={button({ tone: "primary" })}>Reset name</button>
    </form>
  );
}`;

export const GETTING_STARTED_SNIPPETS = {
  setup: `mkdir my-app
cd my-app
mkdir src
npm init -y
npm pkg set type=module scripts.dev=vite "scripts.build=vite build"
npm install -D vite@8 typescript`,
  install: `npm install -D @spinjs/dev
npm install @spinjs/runtime`,
  initAcme: `npx spin init --yes --name acme --prefix acme --bundler vite --linter none`,
  entry,
  componentsEntry,
  vanillaHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Fruit delivery</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>`,
  vanillaScreen: `${entry}
${imports}

${vanillaForm}
${resetButton}`,
  vanillaSelectScreen: `${entry}
${componentsEntry}
${imports}

${fruits}

${vanillaForm}
const select = document.createElement("acme-select-basic");
select.id = "fruit";

const pick = document.createElement("p");
pick.id = "pick";
pick.textContent = "Current pick: Apple.";

form.append(select, pick);
${resetButton}

Object.assign(select, { items: fruits, value: ["apple"] });
select.addEventListener("value-change", (event) => {
  const { value } = (event as CustomEvent<{ value: string[] }>).detail;
  const current = fruits.find((fruit) => fruit.value === value[0]);
  document.querySelector("#pick")!.textContent = current
    ? \`Current pick: \${current.label}.\`
    : "Nothing picked yet.";
});`,
  reactEntry: `import { createRoot } from "react-dom/client";
${entry}
import App from "./App.tsx";

createRoot(document.getElementById("root")!).render(<App />);`,
  reactScreen: `${imports}

export default function App() {
  return (
${reactForm}
${reactReset}`,
  selectScreen: `import { useState } from "react";
${imports}

${fruits}

export default function App() {
  const [value, setValue] = useState<string[]>(["apple"]);
  const current = fruits.find((fruit) => fruit.value === value[0]);

  return (
${reactForm}
      <acme-select-basic
        items={fruits}
        value={value}
        onvalue-change={(event) => setValue(event.detail.value)}
      />
      <p>{current ? \`Current pick: \${current.label}.\` : "Nothing picked yet."}</p>
${reactReset}`,
  selectCopy: `npx spin component copy select basic`,
  skillInstall: `npx spin skill install`,
  mcpJson: `{
  "mcpServers": {
    "spin": { "command": "npx", "args": ["spin", "mcp"] }
  }
}`,
  agentPrompt: `Set up Spin in this project:
1. Install @spinjs/dev as a dev dependency and @spinjs/runtime as a dependency.
2. Run \`spin init\` (directory layout, my existing bundler) and keep its generated files.
3. Import my brand stylesheet once in the entry file (e.g. "acme-ui/styles.css" — use the prefix init chose).
4. Style with ui() and primitives from my brand package (e.g. acme-ui/primitives and acme-ui/tokens). No raw CSS, no hardcoded hex values, no class-name assembly.
5. Verify with the production build and fix any Spin errors it reports.`,
  dev: `npm run dev`,
  build: `npm run build`,
  studioServe: `npx spin studio`,
  vite: `import { spin } from "@spinjs/dev/plugin";

export default {
  plugins: [spin.vite()],
};`,
  baseIntegration: `import spin from "@spinjs/dev/design-system";

export default spin({ brand: "minimal" });`,
  rollup: `import { spin } from "@spinjs/dev/plugin";

export default {
  plugins: [spin.rollup()],
};`,
  rspack: `import { defineConfig } from "@rspack/cli";
import { spin } from "@spinjs/dev/plugin";

export default defineConfig({
  plugins: [spin.rspack()],
});`,
  webpack: `import { spin } from "@spinjs/dev/plugin";

export default {
  plugins: [spin.webpack()],
};`,
  rolldown: `import { defineConfig } from "rolldown";
import { spin } from "@spinjs/dev/plugin";

export default defineConfig({
  plugins: [spin.rolldown()],
});`,
  esbuild: `import { spin } from "@spinjs/dev/plugin";

export const plugins = [spin.esbuild()];`,
  bun: `import { spin } from "@spinjs/dev/plugin";

export const plugins = [spin.bun()];`,
  viteOptions: `import { spin } from "@spinjs/dev/plugin";

export default {
  plugins: [spin.vite({ studio: false })],
};`,
} as const;
