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
const STYLE_OPEN = "<" + "style";
const APPLY = "@" + "apply";
const CLASS_ATTR = new RegExp("\\s" + "class" + "=");

test("every example styles parts through noun-first bags", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes("const s = carousel({"),
      `${stem} must configure the component as s`,
    );
    assert.ok(!html.includes("const machine"), `${stem} must not use a stale alias`);
    assert.ok(!html.includes(STYLE_OPEN), `${stem} must carry no stylesheet block`);
    assert.ok(!html.includes(APPLY), `${stem} must carry no stylesheet directive`);
    assert.ok(
      !/get[A-Z]\w*Props\s*\(/.test(html),
      `${stem} must use noun-first part calls`,
    );
    assert.ok(
      !/data-(?:part|state|focus|inview|current|playing|disabled|orientation|readonly|draggable|auto-size|snap)/.test(html),
      `${stem} must not style data attributes`,
    );
    for (const tag of html.match(/<[a-z][^>]*>/g) ?? []) {
      assert.ok(
        !tag.includes("{...s.") || !CLASS_ATTR.test(tag),
        `${stem} keeps part styling in the bag: ${tag.slice(0, 80)}`,
      );
    }
  }
});


test("every track promises the drag its cursor shows", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    if (!html.includes("cursor-grab")) continue;
    assert.ok(
      html.includes("allowMouseDrag: true"),
      `${stem} shows a grab cursor, so it must enable the drag action that honors it`,
    );
  }
});

test("every calc width spaces its operators", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    for (const match of html.matchAll(/calc\(([^)]*)\)/g)) {
      const expr = match[1] ?? "";
      assert.ok(
        !/[0-9%a-z)][-+][0-9%a-z(]/i.test(expr.replace(/_/g, " ")),
        `${stem} carries a calc the browser drops: ${expr}`,
      );
    }
  }
});

test("the cards specimen pages two slides at a time", () => {
  const html = read("cards");
  assert.ok(
    html.includes("slidesPerPage: 2"),
    "cards must ask for two slides per page",
  );
  assert.ok(
    html.includes(
      'base: "w-[calc((100%_-_0.5rem)/2)] shrink-0 min-w-0 snap-start transition-opacity duration-base ease-standard opacity-50"',
    ),
    "cards must size each slide to half the track minus the gap in the item bag",
  );
});

const DOT_BASE =
  'base: "bare h-2 w-2 rounded-full border bg-surface-raised transition-all duration-base ease-standard"';

test("every dot keys its width on its current variant", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    if (!html.includes("s.Indicator(row")) continue;
    assert.ok(
      html.includes('focused: "ring-2 ring-border-strong"'),
      `${stem} must ring a focused indicator`,
    );
    if (stem === "thumbnails") {
      assert.ok(
        html.includes(
          'base: "bare shrink-0 border-2 border-transparent px-2 py-1 text-muted transition-all hover:border"',
        ) && html.includes('current: "border-primary"'),
        "thumbnails must paint its current tab through the current variant",
      );
      continue;
    }
    if (stem === "hero") {
      assert.ok(
        html.includes(
          'base: "bare h-2 w-2 rounded-full p-0 border bg-surface transition-all duration-base ease-standard"',
        ),
        "hero must keep its zero-padding dot base",
      );
    } else {
      assert.ok(html.includes(DOT_BASE), `${stem} must keep the dot's bare 8px base`);
    }
    const current = stem === "vertical"
      ? 'current: "h-4 w-2 bg-primary border-transparent"'
      : 'current: "w-4 bg-primary border-transparent"';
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
      html.includes(
        'base: "flex gap-2 py-1 snap-x snap-mandatory overflow-x-auto scroll-smooth cursor-grab select-none"',
      ) && html.includes('dragging: "cursor-grabbing snap-none scroll-auto"'),
      `${stem} must keep its track and drag utilities on ItemGroup`,
    );
    if (stem !== "cards") {
      assert.ok(
        html.includes(
          'base: "w-full shrink-0 min-w-0 snap-start transition-opacity duration-base ease-standard opacity-50"',
        ),
        `${stem} must keep slide width on Item`,
      );
    }
    assert.ok(
      html.includes('inView: "opacity-100"'),
      `${stem} must keep slide visibility on Item`,
    );
  }
});

test("the vertical track keeps its vertical utilities in the vertical variant", () => {
  const html = read("vertical");
  assert.ok(html.includes('orientation: "vertical"'));
  assert.ok(
    html.includes('base: "flex select-none"') &&
      html.includes(
        'vertical: "flex-col h-40 snap-y snap-mandatory overflow-y-auto scroll-smooth"',
      ) &&
      html.includes('dragging: "snap-none scroll-auto"'),
    "the vertical track must keep column snap in its vertical variant",
  );
  assert.ok(
    html.includes(
      'base: "h-full w-full shrink-0 min-w-0 snap-start transition-opacity duration-base ease-standard opacity-50"',
    ) && html.includes('inView: "opacity-100"'),
    "vertical slides must keep their height and visibility on Item",
  );
});

test("controls keep their trigger focus rings and readout text in bags", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    const control = stem === "minimal"
      ? 'base: "flex items-center justify-between gap-2 pt-3"'
      : 'base: "flex items-center gap-2 pt-4"';
    const width = stem === "cards" || stem === "hero" ? "max-w-sm" : "max-w-[32rem]";
    assert.ok(
      html.includes(
        `base: "relative mx-auto w-full ${width} rounded-lg border bg-surface-raised p-4"`,
      ),
      `${stem} must style Root`,
    );
    assert.ok(html.includes(control), `${stem} must style Control`);
    assert.ok(
      html.includes('base: "ghost icon s-sm"') &&
        html.includes('focused: "ring-2 ring-border-strong"'),
      `${stem} must style its triggers and their focus rings in bags`,
    );
    if (html.includes("s.IndicatorGroup(")) {
      assert.ok(
        html.includes(
          'base: "flex flex-1 items-center justify-center gap-1"',
        ),
        `${stem} must style IndicatorGroup`,
      );
    }
    if (html.includes("s.ProgressText(")) {
      assert.ok(
        html.includes('base: "type-caption text-muted"'),
        `${stem} must style ProgressText`,
      );
    }
  }
});

test("autoplay examples keep progress and play state in their bags", () => {
  const progress =
    'base: "mt-2 h-1 overflow-hidden rounded-full bg-surface-raised opacity-0 transition-opacity duration-fast ease-standard pointer-events-none"';
  const fill =
    'base: "h-full w-full rounded-full bg-primary origin-left scale-x-0 transition-transform duration-fast ease-standard"';
  for (const stem of AUTOPLAY) {
    const html = read(stem);
    assert.ok(
      html.includes(progress) && html.includes('playing: "opacity-100"'),
      `${stem} must reveal autoplay progress through its playing variant`,
    );
    assert.ok(
      html.includes(fill) && html.includes('playing: "scale-x-100"'),
      `${stem} must fill autoplay progress through its playing variant`,
    );
    assert.ok(
      html.includes('playing: "text-primary"') &&
        html.includes('focused: "ring-2 ring-border-strong"'),
      `${stem} must paint the autoplay trigger's playing and focus states`,
    );
  }
  for (const stem of STEMS.filter((name) => !AUTOPLAY.includes(name))) {
    assert.ok(
      !read(stem).includes("s.AutoplayProgress("),
      `${stem} must not claim autoplay progress it does not use`,
    );
  }
});
