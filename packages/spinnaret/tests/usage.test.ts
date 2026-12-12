import { test } from "bun:test";
import { installNativeOxcParser } from "../src/node-parser.ts";

installNativeOxcParser();
import assert, { deepStrictEqual } from "node:assert/strict";
import {
  callSites,
  dynamicCalls,
  expandArg,
  fileLocals,
  fileScope,
  readValue,
  primitiveBindings,
  type Oxc,
} from "../src/usage.ts";
import { parseSync } from "oxc-parser";

const expr = (code: string): Oxc => {
  const ast = parseSync("t.ts", `const x = ${code};`) as unknown as Oxc;
  const program = ast.program as Oxc;
  const body = program.body as Oxc[];
  const decl = body[0]!.declarations as Oxc[];
  return decl[0]!.init as Oxc;
};

test("readValue covers all value helpers", () => {
  deepStrictEqual(readValue(expr(`tokens.color.primary`)), { token: "color.primary" });
  deepStrictEqual(readValue(expr(`pct(50)`)), { pct: 50 });
  deepStrictEqual(readValue(expr(`neg(tokens.spacing[4])`)), { neg: { token: "spacing.4" } });
  deepStrictEqual(readValue(expr(`translate(tokens.a.b, 0)`)), {
    translate: [{ token: "a.b" }, 0],
  });
  deepStrictEqual(readValue(expr(`side(tokens.border.width, "solid")`)), {
    side: [{ token: "border.width" }, "solid"],
  });
  deepStrictEqual(readValue(expr(`mul(tokens.spacing[4], -1)`)), {
    calc: ["mul", { token: "spacing.4" }, -1],
  });
  deepStrictEqual(readValue(expr(`text("›")`)), { text: "›" });
  deepStrictEqual(readValue(expr(`scale(1, 0.5)`)), { scaleFn: [1, 0.5] });
  deepStrictEqual(readValue(expr(`v("--x", "transparent")`)), {
    varRef: "--x",
    fallback: "transparent",
  });
  deepStrictEqual(readValue(expr(`em(-0.125)`)), { em: -0.125 });
  deepStrictEqual(readValue(expr(`flex(1, 1, "auto")`)), { flexTriple: [1, 1, "auto"] });
});

test("readValue reads arrays, string keys, and nested helpers", () => {
  deepStrictEqual(readValue(expr(`[pct(300), pct(100)]`)), [{ pct: 300 }, { pct: 100 }]);
  deepStrictEqual(readValue(expr(`{ "tbody > tr": { display: "none" } }`)), {
    "tbody > tr": { display: "none" },
  });
  deepStrictEqual(readValue(expr(`linearGradient("to right", [tokens.color.primary, 0])`)), {
    gradient: { angle: "to right", stops: [[{ token: "color.primary" }, 0]] },
  });
});

test("readValue resolves same-file consts and spreads", () => {
  const ast = parseSync(
    "t.ts",
    `const shared = { display: "block" }; const x = { ...shared, color: tokens.color.text };`,
  ) as unknown as Oxc;
  const program = ast.program as Oxc;
  const body = (program.body as Oxc[]).map((d) => (d.declarations as Oxc[])[0]!.init as Oxc);
  const scope = new Map<string, Oxc>([["shared", body[0]!]]);
  deepStrictEqual(readValue(body[1]!, scope), { display: "block", color: { token: "color.text" } });
});

test("readValue folds templates and string concat over consts", () => {
  const ast = parseSync(
    "t.ts",
    "const IS = ':is(button)'; const x = `${IS}:hover`;\nconst y = IS + ':focus';",
  ) as unknown as Oxc;
  const decls = (ast.program as Oxc).body as Oxc[];
  const scope = new Map<string, Oxc>([["IS", (decls[0]!.declarations as Oxc[])[0]!.init as Oxc]]);
  const x = (decls[1]!.declarations as Oxc[])[0]!.init as Oxc;
  const y = (decls[2]!.declarations as Oxc[])[0]!.init as Oxc;
  deepStrictEqual(readValue(x, scope), ":is(button):hover");
  deepStrictEqual(readValue(y, scope), ":is(button):focus");
  assert.equal(readValue(expr("`${unknown}:hover`")), null);
  assert.equal(readValue(expr("`prefix${fn()}`")), null);
});

test("readValue bails on dynamic shapes", () => {
  assert.equal(readValue(expr(`tokens[someVar]`)), null);
  assert.equal(readValue(expr(`unknown(1)`)), null);
  assert.equal(readValue(expr(`{ [computed]: 1 }`)), null);
  assert.equal(readValue(expr(`fn()`)), null);
  assert.equal(readValue(expr(`t("color.primary")`)), null);
});

test("fileScope sees exported consts", () => {
  const scope = fileScope(`export const shared = { display: "block" };`);
  assert.ok(scope.has("shared"));
});

test("dynamicCalls names unreadable arguments with lines", () => {
  const calls = dynamicCalls(
    `badge({ tone: "primary" });\nbox();\nbadge({ tone: toneFor[x] });\nbadge(opts);`,
    ["badge", "box"],
  );
  deepStrictEqual(calls, [{ fn: "badge", callee: "badge", line: 4 }]);
  deepStrictEqual(callSites(`badge({ tone: toneFor[x] });`, ["badge"]), [
    { fn: "badge", arg: { tone: { dynamic: true } } },
  ]);
});

test("primitiveBindings pairs export names with primitive names", () => {
  const bindings = primitiveBindings(
    `export const orderRow = definePrimitive("orders-row", {});\nconst card = defineSlotPrimitive("card", {});`,
  );
  deepStrictEqual(
    [...bindings],
    [
      ["orderRow", "orders-row"],
      ["card", "card"],
    ],
  );
});

test("fileLocals separates shadows from import aliases", () => {
  const { locals, aliases } = fileLocals(
    `import { orderRow, badge as b } from "./r.ts";\nimport def from "./x.ts";\nconst x = 1;\nfunction field() { return 1; }\nclass badge {}`,
  );
  deepStrictEqual([...locals].sort(), ["badge", "def", "field", "x"]);
  deepStrictEqual(
    [...aliases],
    [
      ["orderRow", { name: "orderRow", source: "./r.ts" }],
      ["b", { name: "badge", source: "./r.ts" }],
    ],
  );
});

test("callSites resolves bindings and aliases, skips shadows", () => {
  const resolve = {
    files: ["src/app.ts", "row.primitive.ts"],
    bindings: new Map([["row.primitive.ts", new Map([["orderRow", "orders-row"]])]]),
    file: "src/app.ts",
    locals: new Set(["field"]),
    aliases: new Map([["b", { name: "badge", source: "./badge.primitive.ts" }]]),
    sources: new Set<string>(),
  };
  const sites = callSites(
    `orderRow({ a: "1" });\nfield({ a: "1" });\nb({ tone: "primary" });`,
    ["orders-row", "field", "badge"],
    resolve,
  );
  deepStrictEqual(sites, [
    { fn: "orders-row", arg: { a: "1" } },
    { fn: "badge", arg: { tone: "primary" } },
  ]);
  deepStrictEqual(dynamicCalls(`orderRow(opts);`, ["orders-row"], resolve), [
    { fn: "orders-row", callee: "orderRow", line: 1 },
  ]);
});

test("resolved matches stay within the requested primitives", () => {
  const resolve = {
    files: ["src/app.ts"],
    bindings: new Map([["src/app.ts", new Map([["badge", "badge"]])]]),
    file: "src/app.ts",
    locals: new Set<string>(),
    aliases: new Map<string, { name: string; source: string }>(),
    sources: new Set<string>(),
  };
  deepStrictEqual(callSites(`badge({ tone: "primary" });`, ["stat"], resolve), []);
});

test("same binding from two modules resolves per importer", () => {
  const files = ["lib/panel.primitive.ts", "spin/panel.primitive.ts", "src/a.ts", "src/b.ts"];
  const bindings = new Map([
    ["lib/panel.primitive.ts", new Map([["panel", "panel"]])],
    ["spin/panel.primitive.ts", new Map([["panel", "board"]])],
  ]);
  const libUser = {
    files,
    bindings,
    file: "src/a.ts",
    locals: new Set<string>(),
    aliases: new Map([["panel", { name: "panel", source: "../lib/panel.primitive.ts" }]]),
    sources: new Set<string>(),
  };
  const boardUser = {
    files,
    bindings,
    file: "src/b.ts",
    locals: new Set<string>(),
    aliases: new Map([["panel", { name: "panel", source: "../spin/panel.primitive.ts" }]]),
    sources: new Set<string>(),
  };
  deepStrictEqual(callSites(`panel({ tone: "primary" });`, ["panel", "board"], libUser), [
    { fn: "panel", arg: { tone: "primary" } },
  ]);
  deepStrictEqual(callSites(`panel({ tone: "primary" });`, ["panel", "board"], boardUser), [
    { fn: "board", arg: { tone: "primary" } },
  ]);
});

test("callSites finds selections inside JSX when parsed as tsx", () => {
  const src = `import { badge } from "./x.ts";\nexport const A = () => <span className={badge({ tone: "primary" })}>x</span>;`;
  deepStrictEqual(callSites(src, ["badge"], undefined, "a.tsx"), [
    { fn: "badge", arg: { tone: "primary" } },
  ]);
});

test("callSites ignores method calls that share a primitive's name", () => {
  const src = 'const parts = ["a", "b"];\nconst s = parts.join(", ");\n';
  deepStrictEqual(callSites(src, ["join"]), []);
  deepStrictEqual(dynamicCalls(src, ["join"]), []);
});

test("readValue expands ternaries with static branches", () => {
  deepStrictEqual(readValue(expr(`c ? "a" : "b"`)), { oneOf: ["a", "b"] });
  deepStrictEqual(readValue(expr(`c ? (d ? "a" : "b") : "c"`)), { oneOf: ["a", "b", "c"] });
});

test("readValue drops absent ternary branches", () => {
  deepStrictEqual(readValue(expr(`c ? "a" : undefined`)), "a");
  deepStrictEqual(readValue(expr(`c ? null : undefined`)), { absent: true });
});

test("readValue poisons ternaries with dynamic branches", () => {
  deepStrictEqual(readValue(expr(`c ? missing : "b"`)), null);
});

test("readValue evaluates static logic and poisons dynamic operands", () => {
  deepStrictEqual(readValue(expr(`false && "a"`)), { absent: true });
  deepStrictEqual(readValue(expr(`"x" && "a"`)), "a");
  deepStrictEqual(readValue(expr(`missing && "a"`)), null);
  deepStrictEqual(readValue(expr(`"a" || "b"`)), "a");
  deepStrictEqual(readValue(expr(`"" || "b"`)), "b");
  deepStrictEqual(readValue(expr(`"a" || missing`)), "a");
  deepStrictEqual(readValue(expr(`missing || "b"`)), null);
  deepStrictEqual(readValue(expr(`undefined ?? "b"`)), "b");
  deepStrictEqual(readValue(expr(`"" ?? "b"`)), "");
  deepStrictEqual(readValue(expr(`missing ?? "b"`)), null);
});

test("readValue unwraps assertions and reads nullish literals", () => {
  deepStrictEqual(readValue(expr(`"a" as Tone`)), "a");
  deepStrictEqual(readValue(expr(`"a" satisfies Tone`)), "a");
  deepStrictEqual(readValue(expr(`null`)), { absent: true });
  deepStrictEqual(readValue(expr(`undefined`)), { absent: true });
});

test("readValue marks dynamic properties and drops absent ones", () => {
  deepStrictEqual(readValue(expr(`{ tone: missing, size: "lg" }`)), {
    tone: { dynamic: true },
    size: "lg",
  });
  deepStrictEqual(readValue(expr(`{ tone: undefined, size: "lg" }`)), { size: "lg" });
  deepStrictEqual(readValue(expr(`{ ...undefined, size: "lg" }`)), { size: "lg" });
});

test("callSites expands whole-argument ternaries and skips absent ones", () => {
  deepStrictEqual(callSites(`badge(c ? { tone: "a" } : { tone: "b" });`, ["badge"]), [
    { fn: "badge", arg: { tone: "a" } },
    { fn: "badge", arg: { tone: "b" } },
  ]);
  deepStrictEqual(callSites(`badge(c ? undefined : undefined);`, ["badge"]), []);
});

test("expandArg fans out markers and reports dynamic paths", () => {
  deepStrictEqual(expandArg({ tone: { oneOf: ["a", "b"] }, size: "lg" }), {
    outcomes: [
      { tone: "a", size: "lg" },
      { tone: "b", size: "lg" },
    ],
    dynamic: [],
    bare: [],
  });
  deepStrictEqual(expandArg({ tone: { dynamic: true }, size: "lg" }), {
    outcomes: [{ size: "lg" }],
    dynamic: ["tone"],
    bare: [],
  });
  deepStrictEqual(expandArg({ states: { hover: { display: { dynamic: true }, color: "red" } } }), {
    outcomes: [{ states: { hover: { color: "red" } } }],
    dynamic: ["states.hover.display"],
    bare: [],
  });
  deepStrictEqual(expandArg({ gap: { base: { oneOf: [1, 2] } } }), {
    outcomes: [{ gap: { base: 1 } }, { gap: { base: 2 } }],
    dynamic: [],
    bare: [],
  });
  deepStrictEqual(expandArg({ tone: { oneOf: ["a", "a"] } }), {
    outcomes: [{ tone: "a" }],
    dynamic: [],
    bare: [],
  });
});
