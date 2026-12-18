/**
 * The utilities side: one live specimen per `ui()` value, with the theme's
 * own tokens. Text styles derive from the served themes (see
 * `specimens.codegen.ts`); counts derive from the data rendered.
 */

import { For, Show } from "solid-js";
import type { JSX } from "solid-js";
import { RECIPE_SECTIONS } from "@spinjs/spinnaret/organization";
import { animate, cx, neg, pct, rem, translateX, ui, vh } from "@spinjs/spinnaret/runtime";
import { button } from "minimal-ui/primitives";
import { tokens } from "minimal-ui/tokens";
import {
  indexTree,
  parseTokens,
  resolveAliases,
} from "@spinjs/theme";
import { THEMES, themeDocuments } from "./themes.ts";
import { STYLES } from "./specimens.gen.ts";
import type { Specimen } from "./specimens.gen.ts";

// A swatch names each theme's painted hex: aliases resolved, then the leaf.
// A token a theme does not restate keeps its base value.
import { LEAD, PAGE_HEAD, PROSE, SECTION, SUBHEAD, TITLE, PageHead } from "./utilities/shared.tsx";
import { EDGES, FILLS, INKS, PAIRINGS } from "./utilities/bench.tsx";
import { ColorsSection, LayoutSection } from "./utilities/sections-colors-layout.tsx";
import { SizingSection, SpacingSection, TypographySection } from "./utilities/sections-sizing-spacing.tsx";
import { BordersSection, EffectsSection } from "./utilities/sections-borders-effects.tsx";
import { TransitionsSection } from "./utilities/sections-motion.tsx";
import { HEIGHTS, WIDTHS } from "./utilities/sections-colors-layout.tsx";
import { GAPS, MARGINS, PADDINGS, RADII, SHADOWS } from "./utilities/sections-sizing-spacing.tsx";
import { CURSORS, DURATIONS, EASINGS, OPACITIES } from "./utilities/sections-borders-effects.tsx";

export const SECTION_COUNTS: Readonly<Record<string, number>> = {
  colors: FILLS.length + INKS.length + EDGES.length + PAIRINGS.length + 1,
  layout: 4 + 4 + 4 + 5 + 2 + 2,
  sizing: WIDTHS.length + HEIGHTS.length + 3,
  spacing: PADDINGS.length + MARGINS.length + GAPS.length + 1,
  typography: STYLES.length + 9,
  borders: 3 + RADII.length + SHADOWS.length + 1,
  effects: OPACITIES.length + CURSORS.length + 3,
  motion: 3 + DURATIONS.length + EASINGS.length + 1,
};

/** Blurbs where this side's content diverges from the preset's organization. */

const SECTION_BODY: Readonly<Record<string, () => JSX.Element>> = {
  colors: ColorsSection,
  layout: LayoutSection,
  sizing: SizingSection,
  spacing: SpacingSection,
  typography: TypographySection,
  borders: BordersSection,
  effects: EffectsSection,
  motion: TransitionsSection,
};

const BLURB_OVERRIDES: Readonly<Record<string, string>> = {
  spacing: "Padding, margin, and gap.",
};

function NoSuchSection() {
  return (
    <header class={PAGE_HEAD}>
      <h2 class={TITLE}>No such section</h2>
    </header>
  );
}

export function UtilitiesPage(props: { group: string }) {
  const section = () => RECIPE_SECTIONS.find((x) => x.id === props.group);
  return (
    <Show when={section()} fallback={<NoSuchSection />}>
      {(found) => {
        const s = found();
        return (
          <Show when={SECTION_BODY[s.id]} fallback={<NoSuchSection />}>
            {(Body) => {
              const B = Body();
              const count = SECTION_COUNTS[s.id] ?? 0;
              return (
                <>
                  <PageHead
                    title={s.title}
                    sub={`spin reference · ${count} specimens`}
                    badge={`${count} specimens`}
                  />
                  <p class={LEAD}>{BLURB_OVERRIDES[s.id] ?? s.blurb}</p>
                  {B()}
                </>
              );
            }}
          </Show>
        );
      }}
    </Show>
  );
}

const SECTION_CARD = ui({
  display: "flex",
  width: "full",
  flexDirection: "column",
  alignItems: "start",
  gap: tokens.spacing[2],
  textAlign: "left",
  states: { hover: { borderColor: tokens.color.border_strong } },
});
const SECTION_CARD_ROW = ui({
  display: "flex",
  width: "full",
  alignItems: "center",
  gap: tokens.spacing[2],
});
const SECTION_CARD_COUNT = ui({ marginInlineStart: "auto", flexShrink: 0, textStyle: "code", color: tokens.color.text_muted });
const SECTION_CARD_BLURB = ui({ textStyle: "caption", color: tokens.color.text_muted });

/** One section's card on the landing: the title, the count, the blurb. */
function SectionCard(props: { id: string; title: string; blurb: string; count: number }) {
  return (
    <button
      type="button"
      onClick={() => (location.hash = `#/utilities/${props.id}`)}
      class={cx(button({ tone: "secondary", size: "lg" }), SECTION_CARD)}
    >
      <span class={SECTION_CARD_ROW}>
        <span class={ui({ textStyle: "body-emphasized" })}>{props.title}</span>
        <span class={SECTION_CARD_COUNT}>{props.count}</span>
      </span>
      <span class={SECTION_CARD_BLURB}>{props.blurb}</span>
    </button>
  );
}

/** The utilities side at a glance: every card links by section id. */
const LANDING_GRID = ui({ display: "grid", gridTemplateColumns: { base: 1, md: 2 }, gap: tokens.spacing[2] });

export function UtilitiesLanding() {
  const total = RECIPE_SECTIONS.reduce((sum, s) => sum + (SECTION_COUNTS[s.id] ?? 0), 0);
  return (
    <>
      <PageHead
        title="Utilities"
        sub={`spin reference · ${RECIPE_SECTIONS.length} sections · ${total} specimens`}
        badge={`${total} specimens`}
      />
      <p class={LEAD}>
        Every page on this side is drawn by the vocabulary it describes: the
        chrome around a demonstration wears typed calls, so a prop that breaks
        breaks the showcase with it.
      </p>
      <section class={SECTION}>
        <h3 class={SUBHEAD}>Sections</h3>
        <p class={PROSE}>
          The surface cut by what a reader is looking for, not by which file the
          rule lives in.
        </p>
        <div class={LANDING_GRID}>
          <For each={RECIPE_SECTIONS}>
            {(section) => (
              <SectionCard
                id={section.id}
                title={section.title}
                blurb={BLURB_OVERRIDES[section.id] ?? section.blurb}
                count={SECTION_COUNTS[section.id] ?? 0}
              />
            )}
          </For>
        </div>
      </section>
    </>
  );
}
