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

test("every example configures the carousel as s", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(html.includes("const s = carousel({"), `${stem} must configure the component as s`);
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

const DOT_BASE =
  'cx(button({ tone: "bare" }), ui({ aspectRatio: 1, textStyle: "label", height: tokens.spacing[2], borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, transitionProperty: "all", transitionDuration: tokens.motion.duration.base, transitionTimingFunction: tokens.motion.easing.standard }))';

test("every dot keys its width on its current variant", () => {
  const withDots = STEMS.filter((stem) => read(stem).includes("s.Indicator(row"));
  assert.ok(withDots.length > 0, "a specimen renders indicator dots");
  for (const stem of withDots) {
    const html = read(stem);
    assert.ok(
      html.includes("focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) })"),
      `${stem} must ring a focused indicator`,
    );
    if (stem === "thumbnails") {
      assert.ok(
        html.includes(
          '${button({ tone: "bare" })} ${ui({ flexShrink: 0, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], color: tokens.color.text_muted',
        ) && html.includes("current: ui({ borderColor: tokens.color.primary })"),
        "thumbnails must paint its current tab through the current variant",
      );
      continue;
    }
    if (stem === "hero") {
      assert.ok(
        html.includes(
          'cx(button({ tone: "bare" }), ui({ aspectRatio: 1, textStyle: "label", height: tokens.spacing[2], borderRadius: tokens.radius.full, padding: 0, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface',
        ),
        "hero must keep its zero-padding dot base",
      );
    } else if (stem === "vertical") {
      assert.ok(
        html.includes(
          'cx(button({ tone: "bare" }), ui({ aspectRatio: 1, textStyle: "label", width: tokens.spacing[2], borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised,',
        ),
        "vertical must keep the dot's bare 8px base",
      );
    } else {
      assert.ok(html.includes(DOT_BASE), `${stem} must keep the dot's bare 8px base`);
    }
    const current =
      stem === "vertical"
        ? 'current: ui({ height: tokens.spacing[4], backgroundColor: tokens.color.primary, borderColor: "transparent" })'
        : 'current: ui({ width: tokens.spacing[4], backgroundColor: tokens.color.primary, borderColor: "transparent" })';
    assert.ok(
      html.includes(current),
      `${stem} must size and fill the current indicator via its current variant`,
    );
  }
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

test("controls keep their trigger focus rings and readout text in bags", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    const control =
      stem === "minimal"
        ? 'base: ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2], paddingTop: tokens.spacing[3] })'
        : 'base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], paddingTop: tokens.spacing[4] })';
    const width =
      stem === "cards" || stem === "hero" ? "maxWidth: tokens.breakpoint.sm" : "maxWidth: rem(32)";
    assert.ok(
      html.includes('position: "relative", marginInline: "auto", width: "full"') &&
        html.includes(width) &&
        html.includes("backgroundColor: tokens.color.surface_raised"),
      `${stem} must style Root`,
    );
    assert.ok(html.includes(control), `${stem} must style Control`);
    assert.ok(
      html.includes('base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 }))') &&
        html.includes("focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) })"),
      `${stem} must style its triggers and their focus rings in bags`,
    );
    if (html.includes("s.IndicatorGroup(")) {
      assert.ok(
        html.includes(
          'base: ui({ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", gap: tokens.spacing[1] })',
        ),
        `${stem} must style IndicatorGroup`,
      );
    }
    if (html.includes("s.ProgressText(")) {
      assert.ok(
        html.includes('base: ui({ textStyle: "caption", color: tokens.color.text_muted })'),
        `${stem} must style ProgressText`,
      );
    }
  }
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
