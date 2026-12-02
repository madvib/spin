import { test } from "bun:test";
import { deepStrictEqual, ok } from "node:assert/strict";
import { classSitesOf, styleBagSitesOf } from "../src/class-sites.ts";

const BAG = `<button {...s.Trigger({
  base: "flex gap-2",
  hover: "bg-surface",
})}>Go</button>`;

test("style bag sites carry the class lists and their source offsets", () => {
  const sites = styleBagSitesOf("example.spin", BAG);
  deepStrictEqual(
    sites.map((site) => site.value),
    ["flex gap-2", "bg-surface"],
  );
  for (const site of sites) {
    ok(
      BAG.slice(site.range[0], site.range[1]) === site.value,
      "each range points at its own class-list text",
    );
    ok(site.kind === "bag", "bag sites are marked as bags");
  }
});

test("markup class attributes carry source offsets", () => {
  const code = `<div class="alpha beta"></div>`;
  const site = classSitesOf("example.spin", code)[0]!;
  ok(code.slice(site.range[0], site.range[1]) === "alpha beta", "range slices the class list");
  ok(site.column === 13, `column points at the value (got ${site.column})`);
});

test("conditional object keys are class sites", () => {
  const code = `s.Trigger({ base: "flex", open: { "text-primary": active } })`;
  const sites = styleBagSitesOf("example.spin", code);
  deepStrictEqual(
    sites.map((site) => site.value),
    ["flex", "text-primary"],
  );
});

test("one reader sees attributes and bags in source order", () => {
  const code = `<div class="one two">
  <button {...s.Trigger({ base: "three four" })}>Go</button>
</div>`;
  const sites = classSitesOf("example.tsx", code);
  deepStrictEqual(
    sites.map((site) => [site.kind, site.value]),
    [
      ["attribute", "one two"],
      ["bag", "three four"],
    ],
  );
  ok(
    sites[0]!.range[1] < sites[1]!.range[0],
    "sites are ordered by source offset",
  );
});
