import { createMemo, For, Show } from "solid-js";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";
import { icon } from "minimal-ui/icons";
import { Specimen, Web, type CatalogEntry } from "@spinjs/kit";
import { CATALOG, componentRequirement } from "./catalog.ts";
import { glyphFor } from "./app-theme.tsx";
import { MUTED_CODE, PROSE, QUIET_BUTTON, SPECIMEN_MEASURE, SPECIMEN_PANEL, SUBHEAD, TITLE_ICON } from "./app-styles.tsx";

export const FEATURED: readonly CatalogEntry[] = ["button", "badge", "alert"].flatMap((id) => {
  const entry = CATALOG.entryFor("primitive", id);
  return entry === undefined ? [] : [entry];
});

export function PrimitivePage(props: { id: string; onLoad?: string }) {
  const fixture = createMemo(() => CATALOG.referenceEntryFor(props.id));
  return (
    <Show when={fixture()} fallback={<p class={ui({ textStyle: "body" })}>Not found</p>}>
      {(f) => (
        <>
          <header
            class={ui({
              marginBottom: tokens.spacing[8],
              display: "flex",
              alignItems: "start",
              justifyContent: "between",
              gap: tokens.spacing[4],
            })}
          >
            <div class={ui({ display: "flex", alignItems: "start", gap: tokens.spacing[2] })}>
              <i class={cx(glyphFor(f().icon ?? "cog", "sm"), TITLE_ICON)} aria-hidden="true" />
              <div>
                <h2 class={ui({ textStyle: "title" })}>{f().title}</h2>
                <div class={MUTED_CODE}>{f().kind}</div>
                <Show when={f().kind === "machine"}>
                  <div
                    class={ui({
                      marginTop: tokens.spacing[1],
                      textStyle: "caption",
                      color: tokens.color.text_muted,
                    })}
                  >
                    {componentRequirement(f())}
                  </div>
                </Show>
              </div>
            </div>
            <span
              class={ui({
                flexShrink: 0,
                borderRadius: tokens.radius.lg,
                borderWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: tokens.color.border,
                backgroundColor: tokens.color.surface_raised,
                paddingInline: tokens.spacing[2],
                paddingBlock: tokens.spacing[1],
                textStyle: "code",
                color: tokens.color.text_muted,
              })}
            >
              {f().examples.length} examples
            </span>
          </header>
          <p class={PROSE}>{f().note}</p>
          <For each={[...f().examples]}>
            {(e) => (
              <Specimen
                name={e.name}
                html={e.html}
                source={e.source}
                onLoad={e.onLoad ?? f().onLoad ?? props.onLoad}
                overlay={f().overlay}
                brandPrefix="lantern-ui"
              />
            )}
          </For>
        </>
      )}
    </Show>
  );
}

/** One specimen on the landing: a component, as a consumer writes it. */
export function FeaturedSpecimen(props: { entry: CatalogEntry }) {
  const page = props.entry;
  return (
    <Show when={page}>
      <section
        class={ui({
          display: "flex",
          minWidth: 0,
          flexDirection: "column",
          gap: tokens.spacing[2],
        })}
      >
        <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
          <i class={cx(glyphFor(page.icon, "md"), ui({ color: tokens.color.text_muted }))} aria-hidden="true" />
          <h4 class={ui({ textStyle: "label" })}>{page.title}</h4>
        </div>
        <div class={SPECIMEN_PANEL}>
          <div class={SPECIMEN_MEASURE} innerHTML={page.examples[0].html} />
        </div>
        <button
          type="button"
          onClick={() => (location.hash = `#${page.referenceHash}`)}
          class={QUIET_BUTTON}
        >
          <i class={icon("arrow-right")} />
          open {page.title.toLowerCase()}
        </button>
      </section>
    </Show>
  );
}

/** Landing index row (alphabetical). */
export function IndexRow(props: { entry: CatalogEntry }) {
  const page = props.entry;
  return (
    <button
      type="button"
      onClick={() => (location.hash = `#${page.referenceHash}`)}
      class={cx(
        button({ tone: "secondary", size: "sm" }),
        ui({
          display: "flex",
          width: "full",
          alignItems: "center",
          gap: tokens.spacing[2],
          textAlign: "left",
          states: { hover: { borderColor: tokens.color.border_strong } },
        }),
      )}
    >
      <i
        class={cx(glyphFor(page.icon, "md"), ui({ flexShrink: 0, color: tokens.color.text_muted }))}
        aria-hidden="true"
      />
      <span
        class={ui({
          minWidth: 0,
          flex: 1,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          textStyle: "body",
        })}
      >
        {page.title}
      </span>
      <span class={cx(MUTED_CODE, ui({ flexShrink: 0 }))}>{page.examples.length}</span>
    </button>
  );
}

/** Landing: mark, featured specimens, alphabetical index. Navigation lives in the rail. */
export function LandingPage() {
  const components = createMemo(() =>
    [...CATALOG.entries].sort((a, b) => a.title.localeCompare(b.title)),
  );
  return (
    <>
      <header class={ui({ marginBottom: tokens.spacing[8] })}>
        <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[3] })}>
          <Web
            class={ui({
              height: tokens.spacing[5],
              width: tokens.spacing[5],
              flexShrink: 0,
              color: tokens.color.primary,
            })}
          />
          <h2 class={ui({ textStyle: "title" })}>Primitives</h2>
        </div>
        <div class={MUTED_CODE}>spin reference · {CATALOG.entries.length} components</div>
        <p class={PROSE}>
          A verification layer and primitives for agent-authored UI. The tag is the component and
          the theme is the only value source: nothing in this app carries a color, a space or a
          radius that is not a token.
        </p>
      </header>

      <section class={ui({ marginBottom: tokens.spacing[8] })}>
        <h3 class={SUBHEAD}>Specimens</h3>
        <p class={PROSE}>
          Three of the {CATALOG.primitives.length}, rendered from the markup a consumer writes — no wrapper,
          no adapter, the rules beside the rule they came from.
        </p>
        <div
          class={ui({
            display: "grid",
            gridTemplateColumns: { base: 1, lg: 2, xl: 3 },
            gap: tokens.spacing[4],
          })}
        >
          <For each={FEATURED}>{(entry) => <FeaturedSpecimen entry={entry} />}</For>
        </div>
      </section>

      <section class={ui({ marginBottom: tokens.spacing[8] })}>
        <h3 class={SUBHEAD}>Index</h3>
        <p class={PROSE}>
          Every component, alphabetical, with the number of examples each one carries.
        </p>
        <div
          class={ui({
            display: "grid",
            gridTemplateColumns: { base: 1, md: 2, xl: 3 },
            gap: tokens.spacing[2],
          })}
        >
          <For each={components()}>{(entry) => <IndexRow entry={entry} />}</For>
        </div>
      </section>
    </>
  );
}

