import { matchBrace } from "@spinjs/components/runtime";
import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const STEMS = readdirSync(new URL("./examples/", import.meta.url))
  .filter((file) => file.endsWith(".spin"))
  .map((file) => file.slice(0, -".spin".length))
  .sort();

const triggerStyle = (html: string): string => {
  const at = html.indexOf("s.Trigger(row,");
  assert.ok(at !== -1, "example must bind s.Trigger per row");
  const brace = html.indexOf("{", at);
  assert.ok(brace !== -1, "trigger style config must open");
  const close = matchBrace(html, brace, html.length);
  assert.ok(close < html.length, "trigger style config must close");
  return html.slice(brace, close + 1);
};

test("every example binds the tabs root and list", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes("s.Root({"),
      `${stem} example must bind s.Root for the tabs`,
    );
    assert.ok(
      html.includes("s.List({"),
      `${stem} example must bind s.List for the tablist`,
    );
  }
});

test("every example binds triggers and panels per row", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes("s.Trigger(row,"),
      `${stem} example must bind s.Trigger for each row`,
    );
    assert.ok(
      html.includes("s.Content(row,"),
      `${stem} example must bind s.Content for each row`,
    );
  }
});

test("triggers style each state from declared variants, not machine.value", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      !html.includes("machine.value"),
      `${stem} example must not read machine.value for paint`,
    );
    const style = triggerStyle(html);
    assert.ok(
      style.includes("selected:"),
      `${stem} example must style the selected state via the selected variant`,
    );
    assert.ok(
      style.includes("notSelected:"),
      `${stem} example must style the unselected state via the notSelected variant`,
    );
    assert.ok(
      !style.includes("aria-[selected"),
      `${stem} example must not key styles off aria-selected utilities`,
    );
    assert.ok(
      !html.includes("<style>"),
      `${stem} example must not carry a style block`,
    );
  }
});

test("verticals declare their orientation", () => {
  for (const stem of [
    "vertical",
    "vertical-ghost",
    "vertical-icons",
    "vertical-underline",
    "vertical-with-icons",
  ]) {
    assert.ok(
      read(stem).includes('orientation: "vertical"'),
      `${stem} example must pass orientation vertical so the tablist announces it`,
    );
  }
});

test("icon specimens gate each icon to its row", () => {
  for (const stem of [
    "icon-above",
    "icon-only",
    "outline-with-icons",
    "stack-with-icons",
    "vertical-icons",
    "vertical-with-icons",
    "with-icons",
  ]) {
    const html = read(stem);
    assert.ok(
      html.includes("i-lucide-") && html.includes("show={row.value ==="),
      `${stem} example must render a per-row icon gated on the row value`,
    );
  }
});
