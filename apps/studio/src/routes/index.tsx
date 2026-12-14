import { icon } from "spin/icons";
import {
  createMemo,
  createResource,
  createSignal,
  For,
  Show,
} from "solid-js";
import type { JSX } from "solid-js";
import { A } from "@solidjs/router";
import { toHex } from "@spinjs/theme";
import { refetchProjectThemes } from "../components/Settings.tsx";
import {
  activeBrand,
  activeMode,
  activeName,
  activeTree,
  library,
  project,
  projectFailure,
  refetchBrand,
  refetchProject,
  projectRole,
  activeThemeWritable,
  refetchThemes,
  setActiveName,
  themeSummaries,
  themeText,
} from "../lib/store.ts";
import { initProject, listFacets, problemText } from "../lib/themes.ts";
import { PolicyCard } from "../components/PolicyCard.tsx";
import { Badge } from "../components/Concern.tsx";
import { groupTokens, styleGroups, toPx } from "../lib/tokens.ts";
import type { TokenRow } from "../lib/tokens.ts";
import { authoredLeafCount } from "../lib/theme.ts";
import { checks } from "../lib/floors.ts";
import {
  chipPaintClass,
  elementSamples,
  faceSpecimens,
  paletteChips,
  spaceSteps,
  surfaceSteps,
} from "../lib/overview.ts";
import type { Chip, ElementSample, Face } from "../lib/overview.ts";
import { DISPLAY, PANGRAM } from "../lib/specimen-copy.ts";
import { CHILD_PATHS, ROUTES } from "../lib/routes.ts";
import { cx, em, pct, rem, ui, v } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { badge, button, field, panel } from "spin/primitives";

/** Static calls only: a runtime string in the value position would not compile. */
function faceClass(paint: string): string {
  if (paint === "code") return ui({ textStyle: "code" });
  if (paint === "quote") return ui({ textStyle: "quote" });
  if (paint === "heading") return ui({ textStyle: "heading" });
  return ui({ textStyle: "body" });
}

function tableRoutePath(label: string): string {
  const route = ROUTES.find((candidate) => candidate.label === label);
  if (route === undefined) throw new Error(`[spin] no route labelled "${label}" in the route table`);
  return route.path;
}

const BRAND_PATH = tableRoutePath("Brand");
const INIT_PATH = tableRoutePath("Create your brand");
const COMPONENTS_PATH = tableRoutePath("Components");
const DIAGNOSTICS_PATH = tableRoutePath("Diagnostics");
const TOKENS_PATH = tableRoutePath("Tokens");

function tokenChildPath(leaf: string): string {
  const path = `${TOKENS_PATH}${leaf}`;
  if (!CHILD_PATHS.includes(path)) throw new Error(`[spin] no token route at "${path}" in the route table`);
  return path;
}

const BRAND_LAYER_SLOTS: readonly {
  readonly file: string;
  readonly label: string;
  readonly href: string;
}[] = [
  { file: "tokens.json", label: "Identity & roles", href: tokenChildPath("/colors") },
  { file: "../reference.json", label: "Reference scales", href: tokenChildPath("/spacing") },
];

const ROW_BETWEEN = ui({
  display: "flex",
  alignItems: "center",
  justifyContent: "between",
  gap: tokens.spacing[4],
});
const OVERLINE = ui({
  textStyle: "overline",
  textTransform: "uppercase",
  color: tokens.color.text_muted,
});
const ICON_PRIMARY = ui({
  display: "inline-block",
  verticalAlign: em(-0.125),
  fontSize: tokens.icon.md,
  color: tokens.color.primary,
});
const ICON_MUTED = ui({
  display: "inline-block",
  verticalAlign: em(-0.125),
  fontSize: tokens.icon.md,
  color: tokens.color.text_muted,
});
const CARD_LINK = ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[2],
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
  padding: tokens.spacing[4],
  textDecorationLine: "none",
  transitionProperty: "colors",
  states: { hover: { borderColor: tokens.color.border_strong } },
});
const LINK_MUTED = ui({
  color: tokens.color.text_muted,
  textDecorationLine: "none",
  states: { hover: { textDecorationLine: "underline" } },
});
const STACK_1 = ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] });
const STACK_2 = ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] });
const ROW_2 = ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] });
const MUTED = ui({ color: tokens.color.text_muted });
const CAPTION_MUTED = ui({ textStyle: "caption", color: tokens.color.text_muted });

export default function OverviewPage() {
  const summaries = createMemo(() => themeSummaries());
  const active = createMemo(() => summaries().find((summary) => summary.name === activeName()));
  const brand = () => activeBrand();
  const [facets] = createResource(listFacets);
  const layers = () => Object.entries(brand()?.layers ?? {});
  const themeIssues = createMemo(() => checks(themeText()));

  const currentExtends = createMemo((): string | undefined => {
    const fromBrand = brand()?.designLanguage;
    if (fromBrand !== undefined) return fromBrand;
    try {
      const parsed = JSON.parse(themeText()) as Record<string, unknown>;
      return typeof parsed["$extends"] === "string" ? parsed["$extends"] : undefined;
    } catch {
      return undefined;
    }
  });

  const firstRun = createMemo(() => {
    const report = project();
    return report !== undefined && !report.spin ? report : undefined;
  });

  const palette = createMemo(() => paletteChips(themeText(), activeMode()));
  const acting = () => palette().find((chip) => chip.path === "color.primary")?.value;
  const ladder = createMemo(() => surfaceSteps(themeText(), activeMode()));
  const faces = createMemo(() => faceSpecimens(themeText(), activeMode()));
  const radius = createMemo(() => groupTokens(activeTree(), [["radius"]], activeMode()));
  const shadow = createMemo(() => groupTokens(activeTree(), [["shadow"]], activeMode()));
  const space = createMemo(() => spaceSteps(themeText(), activeMode()));
  const durations = createMemo(() =>
    groupTokens(activeTree(), [["motion", "duration"]], activeMode()).filter(
      (row) => row.value !== "",
    ),
  );
  const iconSteps = createMemo(() => groupTokens(activeTree(), [["icon"]], activeMode()));
  const samples = createMemo(() => elementSamples(library() ?? []));

  const primitiveCount = createMemo(() => (library() ?? []).filter((c) => c.kind === "css").length);
  const machineCount = createMemo(() => (library() ?? []).filter((c) => c.kind === "spin").length);

  const [projectProblem, setProjectProblem] = createSignal<string | null>(null);
  async function init(): Promise<void> {
    const report = project();
    if (report === undefined) return;
    setProjectProblem(null);
    try {
      const made = await initProject(report.root, "default", "minimal");
      if (made.error !== null) {
        setProjectProblem(made.error);
        return;
      }
      refetchProject();
      refetchThemes();
      refetchProjectThemes();
      refetchBrand();
      setActiveName("default");
    } catch (err) {
      setProjectProblem(problemText(err));
    }
  }

  return (
    <div
      class={ui({
        minHeight: 0,
        minWidth: 0,
        flex: 1,
        overflowY: "auto",
        backgroundColor: tokens.color.surface,
        padding: { base: tokens.spacing[4], sm: tokens.spacing[6] },
      })}
    >
      <div
        class={ui({
          marginInline: "auto",
          display: "flex",
          flexDirection: "column",
          gap: tokens.spacing[4],
          maxWidth: rem(72),
        })}
      >
        <header
          class={ui({
            display: "flex",
            alignItems: "center",
            justifyContent: "between",
            gap: tokens.spacing[4],
            flexWrap: "wrap",
          })}
        >
          <div class={STACK_1}>
            <h1 class={ui({ textStyle: "display" })}>Overview</h1>
            <p class={MUTED}>
              Brand architecture, token groups, component library, and static verification.
            </p>
          </div>
          <div class={ROW_2}>
            <A href={BRAND_PATH} role="button" class={button({ tone: "secondary", size: "sm" })}>
              Manage brand
            </A>
            <Show when={activeThemeWritable()}>
              <A href={INIT_PATH} role="button" class={button({ tone: "primary", size: "sm" })}>
                New brand
              </A>
            </Show>
          </div>
        </header>

        <Show when={projectFailure()}>
          {(failure) => (
            <section
              class={cx(
                panel({}).root,
                STACK_2,
              )}
              aria-label="No project"
            >
              <h2 class={ui({ textStyle: "title" })}>There is no project here</h2>
              <p class={MUTED}>
                The studio edits a project on disk, and the daemon it is talking to is not serving
                one: {problemText(failure())}
              </p>
            </section>
          )}
        </Show>

        <Show when={firstRun()}>
          {(report) => (
            <section
              class={cx(
                panel({}).root,
                STACK_2,
              )}
              aria-label="First run"
            >
              <h2 class={ui({ textStyle: "title" })}>This folder is not a spin project yet</h2>
              <p class={MUTED}>
                A project is a folder with a <code class={ui({ textStyle: "code" })}>spin/&lt;brand&gt;/</code> directory in it. The
                daemon is serving{" "}
                <code class={ui({ wordBreak: "break-all" })}>{report().root}</code>.
              </p>
              <div class={ROW_2}>
                <A href={INIT_PATH} role="button" class={button({ tone: "primary" })}>
                  Create your brand
                </A>
                <button
                  type="button"
                  class={button({ tone: "secondary" })}
                  onClick={() => void init()}
                >
                  Scaffold default brand
                </button>
              </div>
              <Show when={projectProblem() !== null}>
                <p class={ui({ color: tokens.color.semantic.error })} role="alert">
                  {projectProblem()}
                </p>
              </Show>
            </section>
          )}
        </Show>

        <Show
          when={projectRole() === "consumer"}
          fallback={
            <BrandStage
              name={brand()?.name ?? activeName()}
              mode={activeMode()}
              chips={ladder()}
              faces={faces()}
            />
          }
        >
          <PolicyCard />
          <section
            class={STACK_2}
            aria-label="Live Brand Preview"
          >
            <div
              class={ROW_BETWEEN}
            >
              <h2 class={ui({ textStyle: "title" })}>Live Brand Preview</h2>
              <span class={CAPTION_MUTED}>
                {brand()?.name ?? activeName()} · {activeMode()}
              </span>
            </div>
            <div
              data-theme={activeName()}
              data-mode={activeMode()}
              data-spin-preview=""
              class={ui({
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: tokens.spacing[3],
                borderRadius: tokens.radius.lg,
                borderWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: tokens.color.border,
                backgroundColor: tokens.color.surface,
                padding: tokens.spacing[4],
              })}
            >
              <span class={ui({ textStyle: "brand" })}>{brand()?.name ?? activeName()}</span>
              <For each={palette().slice(0, 4)}>
                {(chip) => (
                  <span
                    class={cx(
                      chipPaintClass(chip.paint),
                      ui({
                        height: tokens.spacing[4],
                        width: tokens.spacing[10],
                        borderRadius: tokens.radius.sm,
                        borderWidth: tokens.border.width,
                        borderStyle: "solid",
                        borderColor: tokens.color.border,
                      }),
                    )}
                    title={`${chip.label} ${chip.value}`}
                  />
                )}
              </For>
              <For each={faces().slice(0, 2)}>
                {(face) => <span class={faceClass(face.paint)}>Aa</span>}
              </For>
            </div>
          </section>
          <section
            class={STACK_2}
            aria-label="Consumer workbenches"
          >
            <div
              class={ROW_BETWEEN}
            >
              <h2 class={ui({ textStyle: "title" })}>Where to work</h2>
              <span class={CAPTION_MUTED}>
                Upstream tokens are read-only; diagnostics are local.
              </span>
            </div>
            <div
              class={ui({
                display: "grid",
                gridTemplateColumns: { base: 1, sm: 3 },
                gap: tokens.spacing[3],
              })}
            >
              <A
                href={DIAGNOSTICS_PATH}
                class={CARD_LINK}
              >
                <span class={ROW_2}>
                  <span
                    class={cx(
                      icon("activity"),
                      ICON_PRIMARY,
                    )}
                    aria-hidden="true"
                  />
                  <span class={ui({ textStyle: "label" })}>Diagnostics</span>
                </span>
                <span class={CAPTION_MUTED}>
                  {themeIssues().length} theme checks, source lints, and the policy behind them.
                </span>
                <span class={ui({ textStyle: "caption" })}>Open the report →</span>
              </A>
              <A
                href={COMPONENTS_PATH}
                class={CARD_LINK}
              >
                <span class={ROW_2}>
                  <span
                    class={cx(
                      icon("layout-grid"),
                      ICON_PRIMARY,
                    )}
                    aria-hidden="true"
                  />
                  <span class={ui({ textStyle: "label" })}>Components (Usage Catalog)</span>
                </span>
                <span class={CAPTION_MUTED}>
                  {primitiveCount() + machineCount()} primitives and machines with copyable usage
                  markup.
                </span>
                <span class={ui({ textStyle: "caption" })}>Browse the catalog →</span>
              </A>
              <A
                href={tokenChildPath("/colors")}
                class={CARD_LINK}
              >
                <span class={ROW_2}>
                  <span
                    class={cx(
                      icon("eye"),
                      ICON_PRIMARY,
                    )}
                    aria-hidden="true"
                  />
                  <span class={ui({ textStyle: "label" })}>Tokens (Read-only Inspect)</span>
                </span>
                <span class={CAPTION_MUTED}>
                  Upstream colors, type, and scales — inspect the resolved values without writing
                  into them.
                </span>
                <span class={ui({ textStyle: "caption" })}>Inspect tokens →</span>
              </A>
            </div>
          </section>
        </Show>

        <section
          aria-label="Active Brand"
          class={ui({
            display: "grid",
            gridTemplateColumns: { base: 1, lg: 12 },
            gap: tokens.spacing[4],
            borderRadius: tokens.radius.lg,
            borderWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            backgroundColor: tokens.color.surface_raised,
            padding: tokens.spacing[4],
          })}
        >
          <div
            class={ui({
              display: "flex",
              flexDirection: "column",
              gap: tokens.spacing[2],
              justifyContent: "between",
              gridColumn: { lg: "span 5" },
            })}
          >
            <div class={STACK_1}>
              <div
                class={ui({
                  display: "flex",
                  alignItems: "center",
                  gap: tokens.spacing[2],
                  flexWrap: "wrap",
                })}
              >
                <span class={OVERLINE}>
                  Brand
                </span>
                <Show when={currentExtends()}>
                  {(lang) => <badge class={badge({ tone: "primary" })}>extends {lang()}</badge>}
                </Show>
                <badge class={badge({ tone: "info" })}>
                  {facets()?.length ?? 0} {(facets()?.length ?? 0) === 1 ? "facet" : "facets"}
                </badge>
              </div>
              <div
                class={ROW_BETWEEN}
              >
                <h2 class={ui({ textStyle: "title" })}>
                  <A
                    href={BRAND_PATH}
                    class={ui({
                      color: tokens.color.text,
                      textDecorationLine: "none",
                      states: { hover: { textDecorationLine: "underline" } },
                    })}
                  >
                    {brand()?.name ?? activeName()}
                  </A>
                </h2>
                <code class={ui({ textStyle: "code" })}>
                  {brand() !== undefined
                    ? `spin/${brand()!.name}/`
                    : (active()?.file ?? "design language")}
                </code>
              </div>
              <span class={CAPTION_MUTED}>
                {active()?.tokens ?? 0}{" "}
                {(active()?.tokens ?? 0) === 1 ? "authored token" : "authored tokens"} ·{" "}
                {active()?.composed ?? 0} composed across {(active()?.swatches ?? []).length || 2}{" "}
                modes
              </span>
            </div>

            <Show when={(active()?.swatches ?? []).some((group) => group.chips.length > 0)}>
              <div
                class={ui({
                  display: "grid",
                  gridTemplateColumns: { base: 1, sm: 2 },
                  gap: tokens.spacing[2],
                })}
              >
                <For each={(active()?.swatches ?? []).filter((group) => group.chips.length > 0)}>
                  {(group) => (
                    <div
                      class={ui({
                        display: "flex",
                        alignItems: "center",
                        gap: tokens.spacing[2],
                        borderRadius: tokens.radius.md,
                        borderWidth: tokens.border.width,
                        borderStyle: "solid",
                        borderColor: tokens.color.border,
                        backgroundColor: tokens.color.surface,
                        paddingInline: tokens.spacing[2],
                        paddingBlock: tokens.spacing[1],
                      })}
                    >
                      <span
                        class={ui({
                          width: tokens.spacing[10],
                          flexShrink: 0,
                          textStyle: "caption-emphasized",
                          textTransform: "uppercase",
                          color: tokens.color.text_muted,
                        })}
                      >
                        {group.mode}
                      </span>
                      <div
                        class={ui({
                          display: "flex",
                          height: tokens.spacing[4],
                          flex: 1,
                          overflow: "hidden",
                          borderRadius: tokens.radius.sm,
                          borderWidth: tokens.border.width,
                          borderStyle: "solid",
                          borderColor: tokens.color.border,
                        })}
                      >
                        <For each={group.chips}>
                          {(chip) => (
                            <span
                              class={ui({
                                flex: 1,
                                backgroundColor: v("--chip-background", "transparent"),
                              })}
                              style={{ "--chip-background": chip.value }}
                              title={`${chip.label} ${chip.value}`}
                            />
                          )}
                        </For>
                      </div>
                    </div>
                  )}
                </For>
              </div>
            </Show>
          </div>

          <div
            class={ui({
              display: "grid",
              gridTemplateColumns: { base: 1, sm: 2 },
              gap: tokens.spacing[2],
              gridColumn: { lg: "span 7" },
            })}
          >
            <For each={BRAND_LAYER_SLOTS}>
              {(slot) => {
                const matching = () => layers().filter(([file]) => file === slot.file);
                const authoredCount = () =>
                  matching().reduce(
                    (sum, [, doc]) => sum + authoredLeafCount(JSON.stringify(doc)),
                    0,
                  );
                return (
                  <A
                    href={slot.href}
                    class={ui({
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "between",
                      gap: tokens.spacing[1],
                      borderRadius: tokens.radius.md,
                      borderWidth: tokens.border.width,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                      backgroundColor: tokens.color.surface,
                      padding: tokens.spacing[3],
                      color: tokens.color.text,
                      textDecorationLine: "none",
                      transitionProperty: "colors",
                      states: { hover: { borderColor: tokens.color.border_strong } },
                    })}
                  >
                    <div
                      class={ROW_BETWEEN}
                    >
                      <code class={ui({ textStyle: "code", color: tokens.color.text })}>
                        {slot.file}
                      </code>
                      <badge
                        class={
                          matching().length > 0
                            ? badge({ tone: "primary" })
                            : badge({ tone: "info" })
                        }
                      >
                        {matching().length > 0
                          ? `${authoredCount()} authored`
                          : `via ${currentExtends() ?? "base"}`}
                      </badge>
                    </div>
                    <span class={CAPTION_MUTED}>
                      {slot.label}
                    </span>
                  </A>
                );
              }}
            </For>
          </div>
        </section>

        <section
          class={STACK_2}
          aria-label="Token Groups"
        >
          <div
            class={ROW_BETWEEN}
          >
            <h2 class={ui({ textStyle: "title" })}>Tokens</h2>
            <span class={CAPTION_MUTED}>
              6 groups · resolved from <code class={ui({ textStyle: "code" })}>spin/{brand()?.name ?? activeName()}/</code>
            </span>
          </div>
          <div
            class={ui({
              display: "grid",
              gridTemplateColumns: { base: 1, sm: 2, xl: 3 },
              gap: tokens.spacing[3],
            })}
          >
            <ColorGroupCard chips={palette()} steps={ladder()} />
            <TypeCard
              faces={faces()}
              styles={activeTree() === undefined ? 0 : styleGroups(activeTree()!).length}
            />
            <SpaceCard steps={space()} fill={acting()} />
            <ShapeCard radius={radius()} shadow={shadow()} />
            <MotionCard durations={durations()} fill={acting()} />
            <IconsGroupCard steps={iconSteps()} />
          </div>
        </section>

        <section
          class={STACK_2}
          aria-label="Components and Diagnostics"
        >
          <div
            class={ui({
              display: "grid",
              gridTemplateColumns: { base: 1, sm: 2 },
              gap: tokens.spacing[3],
            })}
          >
            <ComponentsCard
              samples={samples()}
              primitives={primitiveCount()}
              machines={machineCount()}
            />
            <DiagnosticsCard issueCount={themeIssues().length} />
          </div>
        </section>
      </div>
    </div>
  );
}

function BrandStage(props: {
  name: string;
  mode: string;
  chips: readonly Chip[];
  faces: readonly Face[];
}) {
  return (
    <section
      class={STACK_2}
      aria-label="Live Brand Stage"
    >
      <div class={ROW_BETWEEN}>
        <h2 class={ui({ textStyle: "title" })}>Live Brand Stage</h2>
        <span class={CAPTION_MUTED}>
          Composed in <code class={ui({ textStyle: "code" })}>{props.name}</code> · {props.mode}
        </span>
      </div>
      <div
        data-theme={props.name}
        data-mode={props.mode}
        data-spin-preview=""
        class={ui({
          overflow: "hidden",
          borderRadius: tokens.radius.lg,
          borderWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          backgroundColor: tokens.color.surface,
          boxShadow: tokens.shadow.sm,
        })}
      >
        <div
          data-testid="brand-stage"
          class={STACK_2}
        >
          <div
            class={ui({
              display: "flex",
              alignItems: "center",
              justifyContent: "between",
              gap: tokens.spacing[4],
              flexWrap: "wrap",
              borderBottomWidth: tokens.border.width,
              borderStyle: "solid",
              borderColor: tokens.color.border,
              backgroundColor: tokens.color.surface_raised,
              paddingInline: tokens.spacing[4],
              paddingBlock: tokens.spacing[3],
            })}
          >
            <div class={ROW_2}>
              <span
                class={cx(
                  icon("palette"),
                  ICON_PRIMARY,
                )}
                aria-hidden="true"
              />
              <span class={ui({ textStyle: "brand" })}>{props.name}</span>
            </div>
            <badge class={badge({ tone: "neutral" })}>{props.mode} mode</badge>
          </div>
          <div
            class={ui({
              display: "grid",
              gap: tokens.spacing[4],
              padding: tokens.spacing[4],
              gridTemplateColumns: { lg: 3 },
            })}
          >
            <div
              class={ui({
                display: "flex",
                flexDirection: "column",
                gap: tokens.spacing[2],
                gridColumn: { lg: "span 2" },
              })}
            >
              <div class={STACK_1}>
                <span class={OVERLINE}>
                  The brand at work
                </span>
                <div class={ui({ textStyle: "display" })}>{DISPLAY}</div>
                <div class={ui({ textStyle: "lead", color: tokens.color.text_muted })}>
                  {PANGRAM}
                </div>
              </div>
              <div
                class={ui({
                  display: "flex",
                  alignItems: "center",
                  gap: tokens.spacing[2],
                  flexWrap: "wrap",
                })}
              >
                <button type="button" class={button({ tone: "primary" })}>
                  Primary action
                </button>
                <button type="button" class={button({ tone: "secondary" })}>
                  Secondary
                </button>
                <button type="button" class={button({ tone: "ghost" })}>
                  Ghost
                </button>
              </div>
              <div class={STACK_1}>
                <label for="brand-stage-field" class={ui({ textStyle: "label" })}>
                  Project name
                </label>
                <input
                  id="brand-stage-field"
                  type="text"
                  placeholder="Aurora design system"
                  class={field({})}
                />
                <span class={CAPTION_MUTED}>
                  Fields read the brand's own ink and edge.
                </span>
              </div>
              <div
                class={ui({
                  display: "flex",
                  alignItems: "center",
                  gap: tokens.spacing[2],
                  flexWrap: "wrap",
                })}
              >
                <badge class={badge({ tone: "success" })}>Ready</badge>
                <badge class={badge({ tone: "warning" })}>Review</badge>
                <badge class={badge({ tone: "info" })}>In progress</badge>
                <badge class={badge({ tone: "danger" })}>Blocked</badge>
              </div>
            </div>
            <div class={STACK_2}>
              <span class={OVERLINE}>
                Surfaces
              </span>
              <div class={ui({ display: "grid", gap: tokens.spacing[2] })}>
                <For each={props.chips}>
                  {(chip) => (
                    <div
                      class={ui({
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        justifyContent: "between",
                        gap: tokens.spacing[2],
                        borderRadius: tokens.radius.md,
                        borderWidth: tokens.border.width,
                        borderStyle: "solid",
                        borderColor: tokens.color.border,
                        backgroundColor: tokens.color.surface_raised,
                        paddingInline: tokens.spacing[3],
                        paddingBlock: tokens.spacing[2],
                      })}
                    >
                      <span class={CAPTION_MUTED}>
                        {chip.label}
                      </span>
                      <span class={ui({ textStyle: "code" })}>{chip.value}</span>
                      <span
                        class={cx(
                          chipPaintClass(chip.paint),
                          ui({
                            height: tokens.spacing[4],
                            width: tokens.spacing[10],
                            borderRadius: tokens.radius.sm,
                            borderWidth: tokens.border.width,
                            borderStyle: "solid",
                            borderColor: tokens.color.border,
                          }),
                        )}
                        title={chip.value}
                      />
                    </div>
                  )}
                </For>
              </div>
              <span class={OVERLINE}>
                Typographic voices
              </span>
              <For each={props.faces}>
                {(face) => (
                  <div
                    class={STACK_1}
                  >
                    <span class={CAPTION_MUTED}>
                      {face.slot} · {face.role}
                    </span>
                    <span class={faceClass(face.paint)}>{DISPLAY.slice(0, 28)}</span>
                  </div>
                )}
              </For>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ConcernCard(props: {
  path: string;
  title: string;
  meta?: string;
  children?: JSX.Element;
}) {
  return (
    <article
      class={ui({
        display: "flex",
        flexDirection: "column",
        justifyContent: "between",
        gap: tokens.spacing[3],
        borderRadius: tokens.radius.lg,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        backgroundColor: tokens.color.surface_raised,
        padding: tokens.spacing[4],
      })}
    >
      <div class={ROW_BETWEEN}>
        <h3 class={ui({ textStyle: "heading" })}>
          <A
            href={props.path}
            class={ui({
              display: "flex",
              alignItems: "center",
              gap: tokens.spacing[2],
              color: tokens.color.text,
              textDecorationLine: "none",
              states: { hover: { textDecorationLine: "underline" } },
            })}
          >
            <span class={ui({ minWidth: 0 })}>{props.title}</span>
            <span
              class={cx(
                icon("arrow-up-right", { size: "sm" }),
                ui({
                  display: "inline-block",
                  verticalAlign: em(-0.125),
                  fontSize: tokens.icon.sm,
                  flexShrink: 0,
                  color: tokens.color.text_muted,
                }),
              )}
              aria-hidden="true"
            />
          </A>
        </h3>
        <Show when={props.meta}>
          {(m) => (
            <span class={CAPTION_MUTED}>{m()}</span>
          )}
        </Show>
      </div>
      <div
        class={ui({
          display: "flex",
          minHeight: 0,
          flex: 1,
          flexDirection: "column",
          justifyContent: "end",
        })}
      >
        {props.children}
      </div>
    </article>
  );
}

function ColorGroupCard(props: { chips: readonly Chip[]; steps: readonly Chip[] }) {
  const recessed = () => props.steps.find((step) => step.path === "color.surface-sunken");
  const page = () => props.steps.find((step) => step.path === "color.surface");
  const raised = () => props.steps.find((step) => step.path === "color.surface-raised");

  return (
    <ConcernCard
      path={tokenChildPath("/colors")}
      title="Color"
      meta={`${props.chips.length} roles · surfaces`}
    >
      <Show
        when={props.chips.length > 0}
        fallback={
          <p class={MUTED}>No palette roles declared yet.</p>
        }
      >
        <div class={STACK_1}>
          <div
            class={ui({
              display: "flex",
              height: tokens.spacing[8],
              overflow: "hidden",
              borderRadius: tokens.radius.md,
              borderWidth: tokens.border.width,
              borderStyle: "solid",
              borderColor: tokens.color.border,
            })}
          >
            <For each={props.chips}>
              {(chip) => (
                <div
                  class={ui({
                    flex: 1,
                    backgroundColor: v("--chip-background", "transparent"),
                  })}
                  style={{ "--chip-background": chip.value }}
                  title={`${chip.label}: ${toHex(chip.value) ?? chip.value}`}
                />
              )}
            </For>
          </div>
          <Show when={props.steps.length > 0}>
            <div class={ui({ display: "grid", gridTemplateColumns: 3, gap: tokens.spacing[2] })}>
              <For
                each={[
                  { label: "sunken", chip: recessed() },
                  { label: "surface", chip: page() },
                  { label: "raised", chip: raised() },
                ]}
              >
                {(item) => (
                  <div
                    class={ui({
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "start",
                      borderRadius: tokens.radius.sm,
                      borderWidth: tokens.border.width,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                      paddingInline: tokens.spacing[2],
                      paddingBlock: tokens.spacing[1],
                      backgroundColor: v("--surface-background", "transparent"),
                      color: v("--surface-foreground", tokens.color.text),
                    })}
                    style={{
                      "--surface-background": item.chip?.value,
                      "--surface-foreground": item.chip?.ink,
                    }}
                  >
                    <span class={ui({ textStyle: "caption" })}>{item.label}</span>
                    <span class={ui({ textStyle: "code" })}>
                      {toHex(item.chip?.value ?? "") ?? ""}
                    </span>
                  </div>
                )}
              </For>
            </div>
          </Show>
        </div>
      </Show>
    </ConcernCard>
  );
}

const SPECIMEN: Record<string, string> = {
  heading: DISPLAY,
  mono: "0123456789idarwin",
  body: PANGRAM,
  sans: PANGRAM,
  serif: PANGRAM,
};

function TypeCard(props: { faces: readonly Face[]; styles: number }) {
  return (
    <ConcernCard
      path={tokenChildPath("/type/styles")}
      title="Type"
      meta={`${props.styles} styles · faces · ramps`}
    >
      <Show
        when={props.faces.length > 0}
        fallback={
          <p class={MUTED}>No font families declared yet.</p>
        }
      >
        <div class={STACK_1}>
          <For each={props.faces.slice(0, 3)}>
            {(face) => (
              <div
                class={ui({
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "between",
                  gap: tokens.spacing[4],
                  borderRadius: tokens.radius.sm,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface,
                  paddingInline: tokens.spacing[2],
                  paddingBlock: tokens.spacing[1],
                })}
              >
                <code class={ui({ flexShrink: 0 })}>{face.slot}</code>
                <span
                  class={cx(
                    faceClass(face.paint),
                    ui({
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      textAlign: "right",
                    }),
                  )}
                >
                  {SPECIMEN[face.slot] ?? PANGRAM}
                </span>
              </div>
            )}
          </For>
        </div>
      </Show>
    </ConcernCard>
  );
}

function ShapeCard(props: { radius: readonly TokenRow[]; shadow: readonly TokenRow[] }) {
  const empty = () => props.radius.length + props.shadow.length === 0;
  return (
    <ConcernCard
      path={tokenChildPath("/style")}
      title="Style"
      meta={`${props.radius.length} radii · ${props.shadow.length} shadows`}
    >
      <Show
        when={!empty()}
        fallback={
          <p class={MUTED}>
            No radius or shadow steps declared yet.
          </p>
        }
      >
        <div class={STACK_1}>
          <div
            class={ui({
              display: "flex",
              alignItems: "center",
              gap: tokens.spacing[2],
              borderRadius: tokens.radius.md,
              backgroundColor: tokens.color.surface_sunken,
              padding: tokens.spacing[2],
            })}
          >
            <For each={props.radius.slice(0, 5)}>
              {(row) => (
                <div
                  class={ui({
                    display: "flex",
                    minWidth: 0,
                    flex: 1,
                    flexDirection: "column",
                    alignItems: "center",
                    gap: tokens.spacing[1],
                  })}
                >
                  <div
                    class={ui({
                      height: tokens.spacing[7],
                      width: "full",
                      borderWidth: tokens.border.width,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                      backgroundColor: tokens.color.surface_raised,
                      borderRadius: v("--shape-radius", tokens.radius.sm),
                    })}
                    style={{ "--shape-radius": `var(${row.variable})` }}
                    title={`${row.path}: ${row.value}`}
                  />
                  <code
                    class={ui({
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    })}
                  >
                    {row.path.split(".").pop()}
                  </code>
                </div>
              )}
            </For>
          </div>
          <Show when={props.shadow.length > 0}>
            <div
              class={ui({
                display: "flex",
                alignItems: "center",
                justifyContent: "between",
                gap: tokens.spacing[2],
                flexWrap: "wrap",
                textStyle: "caption",
                color: tokens.color.text_muted,
              })}
            >
              <span>Elevation steps</span>
              <div
                class={ui({
                  display: "flex",
                  alignItems: "center",
                  gap: tokens.spacing[2],
                  flexWrap: "wrap",
                })}
              >
                <For each={props.shadow}>{(row) => <code class={ui({ textStyle: "code" })}>{row.path.split(".").pop()}</code>}</For>
              </div>
            </div>
          </Show>
        </div>
      </Show>
    </ConcernCard>
  );
}

function SpaceCard(props: { steps: readonly TokenRow[]; fill: string | undefined }) {
  const longest = () => Math.max(1, ...props.steps.map((row) => toPx(row.value) ?? 0));

  return (
    <ConcernCard path={tokenChildPath("/spacing")} title="Spacing" meta={`${props.steps.length} scale steps`}>
      <Show
        when={props.steps.length > 0}
        fallback={
          <p class={MUTED}>No spacing steps declared yet.</p>
        }
      >
        <div class={STACK_1}>
          <div
            class={ui({
              display: "flex",
              height: tokens.spacing[14],
              alignItems: "end",
              gap: tokens.spacing[2],
              borderRadius: tokens.radius.md,
              backgroundColor: tokens.color.surface_sunken,
              padding: tokens.spacing[2],
            })}
          >
            <For each={props.steps}>
              {(row) => (
                <div
                  class={ui({
                    flex: 1,
                    borderRadius: tokens.radius.sm,
                    backgroundColor: v("--space-fill", "transparent"),
                    height: v("--space-height", pct(100)),
                  })}
                  style={{
                    "--space-fill": props.fill,
                    "--space-height": `${Math.max(12, ((toPx(row.value) ?? 0) / longest()) * 100)}%`,
                  }}
                  title={`${row.path}: ${row.value}`}
                />
              )}
            </For>
          </div>
          <div
            class={ui({
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "between",
              gap: tokens.spacing[1],
            })}
          >
            <For each={props.steps}>
              {(row) => <code class={ui({ textStyle: "code" })}>{row.path.split(".").pop()}</code>}
            </For>
          </div>
        </div>
      </Show>
    </ConcernCard>
  );
}

function MotionCard(props: { durations: readonly TokenRow[]; fill: string | undefined }) {
  const [run, setRun] = createSignal(0);

  return (
    <ConcernCard
      path={tokenChildPath("/motion")}
      title="Motion"
      meta={`${props.durations.length} durations · easings`}
    >
      <Show
        when={props.durations.length > 0}
        fallback={
          <p class={MUTED}>No motion durations declared yet.</p>
        }
      >
        <For each={[run()]}>
          {() => (
            <button
              type="button"
              class={cx(
                button({ tone: "bare" }),
                ui({
                  display: "flex",
                  width: "full",
                  flexDirection: "column",
                  alignItems: "stretch",
                  gap: tokens.spacing[1],
                  borderRadius: tokens.radius.md,
                  padding: tokens.spacing[1],
                  textAlign: "left",
                }),
              )}
              title="Replay duration curves"
              onClick={() => setRun(run() + 1)}
            >
              <For each={props.durations.slice(0, 4)}>
                {(row) => (
                  <div
                    class={ROW_2}
                  >
                    <code
                      class={ui({
                        width: tokens.spacing[12],
                        flexShrink: 0,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      })}
                    >
                      {row.path.split(".").pop()}
                    </code>
                    <div
                      class={ui({
                        height: tokens.spacing[5],
                        flex: 1,
                        overflow: "hidden",
                        borderRadius: tokens.radius.sm,
                        backgroundColor: tokens.color.surface_sunken,
                      })}
                    >
                      <div
                        class={ui({
                          display: "flex",
                          height: "full",
                          width: tokens.spacing[14],
                          alignItems: "center",
                          borderRadius: tokens.radius.sm,
                          paddingInline: tokens.spacing[2],
                          animationName: "fade-in",
                          backgroundColor: v("--motion-fill", "transparent"),
                          animationDuration: v("--motion-duration", 0),
                          animationFillMode: "both",
                        })}
                        style={{
                          "--motion-fill": props.fill,
                          "--motion-duration": row.value,
                        }}
                      >
                        <code class={ui({ flexShrink: 0 })}>{row.value}</code>
                      </div>
                    </div>
                  </div>
                )}
              </For>
            </button>
          )}
        </For>
      </Show>
    </ConcernCard>
  );
}

function IconsGroupCard(props: { steps: readonly TokenRow[] }) {
  return (
    <ConcernCard
      path={tokenChildPath("/icons")}
      title="Icons"
      meta={`${props.steps.length} sizes · vendored SVGs`}
    >
      <div class={STACK_1}>
        <div
          class={ui({
            display: "flex",
            alignItems: "center",
            justifyContent: "between",
            borderRadius: tokens.radius.md,
            borderWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            backgroundColor: tokens.color.surface,
            paddingInline: tokens.spacing[3],
            paddingBlock: tokens.spacing[2],
          })}
        >
          <div class={ROW_2}>
            <span
              class={cx(
                icon("sparkles"),
                ICON_MUTED,
              )}
              aria-hidden="true"
            />
            <span
              class={cx(
                icon("palette"),
                ICON_MUTED,
              )}
              aria-hidden="true"
            />
            <span
              class={cx(
                icon("type"),
                ICON_MUTED,
              )}
              aria-hidden="true"
            />
            <span
              class={cx(
                icon("layers"),
                ICON_MUTED,
              )}
              aria-hidden="true"
            />
            <span
              class={cx(
                icon("shield-check"),
                ICON_MUTED,
              )}
              aria-hidden="true"
            />
          </div>
          <span class={CAPTION_MUTED}>Lucide</span>
        </div>
        <Show when={props.steps.length > 0}>
          <div
            class={ui({
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "between",
              gap: tokens.spacing[2],
            })}
          >
            <For each={props.steps.slice(0, 3)}>
              {(row) => (
                <span class={CAPTION_MUTED}>
                  <code class={ui({ textStyle: "code" })}>{row.path.split(".").pop()}</code>{" "}
                  {row.value}
                </span>
              )}
            </For>
          </div>
        </Show>
      </div>
    </ConcernCard>
  );
}

function ComponentsCard(props: {
  samples: readonly ElementSample[];
  primitives: number;
  machines: number;
}) {
  return (
    <ConcernCard
      path={COMPONENTS_PATH}
      title="Components"
      meta={`${props.primitives} primitives · ${props.machines} machines`}
    >
      <div class={STACK_1}>
        <Show
          when={props.samples.length > 0}
          fallback={
            <p class={MUTED}>Loading component library…</p>
          }
        >
          <For each={props.samples.slice(0, 1)}>
            {(sample) => (
              <div
                class={ui({
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: tokens.spacing[2],
                  borderRadius: tokens.radius.md,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface,
                  paddingInline: tokens.spacing[3],
                  paddingBlock: tokens.spacing[2],
                })}
                innerHTML={sample.row.html}
              />
            )}
          </For>
        </Show>
        <div
          class={ui({
            display: "flex",
            alignItems: "center",
            justifyContent: "between",
            gap: tokens.spacing[4],
            textStyle: "caption",
            color: tokens.color.text_muted,
          })}
        >
          <A
            href={`${COMPONENTS_PATH}?kind=css`}
            class={LINK_MUTED}
          >
            Browse {props.primitives} CSS primitives →
          </A>
          <A
            href={`${COMPONENTS_PATH}?kind=spin`}
            class={LINK_MUTED}
          >
            Browse {props.machines} .spin components →
          </A>
        </div>
      </div>
    </ConcernCard>
  );
}

function DiagnosticsCard(props: { issueCount: number }) {
  return (
    <ConcernCard
      path={DIAGNOSTICS_PATH}
      title="Diagnostics"
      meta={props.issueCount === 0 ? "Theme checks passing" : `${props.issueCount} theme issues`}
    >
      <div class={STACK_1}>
        <div
          class={ui({
            display: "flex",
            alignItems: "center",
            justifyContent: "between",
            gap: tokens.spacing[4],
            borderRadius: tokens.radius.md,
            borderWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            backgroundColor: tokens.color.surface,
            paddingInline: tokens.spacing[3],
            paddingBlock: tokens.spacing[2],
          })}
        >
          <span class={CAPTION_MUTED}>
            WCAG contrast floors &amp; scale monotonic checks
          </span>
          <Badge tone={props.issueCount === 0 ? "primary" : "warning"}>
            {props.issueCount === 0
              ? "Theme passing"
              : `${props.issueCount} ${props.issueCount === 1 ? "issue" : "issues"}`}
          </Badge>
        </div>
        <div
          class={ui({
            display: "flex",
            alignItems: "center",
            justifyContent: "between",
            gap: tokens.spacing[4],
            textStyle: "caption",
            color: tokens.color.text_muted,
          })}
        >
          <span>Static source rules (oxlint / ESLint)</span>
          <A
            href={DIAGNOSTICS_PATH}
            class={LINK_MUTED}
          >
            Inspect diagnostics →
          </A>
        </div>
      </div>
    </ConcernCard>
  );
}
