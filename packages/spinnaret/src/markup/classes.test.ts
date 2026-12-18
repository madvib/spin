import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { classTokens } from "./classes.ts";
import { parse } from "./parse.ts";

test("the class tokens of a static class attribute", () => {
  const ir = parse(`<div class="bg-surface p-2"></div>`);
  deepStrictEqual(classTokens(ir), ["bg-surface", "p-2"]);
});

test("the class tokens of an expression come from its literals", () => {
  const ir = parse(
    `<div class={"bg-surface" + (slider.dragging ? " scale-110" : "")}></div>`,
  );
  deepStrictEqual(classTokens(ir), ["bg-surface", "scale-110"]);
});

test("the class tokens of a nested node", () => {
  const ir = parse(`<div><span class="p-1"></span></div>`);
  deepStrictEqual(classTokens(ir), ["p-1"]);
});

test("a text expression is content, not a class", () => {
  const ir = parse(`<span>{getChannelValue("hue")}</span>`);
  deepStrictEqual(classTokens(ir), []);
});

test("a class object's tokens are its keys, not its values' literals", () => {
  const ir = parse(
    `<div class={{ "bg-surface": true, "text-primary": slider.state === "focus" }}></div>`,
  );
  deepStrictEqual(classTokens(ir), ["bg-surface", "text-primary"]);
});

test("a class list's tokens are its strings and its objects' keys", () => {
  const ir = parse(
    `<button class={["p-72", { "rounded-md": true }]}>Go</button>`,
  );
  deepStrictEqual(classTokens(ir), ["p-72", "rounded-md"]);
});

test("a class list's conditional arms contribute their string literals", () => {
  const ir = parse(
    `<button class={["flex", active && "bg-primary", disabled ? "opacity-50" : "opacity-25"]}>Go</button>`,
  );
  deepStrictEqual(classTokens(ir), [
    "flex",
    "bg-primary",
    "opacity-50",
    "opacity-25",
  ]);
});

test("a class list's conditions do not contribute comparison literals", () => {
  const ir = parse(
    `<button class={[mode === "disabled" && "opacity-50", active ? "bg-primary" : "bg-surface"]}>Go</button>`,
  );
  deepStrictEqual(classTokens(ir), ["opacity-50", "bg-primary", "bg-surface"]);
});

test("conditional object arms contribute keys, not comparison literals", () => {
  const ir = parse(
    `<button class={[active && { "bg-primary": mode === "x" }, !active ? { "bg-surface": mode === "y" } : ""]}>Go</button>`,
  );
  deepStrictEqual(classTokens(ir), ["bg-primary", "bg-surface"]);
});

test("template class arms omit interpolation holes", () => {
  const ir = parse(
    "<button class={[`flex ${tone}`, `p-4 ${active ? \"m-2\" : \"\"}`]}>Go</button>",
  );
  deepStrictEqual(classTokens(ir), ["flex", "p-4"]);
});

test("nested templates in class expressions contribute only static template text", () => {
  const direct = parse(
    "<button class={`flex ${active ? `plain` : \"\"} text-primary`}>Go</button>",
  );
  deepStrictEqual(classTokens(direct), ["flex", "text-primary"]);
  const list = parse(
    "<button class={[`flex ${active ? `plain` : \"\"} text-primary`, \"p-2\"]}>Go</button>",
  );
  deepStrictEqual(classTokens(list), ["flex", "text-primary", "p-2"]);
});

test("part spread style configs extract base, variant values, and ClassInput keys without domain args", () => {
  const ir = parse(`
    <div {...s.Root({ base: "relative w-64", open: "hover:(bg-surface border)" })}>
      <button {...s.Trigger({ base: "button-bare flex", disabled: "opacity-50" })}>Go</button>
      <span {...s.Thumb({ needle: true }, { base: "w-[2px]" })}></span>
      <span {...s.Thumb({ needle: true })}></span>
      <button {...s.ClearTrigger("Clear signature", { base: "button-ghost" })}></button>
      <div {...s.Item(row, { base: ["flex px-2", { "text-semantic-error": row.value === "logout" }], highlighted: "bg-surface" })}></div>
    </div>
  `);
  deepStrictEqual(classTokens(ir), [
    "relative",
    "w-64",
    "hover:bg-surface",
    "hover:border",
    "button-bare",
    "flex",
    "opacity-50",
    "w-[2px]",
    "button-ghost",
    "flex",
    "px-2",
    "text-semantic-error",
    "bg-surface",
  ]);
});
