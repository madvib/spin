import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const STEMS = readdirSync(new URL("./examples/", import.meta.url))
  .filter((file) => file.endsWith(".spin"))
  .map((file) => file.slice(0, -".spin".length))
  .sort();

const HORIZONTAL = STEMS.filter((stem) => stem !== "vertical");
const AUTOPLAY = ["autoplay", "cards", "infinite", "testimonials", "thumbnails", "vertical"];

test("every example configures the carousel as car", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(html.includes("const car = carousel({"), `${stem} must configure the component as s`);
  }
});

test("every track promises the drag its cursor shows", () => {
  const draggable = STEMS.filter((stem) => read(stem).includes('cursor: "grab"'));
  assert.ok(draggable.length > 0, "a specimen shows a grab cursor");
  for (const stem of draggable) {
    assert.ok(
      read(stem).includes("allowMouseDrag: true"),
      `${stem} shows a grab cursor, so it must enable the drag action that honors it`,
    );
  }
});

test("the cards specimen pages two slides at a time", () => {
  const html = read("cards");
  assert.ok(html.includes("slidesPerPage: 2"), "cards must ask for two slides per page");
  assert.ok(
    html.includes("width: div(sub(pct(100), rem(0.5)), 2)"),
    "cards must size each slide to half the track minus the gap in the item bag",
  );
});

test("horizontal tracks carry snap, drag and in-view utilities in bags", () => {
  for (const stem of HORIZONTAL) {
    const html = read(stem);
    assert.ok(
      html.includes('cursor: "grab", userSelect: "none"') &&
        html.includes(
          'dragging: ui({ cursor: "grabbing", scrollSnapType: "none" })',
        ),
      `${stem} must keep its track and drag utilities on ItemGroup`,
    );
    if (stem !== "cards") {
      assert.ok(
        html.includes(
          'base: ui({ width: "full", flexShrink: 0, minWidth: 0, scrollSnapAlign: "start"',
        ),
        `${stem} must keep slide width on Item`,
      );
    }
    assert.ok(
      html.includes("inView: ui({ opacity: 1 })"),
      `${stem} must keep slide visibility on Item`,
    );
  }
});

test("the vertical track keeps its vertical utilities in the vertical variant", () => {
  const html = read("vertical");
  assert.ok(html.includes('orientation: "vertical"'));
  assert.ok(
    html.includes('base: ui({ display: "flex", userSelect: "none" })') &&
      html.includes(
        'vertical: ui({ flexDirection: "column", height: tokens.spacing[40], scrollSnapType: "y mandatory", overflowY: "auto", scrollBehavior: "smooth" })',
      ) &&
      html.includes('dragging: ui({ scrollSnapType: "none" })'),
    "the vertical track must keep column snap in its vertical variant",
  );
  assert.ok(
    html.includes(
      'base: ui({ height: "full", width: "full", flexShrink: 0, minWidth: 0, scrollSnapAlign: "start"',
    ) && html.includes("inView: ui({ opacity: 1 })"),
    "vertical slides must keep their height and visibility on Item",
  );
});

test("autoplay examples keep progress and play state in their bags", () => {
  const progress =
    'base: ui({ marginTop: tokens.spacing[2], height: tokens.spacing[1], overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_raised, opacity: 0, transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.standard, pointerEvents: "none" })';
  const fill =
    'base: ui({ height: "full", width: "full", borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary, transformOrigin: "left", scale: scale(0, 1), transitionProperty: ["transform", "translate", "scale", "rotate"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.standard })';
  for (const stem of AUTOPLAY) {
    const html = read(stem);
    assert.ok(
      html.includes(progress) && html.includes("playing: ui({ opacity: 1 })"),
      `${stem} must reveal autoplay progress through its playing variant`,
    );
    assert.ok(
      html.includes(fill) && html.includes("playing: ui({ scale: scale(1, 1) })"),
      `${stem} must fill autoplay progress through its playing variant`,
    );
    assert.ok(
      html.includes("playing: ui({ color: tokens.color.primary })") &&
        html.includes("focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) })"),
      `${stem} must paint the autoplay trigger's playing and focus states`,
    );
  }
});
