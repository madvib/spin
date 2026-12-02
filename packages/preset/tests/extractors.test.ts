import { test } from "bun:test";
import assert from "node:assert/strict";
import { classObjectExtractor, partStyleExtractor } from "../src/extractors.ts";
import { DOMAIN_ARG_KEYS, spreadStyleEntries } from "@spinjs/components/runtime/syntax/classes";


function extractClasses(code: string): string[] {
  const result = classObjectExtractor.extract!({
    code,
    original: code,
    extracted: new Set<string>(),
  });
  if (result instanceof Set) return [...result];
  if (Array.isArray(result)) return result;
  return [];
}

test("classObjectExtractor emits the keys of a class object", () => {
  const tokens = extractClasses(
    `<div class={["bg-surface", { "bg-primary": slider.state === "open" }]}></div>`,
  );
  assert(tokens.includes("bg-primary"), "the object's key must be emitted");
});

test("classObjectExtractor leaves a value's string alone", () => {
  const tokens = extractClasses(
    `<div class={[{ "bg-primary": a ? "p-1" : "p-2" }]}></div>`,
  );
  assert(!tokens.includes("p-1"), "a ternary's arm is a value, not a class");
  assert(!tokens.includes("p-2"), "a ternary's arm is a value, not a class");
});

test("classObjectExtractor leaves a static class attribute alone", () => {
  const tokens = extractClasses(`<div class="bg-surface p-2"></div>`);
  assert(
    !tokens.includes("bg-surface"),
    "a static class is uno's own business",
  );
});

function extractPartStyles(code: string): string[] {
  const result = partStyleExtractor.extract!({
    code,
    original: code,
    extracted: new Set<string>(),
  });
  if (result instanceof Set) return [...result];
  if (Array.isArray(result)) return result;
  return [];
}

test("partStyleExtractor emits utilities, ClassInput keys, and expanded variant groups from part spreads", () => {
  const tokens = extractPartStyles(`
    <div {...s.Trigger({ base: "flex hover:(bg-surface border)", open: "bg-surface-raised" })}>
      <div {...s.Item(row, { base: ["px-2", { "text-semantic-error border-strong": row.value === "logout" }] })}></div>
      <span {...s.Thumb({ needle: true })}></span>
      <span {...s.ChannelInput({ channel: "hex" })}></span>
    </div>
  `);
  for (const expected of [
    "flex",
    "hover:bg-surface",
    "hover:border",
    "bg-surface-raised",
    "px-2",
    "text-semantic-error",
    "border-strong",
  ]) {
    assert(tokens.includes(expected), `expected token ${expected} in ${JSON.stringify(tokens)}`);
  }
  assert(!tokens.includes("logout"), "comparand inside ClassInput value must not extract");
  assert(!tokens.includes("hex"), "domain arg literal must not extract");
});

test("the shared domain-arg set disambiguates single-argument part bags for both readers", () => {
  const marker = "domain-marker";
  for (const key of DOMAIN_ARG_KEYS) {
    const call = `s.Part({ ${key}: "${marker}" })`;
    assert.deepStrictEqual(spreadStyleEntries(call), [], `${key} is a domain arg`);
    assert.deepStrictEqual(
      extractPartStyles(`<div {...${call}}></div>`),
      [],
      `${key} is a domain arg`,
    );
  }
  const control = `s.Part({ open: "${marker}" })`;
  assert.deepStrictEqual(spreadStyleEntries(control).map((entry) => entry.key), ["open"]);
  assert.deepStrictEqual(extractPartStyles(`<div {...${control}}></div>`), [marker]);
});
