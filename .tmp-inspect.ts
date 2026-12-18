import { readdirSync } from "node:fs";
import { join } from "node:path";
const root = "packages/runtime/src";
const files = readdirSync(root, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .flatMap((d) => readdirSync(join(root, d.name)).filter((f) => f.endsWith(".machine.ts")).map((f) => join(root, d.name, f)));
for (const file of files) {
  const mod = await import("./" + file);
  const def = (mod as any).def;
  if (def) {
    console.log(JSON.stringify({ file, name: def.name, parts: Object.keys(def.parts ?? {}), slots: Object.keys(def.slots ?? {}), events: Object.keys(def.events ?? {}), commands: Object.keys(def.commands ?? {}), readers: Object.keys(def.readers ?? {}) }));
  } else {
    console.log(JSON.stringify({ file, name: null, exports: Object.keys(mod) }));
  }
}
