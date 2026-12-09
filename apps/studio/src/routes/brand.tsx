/**
 * Brand management: identity, parent design language ($extends), authored layers
 * (tokens.json, the global reference.json), and runtime facets.
 */
import { createEffect, createMemo, createResource, createSignal, For, Show } from "solid-js";
import { A } from "@solidjs/router";
import { designLanguages } from "@spinjs/theme";
import {
  activeBrand,
  activeName,
  note,
  noteDiscarded,
  project,
  refetchBrand,
  refetchProject,
  refetchThemes,
  reloadFromDisk,
  revertToSaved,
  seed,
  setActiveName,
  setThemeTextFor,
  themeSummaries,
  themeText,
  type ThemeSummary,
  projectRole,
  projectTopology,
  projectWritable,
} from "../lib/store.ts";
import { refetchProjectThemes } from "../components/Settings.tsx";
import { PolicyCard } from "../components/PolicyCard.tsx";
import {
  copyTheme,
  initProject,
  listFacets,
  listProjectThemes,
  problemText,
  removeTheme,
  renameBrand,
} from "../lib/themes.ts";
import { addMode, authoredLeafCount, declaredModes, removeMode } from "../lib/theme.ts";
import { seedToken, themeCardMenuItems } from "../lib/overview.ts";
import { ensureDraftFontStyles, facesOf } from "../components/ThemePreview.tsx";
import { Badge, ConcernPage, Frame, Section } from "../components/Concern.tsx";
import { GenerateTheme } from "../components/GenerateTheme.tsx";
import { ch, cx, rem, sub, ui, vw } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { button, panel } from "@spinjs/primitives";

function ThemeCardMenu(props: {
  summary: ThemeSummary;
  onReload: () => void;
  onToggleMode: (mode: "light" | "dark", add: boolean) => void;
  onDuplicate: () => void;
  onDiscard: () => void;
  onDelete: () => void;
  writable: boolean;
  confirmingName: string | null;
}) {
  createEffect(() => {
    const text = seed(props.summary.name) ?? "";
    ensureDraftFontStyles(facesOf(text));
  });

  /** Only inspection survives a read-only upstream design system. */
  const items = createMemo(() => {
    const all = themeCardMenuItems(
      props.summary,
      seed(props.summary.name) ?? "",
      activeName(),
      props.confirmingName,
    );
    return props.writable ? all : all.filter((item) => item.value === "reload");
  });
  return (
    <studio-theme-menu
      prop:items={items()}
      on:select={(event: CustomEvent<{ value: string }>) => {
        const value = event.detail.value;
        if (!props.writable && value !== "reload") return;
        if (value === "reload") props.onReload();
        else if (value === "add-light") props.onToggleMode("light", true);
        else if (value === "remove-light") props.onToggleMode("light", false);
        else if (value === "add-dark") props.onToggleMode("dark", true);
        else if (value === "remove-dark") props.onToggleMode("dark", false);
        else if (value === "duplicate") props.onDuplicate();
        else if (value === "discard") props.onDiscard();
        else if (value === "delete") props.onDelete();
      }}
    />
  );
}
const LANGUAGE_CAPTIONS: Readonly<Record<string, string>> = {
  minimal: "Quiet surfaces, hairlines, nothing to prove.",
  material: "Tonal steps and ink that means it.",
  neobrutalist: "Hard offsets, loud borders, no apologies.",
  editorial: "Serif authority and column rhythm.",
  neumorphic: "Soft extrusion, one surface.",
  glassmorphic: "Translucent planes over depth.",
};

const LAYER_GUIDE: readonly {
  readonly file: string;
  readonly role: string;
  readonly description: string;
  readonly href: string;
  readonly linkLabel: string;
}[] = [
  {
    file: "tokens.json",
    role: "Brand identity",
    description:
      "Every token override the brand states: parent design language ($extends), font faces, named font.style.* tuples, semantic color roles with light/dark modes, element type assignments, per-primitive slots, and shape.",
    href: "/tokens/colors",
    linkLabel: "Edit in Tokens →",
  },
  {
    file: "../reference.json",
    role: "Reference scales",
    description:
      "Optional global raw color ramps (color.neutral.50–900) and spatial or typographic scale steps that semantic tokens alias. Composes under every brand.",
    href: "/tokens/spacing",
    linkLabel: "Edit scales →",
  },
];

export default function BrandPage() {
  const summaries = createMemo(() => themeSummaries());
  const localBrands = createMemo(() => summaries().filter((summary) => summary.file !== null));
  const brand = () => activeBrand();
  const [facets, { refetch: refetchFacets }] = createResource(listFacets);
  const layers = () => Object.entries(brand()?.layers ?? {});
  const [nextBrand, setNextBrand] = createSignal("");
  const [renameProblem, setRenameProblem] = createSignal<string | null>(null);
  const [facetModalOpen, setFacetModalOpen] = createSignal(false);
  const [confirming, setConfirming] = createSignal<string | null>(null);
  const [deleteProblems, setDeleteProblems] = createSignal<Record<string, string>>({});
  const readOnly = () => !projectWritable();
  const upstream = () => projectTopology()?.designSystem?.name ?? activeName();

  async function duplicate(theme: string): Promise<void> {
    try {
      const taken = new Set((await listProjectThemes()).map((item) => item.name));
      let next = `${theme}-copy`;
      for (let index = 2; taken.has(next); index++) {
        next = `${theme}-copy-${index}`;
      }
      const written = await copyTheme(theme, next);
      if (written.error !== null) {
        note(written.error);
        return;
      }
      refetchThemes();
      refetchProjectThemes();
      setActiveName(next);
      note(`${theme} duplicated to ${next}.`);
    } catch (err) {
      note(problemText(err));
    }
  }

  async function remove(theme: string): Promise<void> {
    if (confirming() !== theme) {
      setConfirming(theme);
      return;
    }
    try {
      const { error } = await removeTheme(theme);
      if (error !== null) {
        setDeleteProblems((prev) => ({ ...prev, [theme]: error }));
        setConfirming(null);
        return;
      }
      setDeleteProblems((prev) => {
        const next = { ...prev };
        delete next[theme];
        return next;
      });
      setConfirming(null);
      refetchThemes();
      refetchProjectThemes();
    } catch (err) {
      setDeleteProblems((prev) => ({ ...prev, [theme]: problemText(err) }));
      setConfirming(null);
    }
  }

  async function reload(theme: string): Promise<void> {
    try {
      const state = await reloadFromDisk(theme);
      refetchThemes();
      note(
        state === "changed"
          ? `${theme} changed on disk — the studio now shows the file.`
          : `${theme} reloaded from disk.`,
      );
    } catch (err) {
      note(problemText(err));
    }
  }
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

  function changeDesignLanguage(language: string): void {
    try {
      const parsed = JSON.parse(themeText()) as Record<string, unknown>;
      const next = JSON.stringify({ ...parsed, $extends: language }, null, 2) + "\n";
      if (setThemeTextFor(activeName(), next)) {
        note(`Design language set to ${language}. Save to persist.`);
      }
    } catch (err) {
      note(problemText(err));
    }
  }

  async function rename(): Promise<void> {
    const facts = brand();
    const root = project()?.root;
    const target = nextBrand().trim();
    if (facts === undefined || root === undefined || target === "") return;
    setRenameProblem(null);
    try {
      const renamed = await renameBrand(root, facts.name, target);
      if (renamed.error !== null) {
        setRenameProblem(renamed.error);
        return;
      }
      setNextBrand("");
      refetchProject();
      refetchThemes();
      refetchBrand();
      setActiveName(target);
      note(`Brand renamed to ${target}.`);
    } catch (err) {
      setRenameProblem(problemText(err));
    }
  }

  async function quickScaffold(): Promise<void> {
    const report = project();
    if (report === undefined) return;
    try {
      const made = await initProject(report.root, "default", "minimal");
      if (made.error !== null) {
        note(made.error);
        return;
      }
      refetchProject();
      refetchThemes();
      refetchProjectThemes();
      refetchBrand();
      setActiveName("default");
    } catch (err) {
      note(problemText(err));
    }
  }

  return (
    <ConcernPage
      title="Brand"
      note="Manage your brand identity in spin/<brand>/, its parent design language, authored token layers, and runtime facets."
    >
      <Show when={readOnly()}>
        <div
          class={cx(
            panel({}).root,
            ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] }),
          )}
          aria-label="Read-only brand policy"
        >
          <PolicyCard />
          <p class={ui({ color: tokens.color.text_muted })}>
            {projectRole() === "consumer" ? "Consumer app" : "Read-only project"} — brands and
            tokens come from {upstream()}. Inspect the layers and facets below; edits belong in the
            design system project.
          </p>
        </div>
      </Show>
      <Section
        title={brand()?.name ?? activeName()}
        fact={brand() !== undefined ? `spin/${brand()!.name}/` : "design language preview"}
        note="Your brand owns default light and dark modes directly and layers over a starting design language."
      >
        <Show
          when={brand() !== undefined || localBrands().length > 0}
          fallback={
            <Frame
              class={ui({
                display: "flex",
                flexDirection: "column",
                gap: tokens.spacing[4],
                padding: tokens.spacing[4],
              })}
            >
              <div
                class={ui({
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "between",
                  gap: tokens.spacing[4],
                  flexWrap: "wrap",
                })}
              >
                <div
                  class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}
                >
                  <span class={ui({ textStyle: "body-emphasized" })}>
                    No local brand directory in <code class={ui({ textStyle: "code" })}>spin/</code> yet
                  </span>
                  <p class={ui({ color: tokens.color.text_muted })}>
                    You are currently previewing the built-in <code class={ui({ textStyle: "code" })}>{activeName()}</code> design
                    language. Create a brand to write <code class={ui({ textStyle: "code" })}>spin/&lt;brand&gt;/tokens.json</code>.
                  </p>
                </div>
                <Show when={projectWritable()}>
                  <div
                    class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}
                  >
                    <A href="/init" role="button" class={button({ tone: "primary" })}>
                      Create your brand
                    </A>
                    <button
                      type="button"
                      class={button({ tone: "secondary" })}
                      onClick={() => void quickScaffold()}
                    >
                      Scaffold default brand
                    </button>
                  </div>
                </Show>
              </div>
            </Frame>
          }
        >
          <Frame
            class={ui({
              display: "flex",
              flexDirection: "column",
              gap: tokens.spacing[4],
              padding: tokens.spacing[4],
            })}
          >
            <div
              class={ui({
                display: "flex",
                alignItems: "center",
                justifyContent: "between",
                gap: tokens.spacing[4],
                flexWrap: "wrap",
              })}
            >
              <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
                <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
                  <span class={ui({ textStyle: "title" })}>{brand()?.name ?? activeName()}</span>
                  <Show when={currentExtends()}>
                    {(lang) => <Badge tone="primary">extends {lang()}</Badge>}
                  </Show>
                </div>
                <p class={ui({ color: tokens.color.text_muted })}>
                  Directory: <code class={ui({ textStyle: "code" })}>spin/{brand()?.name ?? activeName()}/</code>
                </p>
              </div>
              <Show when={projectWritable()}>
                <div
                  class={ui({
                    display: "flex",
                    alignItems: "center",
                    gap: tokens.spacing[2],
                    flexWrap: "wrap",
                  })}
                >
                  <Show when={brand()}>
                    <label
                      class={ui({
                        display: "flex",
                        flexDirection: "row",
                        flexWrap: "nowrap",
                        alignItems: "center",
                        gap: tokens.spacing[2],
                      })}
                    >
                      <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
                        Rename to
                      </span>
                      <input
                        type="text"
                        class={ui({ width: tokens.spacing[36] })}
                        placeholder="new-name"
                        aria-label="New brand name"
                        value={nextBrand()}
                        onInput={(event) => {
                          setNextBrand(event.currentTarget.value);
                          setRenameProblem(null);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") void rename();
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      class={button({ tone: "secondary", size: "sm" })}
                      onClick={() => void rename()}
                    >
                      Rename
                    </button>
                  </Show>
                  <A href="/init" role="button" class={button({ tone: "secondary", size: "sm" })}>
                    Create another brand
                  </A>
                </div>
              </Show>
            </div>
            <Show when={renameProblem()}>
              {(message) => (
                <p class={ui({ color: tokens.color.semantic.error })} role="alert">
                  {message()}
                </p>
              )}
            </Show>
            <Show when={localBrands().length > 1}>
              <div
                class={ui({
                  display: "flex",
                  flexDirection: "column",
                  gap: tokens.spacing[1],
                  borderTopWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  paddingTop: tokens.spacing[3],
                })}
              >
                <span
                  class={ui({ textStyle: "caption-emphasized", color: tokens.color.text_muted })}
                >
                  Brands in this project
                </span>
                <div class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[2] })}>
                  <For each={localBrands()}>
                    {(entry) => (
                      <button
                        type="button"
                        class={
                          entry.name === activeName()
                            ? button({ tone: "primary", size: "sm" })
                            : button({ tone: "secondary", size: "sm" })
                        }
                        onClick={() => setActiveName(entry.name)}
                      >
                        {entry.name}
                      </button>
                    )}
                  </For>
                </div>
              </div>
            </Show>
          </Frame>
        </Show>
      </Section>

      <Section
        title="Parent Design Language"
        fact={currentExtends() ?? "none"}
        note="The built-in design language ($extends) your brand layers over. Tokens omitted by your brand inherit from this design language."
      >
        <div
          class={ui({
            display: "grid",
            gap: tokens.spacing[3],
            gridTemplateColumns: { sm: 2, lg: 3 },
          })}
        >
          <For each={Object.keys(designLanguages)}>
            {(lang) => {
              const selected = () => currentExtends() === lang;
              return (
                <button
                  type="button"
                  aria-pressed={selected()}
                  disabled={readOnly()}
                  onClick={() => changeDesignLanguage(lang)}
                  class={cx(
                    button({ tone: "bare" }),
                    ui({
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "start",
                      gap: tokens.spacing[1],
                      borderRadius: tokens.radius.lg,
                      borderWidth: tokens.border.width,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                      backgroundColor: tokens.color.surface_raised,
                      padding: tokens.spacing[3],
                      textAlign: "left",
                      transitionProperty: "colors",
                      states: { hover: { borderColor: tokens.color.border_strong } },
                    }),
                    selected() && ui({ borderColor: tokens.color.primary, borderWidth: 2 }),
                  )}
                >
                  <div
                    class={ui({
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "between",
                      gap: tokens.spacing[4],
                      width: "full",
                    })}
                  >
                    <span class={ui({ textStyle: "label" })}>{lang}</span>
                    <Show when={selected()}>
                      <Badge tone="primary">$extends</Badge>
                    </Show>
                  </div>
                  <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
                    {LANGUAGE_CAPTIONS[lang] ?? ""}
                  </span>
                </button>
              );
            }}
          </For>
        </div>
      </Section>

      <div id="layers">
        <Section
          title="Brand Layers"
          fact={`${layers().length} ${layers().length === 1 ? "file" : "files"} on disk`}
          note="How spin/<brand>/ splits identity and reference scales."
        >
          <div
            class={ui({ display: "grid", gap: tokens.spacing[3], gridTemplateColumns: { sm: 2 } })}
          >
            <For each={LAYER_GUIDE}>
              {(item) => {
                const matching = () => layers().filter(([file]) => file === item.file);
                const authoredCount = () =>
                  matching().reduce(
                    (sum, [, doc]) => sum + authoredLeafCount(JSON.stringify(doc)),
                    0,
                  );
                return (
                  <Frame
                    class={ui({
                      display: "flex",
                      flexDirection: "column",
                      gap: tokens.spacing[2],
                      padding: tokens.spacing[4],
                    })}
                  >
                    <div
                      class={ui({
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "between",
                        gap: tokens.spacing[4],
                      })}
                    >
                      <code class={ui({ textStyle: "code" })}>{item.file}</code>
                      <Badge tone={matching().length > 0 ? "primary" : "info"}>
                        {matching().length > 0 ? `${authoredCount()} authored` : "inherited"}
                      </Badge>
                    </div>
                    <p class={ui({ color: tokens.color.text_muted })}>{item.description}</p>
                    <div class={ui({ marginTop: "auto", paddingTop: tokens.spacing[1] })}>
                      <A
                        href={item.href}
                        class={ui({
                          textStyle: "caption",
                          color: tokens.color.text,
                          textDecorationLine: "none",
                          states: { hover: { textDecorationLine: "underline" } },
                        })}
                      >
                        {item.linkLabel}
                      </A>
                    </div>
                  </Frame>
                );
              }}
            </For>
          </div>
        </Section>
      </div>

      <div id="facets">
        <Section
          title="Runtime Facets"
          fact={`${facets()?.length ?? 0} ${(facets()?.length ?? 0) === 1 ? "facet" : "facets"}`}
          note="Optional *.palette.json (data-palette) and *.spacing.json (data-spacing) overlays in spin/<brand>/themes/ that swap ink or density without duplicating typography or shape."
        >
          <Frame
            class={ui({
              display: "flex",
              flexDirection: "column",
              gap: tokens.spacing[4],
              padding: tokens.spacing[4],
            })}
          >
            <div
              class={ui({
                display: "flex",
                alignItems: "center",
                justifyContent: "between",
                gap: tokens.spacing[4],
                flexWrap: "wrap",
              })}
            >
              <p class={ui({ maxWidth: ch(65), color: tokens.color.text_muted })}>
                Add a palette facet when a section or user preference needs an alternative color
                scheme over your brand, or a spacing facet for compact/comfortable density.
              </p>
              <Show when={projectWritable()}>
                <button
                  type="button"
                  class={button({ tone: "secondary", size: "sm" })}
                  onClick={() => setFacetModalOpen(true)}
                >
                  New palette
                </button>
              </Show>
            </div>
            <Show
              when={(facets()?.length ?? 0) > 0}
              fallback={
                <p class={ui({ color: tokens.color.text_muted })}>
                  No facets declared in <code class={ui({ textStyle: "code" })}>spin/{brand()?.name ?? activeName()}/themes/</code>{" "}
                  yet.
                </p>
              }
            >
              <div
                class={ui({
                  borderTopWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  paddingTop: tokens.spacing[3],
                })}
              >
                <ul
                  class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}
                >
                  <For each={facets() ?? []}>
                    {(facet) => (
                      <li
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
                        <div
                          class={ui({
                            display: "flex",
                            alignItems: "center",
                            gap: tokens.spacing[2],
                          })}
                        >
                          <span class={ui({ textStyle: "label" })}>{facet.name}</span>
                          <code class={ui({ textStyle: "code" })}>
                            data-{facet.kind}="{facet.name}"
                          </code>
                        </div>
                        <Badge tone="info">{facet.kind}</Badge>
                      </li>
                    )}
                  </For>
                </ul>
              </div>
            </Show>
          </Frame>
        </Section>
      </div>
      <Show when={summaries().length > 1}>
        <Section
          title="Served Themes"
          fact={`${summaries().length} themes`}
          note="Themes served by this project's configuration and spin/ directory."
        >
          <div
            class={ui({
              display: "grid",
              gap: tokens.spacing[3],
              gridTemplateColumns: { sm: 2, lg: 3 },
            })}
          >
            <For each={summaries()}>
              {(summary) => {
                const cardInk = (): string | undefined => {
                  const text = seed(summary.name) ?? "";
                  if (declaredModes(text).length !== 1) return undefined;
                  return seedToken(text, "color.text") || undefined;
                };
                const cardMuted = (): string | undefined => {
                  const text = seed(summary.name) ?? "";
                  if (declaredModes(text).length !== 1) return undefined;
                  return seedToken(text, "color.text-muted") || cardInk();
                };
                return (
                  <article
                    data-testid="theme-card"
                    class={cx(
                      ui({
                        display: "flex",
                        minHeight: tokens.spacing[40],
                        flexDirection: "column",
                        gap: tokens.spacing[2],
                        borderRadius: tokens.radius.lg,
                        borderWidth: tokens.border.width,
                        borderStyle: "solid",
                        borderColor: tokens.color.border,
                        backgroundColor: tokens.color.surface_raised,
                        padding: tokens.spacing[3],
                      }),
                      summary.name === activeName() &&
                        ui({ borderColor: tokens.color.primary, borderWidth: 2 }),
                    )}
                    style={{
                      background:
                        declaredModes(seed(summary.name) ?? "").length === 1
                          ? seedToken(seed(summary.name) ?? "", "color.surface") || undefined
                          : undefined,
                      color: cardInk(),
                    }}
                  >
                    <div
                      class={ui({
                        display: "flex",
                        alignItems: "center",
                        gap: tokens.spacing[2],
                        flexWrap: "wrap",
                      })}
                    >
                      <button
                        type="button"
                        class={cx(
                          button({ tone: "bare" }),
                          ui({
                            minWidth: 0,
                            flex: 1,
                            justifyContent: "start",
                            textAlign: "left",
                            textStyle: "label",
                          }),
                        )}
                        style={{
                          "font-family": seedToken(
                            seed(summary.name) ?? "",
                            "font.family.heading",
                            "inherit",
                          ),
                          color: cardInk(),
                        }}
                        onClick={() => setActiveName(summary.name)}
                        aria-current={summary.name === activeName()}
                        title="Switch to this theme"
                      >
                        {summary.name}
                      </button>
                      <Show when={summary.dirty}>
                        <span
                          class={ui({
                            flexShrink: 0,
                            textStyle: "caption",
                            color: tokens.color.semantic.warning,
                          })}
                        >
                          unsaved
                        </span>
                      </Show>
                      <Show when={summary.state === "changed"}>
                        <span
                          class={ui({
                            flexShrink: 0,
                            textStyle: "caption",
                            color: tokens.color.semantic.warning,
                          })}
                          title="The file on disk is not what the studio wrote"
                        >
                          changed on disk
                        </span>
                      </Show>
                      <Show when={!summary.valid}>
                        <span
                          class={ui({
                            flexShrink: 0,
                            textStyle: "caption",
                            color: tokens.color.semantic.error,
                          })}
                        >
                          {summary.issues.length === 1
                            ? "1 issue"
                            : `${summary.issues.length} issues`}
                        </span>
                      </Show>
                      <ThemeCardMenu
                        summary={summary}
                        writable={projectWritable()}
                        onReload={() => void reload(summary.name)}
                        onToggleMode={(mode, add) => {
                          const text = seed(summary.name) ?? "";
                          try {
                            const next = add ? addMode(text, mode) : removeMode(text, mode);
                            if (setThemeTextFor(summary.name, next)) {
                              note(add ? `${mode} mode added.` : `${mode} mode removed.`);
                            }
                          } catch (err) {
                            note(problemText(err));
                          }
                        }}
                        onDuplicate={() => void duplicate(summary.name)}
                        onDiscard={() => {
                          revertToSaved(summary.name);
                          noteDiscarded(summary.name);
                        }}
                        onDelete={() => void remove(summary.name)}
                        confirmingName={confirming()}
                      />
                    </div>
                    <Show when={deleteProblems()[summary.name]}>
                      {(message) => (
                        <p class={ui({ color: tokens.color.semantic.error })} role="alert">
                          {message()}
                        </p>
                      )}
                    </Show>
                    <Show
                      when={summary.swatches.some((group) => group.chips.length > 0)}
                      fallback={
                        <p class={ui({ color: tokens.color.text_muted })}>
                          No palette declared yet.
                        </p>
                      }
                    >
                      <div
                        class={ui({
                          display: "flex",
                          flexDirection: "column",
                          gap: tokens.spacing[2],
                        })}
                      >
                        <For each={summary.swatches.filter((group) => group.chips.length > 0)}>
                          {(group) => (
                            <div
                              class={ui({
                                display: "flex",
                                alignItems: "center",
                                gap: tokens.spacing[2],
                              })}
                            >
                              <span
                                class={ui({
                                  width: tokens.spacing[10],
                                  flexShrink: 0,
                                  textStyle: "code",
                                  color: tokens.color.text_muted,
                                })}
                                style={{ color: cardMuted() }}
                              >
                                {group.mode}
                              </span>
                              <div
                                class={ui({
                                  display: "flex",
                                  height: tokens.spacing[6],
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
                                      class={ui({ flex: 1 })}
                                      style={{ background: chip.value }}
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
                    <span
                      class={ui({
                        marginTop: "auto",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        textStyle: "caption",
                        color: tokens.color.text_muted,
                      })}
                      style={{ color: cardMuted() }}
                    >
                      {summary.tokens} tokens · {summary.file ?? "the brand"}
                    </span>
                  </article>
                );
              }}
            </For>
          </div>
        </Section>
      </Show>

      <Show when={facetModalOpen() && projectWritable()}>
        <dialog
          aria-label="New palette"
          class={cx(
            panel({}).root,
            ui({
              display: "flex",
              flexDirection: "column",
              gap: tokens.spacing[4],
              width: rem(56),
              maxWidth: sub(vw(100), rem(2)),
            }),
          )}
          ref={(el: HTMLDialogElement) => {
            requestAnimationFrame(() => {
              if (el.isConnected && !el.open) el.showModal();
            });
          }}
          onClose={() => setFacetModalOpen(false)}
        >
          <GenerateTheme
            onDone={() => {
              setFacetModalOpen(false);
              void refetchFacets();
            }}
            onCancel={() => setFacetModalOpen(false)}
          />
        </dialog>
      </Show>
    </ConcernPage>
  );
}
