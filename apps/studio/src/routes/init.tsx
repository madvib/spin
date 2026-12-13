/**
 * Create your brand: the init sequence's four screens.
 *
 * One parent component holds all four screens' state — no route-per-step —
 * and each screen drives one brand procedure: create, setDesignLanguage,
 * setPalette, setType. The studio renders previews and drives the calls;
 * it owns no init logic. A brand that renders a finished page, unique by
 * construction.
 */
import { createEffect, createMemo, createResource, createSignal, For, Show } from "solid-js";
import { designLanguages, type DesignLanguageName, typeSuggestions } from "@spinjs/theme";
import { A, useNavigate } from "@solidjs/router";
import {
  project,
  refetchBrand,
  refetchProject,
  refetchThemes,
  setActiveName,
} from "../lib/store.ts";
import { refetchProjectThemes } from "../components/Settings.tsx";
import { spinClient } from "../lib/client.ts";
import { listProjectThemes, problemText } from "../lib/themes.ts";
import { loadIconCollections } from "../lib/icons.ts";
import { listPrimitives } from "../lib/primitives.ts";
import type { IconCollection } from "../lib/icons.ts";
import type { CatalogFont } from "../lib/fonts.ts";
import { fontDeclarationFor, injectFontFaces } from "../lib/fonts.ts";
import { ThemePreview } from "../components/ThemePreview.tsx";
import { FamilyField } from "../components/FamilyField.tsx";
import ColorField from "../components/ColorField.tsx";
import { ConcernPage, Section } from "../components/Concern.tsx";
import { ch, cx, inset, pct, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { button } from "spin/primitives";

const TITLES = ["Brand", "Design language", "Color", "Type and icons", "Primitives"];

const NAME_PATTERN = /^[a-z0-9-]+$/;

/** One line of character per design language, in the chooser's words. */
const LANGUAGE_CAPTIONS: Readonly<Record<string, string>> = {
  minimal: "Quiet surfaces, hairlines, nothing to prove.",
  material: "Tonal steps and ink that means it.",
  neobrutalist: "Hard offsets, loud borders, no apologies.",
  neumorphic: "Soft extrude, light that comes from inside.",
  editorial: "Print on screen: serif display, hairline rules.",
  glassmorphic: "Frosted layers floating over the page.",
};

export default function InitPage() {
  const navigate = useNavigate();
  const [step, setStep] = createSignal(0);
  const [name, setName] = createSignal("");
  const [nameTouched, setNameTouched] = createSignal(false);
  const [description, setDescription] = createSignal("");
  const [logo, setLogo] = createSignal<{ name: string; svg: string } | undefined>(undefined);
  const [language, setLanguage] = createSignal("minimal");
  const [primary, setPrimary] = createSignal("#c8102e");
  const [neutral, setNeutral] = createSignal("");
  const [modes, setModes] = createSignal<"light" | "dark" | "both">("both");
  const [primitiveNames] = createResource(async () =>
    (await listPrimitives()).filter((entry) => entry.kind === "css").map((entry) => entry.name),
  );
  const [selectedPrimitives, setSelectedPrimitives] = createSignal<ReadonlySet<string>>(new Set());
  createEffect(() => {
    const names = primitiveNames();
    if (names !== undefined && selectedPrimitives().size === 0 && names.length > 0) {
      setSelectedPrimitives(new Set(names));
    }
  });
  const [faces, setFaces] = createSignal<{ display?: string; body?: string; mono?: string }>({});
  const [suggestion, setSuggestion] = createSignal<string | undefined>(undefined);
  const [icons, setIcons] = createSignal<string | undefined>(undefined);
  const [stroke, setStroke] = createSignal<string | undefined>(undefined);
  const [problem, setProblem] = createSignal<string | null>(null);
  const [busy, setBusy] = createSignal(false);

  const [existing] = createResource(listProjectThemes);
  const taken = createMemo(() => new Set((existing() ?? []).map((theme) => theme.name)));
  const nameError = createMemo((): string | undefined => {
    const value = name().trim();
    if (value === "") return "Name the brand.";
    if (!NAME_PATTERN.test(value)) return "Lowercase letters, digits, and dashes.";
    if (taken().has(value)) return `A brand named ${value} already exists.`;
    return undefined;
  });

  // Package mode: the design system is consumed by name (`@acme/ds/tokens`)
  // instead of the co-located `spin/*` spellings. The name defaults from
  // the brand until edited; the server validates the same shape again.
  const SPECIFIER_PREFIX_RE = /^(@[A-Za-z0-9][\w.-]*\/)?[A-Za-z0-9][\w.-]*$/;
  const [dsMode, setDsMode] = createSignal<"app" | "package">("app");
  const [pkgName, setPkgName] = createSignal("");
  const [pkgTouched, setPkgTouched] = createSignal(false);
  const effectivePkgName = createMemo((): string => {
    if (pkgTouched()) return pkgName().trim();
    const brand = name().trim();
    return brand === "" ? "" : `@${brand}/ds`;
  });
  const pkgError = createMemo((): string | undefined => {
    if (dsMode() !== "package") return undefined;
    const value = effectivePkgName();
    if (value === "") return "Name the package, e.g. @acme/ds.";
    if (!SPECIFIER_PREFIX_RE.test(value) || value.includes("..") || value.endsWith(".")) {
      return "A package name like @acme/ds.";
    }
    return undefined;
  });

  const languages = createMemo(() =>
    (Object.keys(designLanguages) as DesignLanguageName[]).map((key) => ({
      name: key,
      text: JSON.stringify(designLanguages[key]),
      caption: LANGUAGE_CAPTIONS[key] ?? "",
    })),
  );

  const suggestions = createMemo(() => typeSuggestions());
  const [collections] = createResource(loadIconCollections);

  async function run(
    label: string,
    call: () => Promise<{ error: string | null }>,
  ): Promise<boolean> {
    setBusy(true);
    setProblem(null);
    try {
      const outcome = await call();
      if (outcome.error !== null) {
        setProblem(outcome.error);
        return false;
      }
      return true;
    } catch (err) {
      setProblem(`${label}: ${problemText(err)}`);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function create(): Promise<void> {
    const root = project()?.root;
    if (root === undefined || nameError() !== undefined) return;
    const client = await spinClient();
    const trim = name().trim();
    const ok = await run("Create brand", () =>
      client.project.brand
        .create({
          root,
          name: trim,
          ...(description().trim() === "" ? {} : { description: description().trim() }),
          ...(dsMode() === "package"
            ? { specifierPrefix: effectivePkgName() }
            : {}),
        })
        .then((result) => ({ error: result.error })),
    );
    if (!ok) return;
    setStep(1);
  }

  async function chooseLanguage(): Promise<void> {
    const root = project()?.root;
    if (root === undefined) return;
    const client = await spinClient();
    const ok = await run("Set design language", () =>
      client.project.brand
        .setDesignLanguage({
          root,
          brand: name().trim(),
          language: language(),
        })
        .then((result) => ({ error: result.error })),
    );
    if (ok) setStep(2);
  }

  async function seedPalette(): Promise<void> {
    const root = project()?.root;
    if (root === undefined) return;
    const client = await spinClient();
    const ok = await run("Set palette", () =>
      client.project.brand
        .setPalette({
          root,
          brand: name().trim(),
          primary: primary(),
          ...(neutral().trim() === "" ? {} : { neutral: neutral().trim() }),
        })
        .then((result) => ({ error: result.error })),
    );
    if (ok) setStep(3);
  }

  async function resetPalette(): Promise<void> {
    const root = project()?.root;
    if (root === undefined) return;
    const client = await spinClient();
    await run("Reset palette", () =>
      client.project.brand
        .setPalette({
          root,
          brand: name().trim(),
          primary: primary(),
        })
        .then((result) => ({ error: result.error })),
    );
  }

  async function finish(): Promise<void> {
    const root = project()?.root;
    if (root === undefined) return;
    const client = await spinClient();
    const seeded = await run("Seed primitives", () =>
      client.project
        .seedPrimitives({ root, names: [...selectedPrimitives()] })
        .then((result) => ({ error: result.error })),
    );
    if (!seeded) return;
    const held = faces();
    const ok = await run("Set type", () =>
      client.project.brand
        .setType({
          root,
          brand: name().trim(),
          ...(suggestion() === undefined ? {} : { suggestion: suggestion() }),
          ...(held.display === undefined ? {} : { display: held.display }),
          ...(held.body === undefined ? {} : { body: held.body }),
          ...(held.mono === undefined ? {} : { mono: held.mono }),
          ...(icons() === undefined ? {} : { icons: icons() }),
          ...(stroke() === undefined ? {} : { stroke: stroke() }),
        })
        .then((result) => ({ error: result.error })),
    );
    if (!ok) return;
    refetchProject();
    refetchThemes();
    refetchProjectThemes();
    refetchBrand();
    setActiveName(name().trim());
    navigate("/");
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
          gap: tokens.spacing[8],
          maxWidth: rem(72),
        })}
      >
        <ConcernPage title="Create your brand">
          <ol
            class={ui({
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: tokens.spacing[2],
            })}
            aria-label="Brand steps"
          >
            <For each={TITLES}>
              {(title, index) => (
                <li
                  class={ui({
                    display: "flex",
                    flex: "none",
                    alignItems: "center",
                    gap: tokens.spacing[2],
                  })}
                >
                  <span
                    class={cx(
                      ui({
                        display: "grid",
                        height: tokens.spacing[8],
                        width: tokens.spacing[8],
                        flexShrink: 0,
                        placeItems: "center",
                        borderRadius: tokens.radius.full,
                        borderWidth: tokens.border.width_2,
                        borderStyle: "solid",
                        borderColor: tokens.color.border,
                        textStyle: "body-emphasized",
                      }),
                      index() <= step()
                        ? ui({
                            borderColor: tokens.color.primary,
                            backgroundColor: tokens.color.primary,
                            color: tokens.color.on_primary,
                          })
                        : ui({
                            backgroundColor: tokens.color.surface_raised,
                            color: tokens.color.text_muted,
                          }),
                    )}
                    aria-current={index() === step() ? "step" : undefined}
                  >
                    {index() + 1}
                  </span>
                  <span class={ui({ whiteSpace: "nowrap", textStyle: "caption-emphasized" })}>
                    {title}
                  </span>
                </li>
              )}
            </For>
          </ol>

          <Show when={problem()}>
            {(message) => (
              <p class={ui({ color: tokens.color.semantic.error })} role="alert">
                {message()}
              </p>
            )}
          </Show>

          <Show when={step() === 0}>
            <BrandScreen
              name={name()}
              description={description()}
              logo={logo()}
              nameError={nameTouched() ? nameError() : undefined}
              dsMode={dsMode()}
              pkgName={effectivePkgName()}
              pkgError={pkgError()}
              canContinue={nameError() === undefined && pkgError() === undefined}
              busy={busy()}
              onName={(value) => {
                setName(value);
                if (value.trim() !== "") setNameTouched(true);
              }}
              onBlurName={() => setNameTouched(true)}
              onDsMode={setDsMode}
              onPkgName={(value) => {
                setPkgName(value);
                setPkgTouched(true);
              }}
              onDescription={setDescription}
              onLogo={setLogo}
              onContinue={() => void create()}
            />
          </Show>
          <Show when={step() === 1}>
            <LanguageScreen
              languages={languages()}
              language={language()}
              busy={busy()}
              onPick={setLanguage}
              onBack={() => setStep(0)}
              onContinue={() => void chooseLanguage()}
            />
          </Show>
          <Show when={step() === 2}>
            <ColorScreen
              languageText={languages().find((entry) => entry.name === language())?.text ?? ""}
              primary={primary()}
              neutral={neutral()}
              modes={modes()}
              busy={busy()}
              onPrimary={setPrimary}
              onNeutral={setNeutral}
              onModes={setModes}
              onReset={() => void resetPalette()}
              onBack={() => setStep(1)}
              onContinue={() => void seedPalette()}
            />
          </Show>
          <Show when={step() === 3}>
            <TypeScreen
              suggestions={suggestions()}
              faces={faces()}
              suggestion={suggestion()}
              icons={icons()}
              stroke={stroke()}
              collections={collections() ?? []}
              busy={busy()}
              onFaces={setFaces}
              onSuggestion={setSuggestion}
              onIcons={setIcons}
              onStroke={setStroke}
              onBack={() => setStep(2)}
              onFinish={() => setStep(4)}
            />
          </Show>
          <Show when={step() === 4}>
            <PrimitivesScreen
              names={primitiveNames() ?? []}
              selected={selectedPrimitives()}
              busy={busy()}
              onToggle={(name) => {
                const next = new Set(selectedPrimitives());
                if (next.has(name)) next.delete(name);
                else next.add(name);
                setSelectedPrimitives(next);
              }}
              onBack={() => setStep(3)}
              onFinish={() => void finish()}
            />
          </Show>
        </ConcernPage>
      </div>
    </div>
  );
}

function BrandScreen(props: {
  name: string;
  description: string;
  logo: { name: string; svg: string } | undefined;
  nameError: string | undefined;
  dsMode: "app" | "package";
  pkgName: string;
  pkgError: string | undefined;
  canContinue: boolean;
  busy: boolean;
  onName: (value: string) => void;
  onBlurName: () => void;
  onDsMode: (mode: "app" | "package") => void;
  onPkgName: (value: string) => void;
  onDescription: (value: string) => void;
  onLogo: (logo: { name: string; svg: string } | undefined) => void;
  onContinue: () => void;
}) {
  return (
    <Section title="The brand" fact="identity, not tokens">
      <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
        <label class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
          Name
          <input
            type="text"
            class={ui({ width: tokens.spacing[36] })}
            aria-label="Brand name"
            placeholder="acme"
            value={props.name}
            onInput={(event) => props.onName(event.currentTarget.value)}
            onBlur={() => props.onBlurName()}
          />
        </label>
        <div class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
          {props.name.trim() === "" ? "spin/<name>/" : `spin/${props.name.trim()}/`}
        </div>
        <Show when={props.nameError}>
          {(error) => (
            <p class={ui({ color: tokens.color.semantic.error })} role="alert">
              {error()}
            </p>
          )}
        </Show>
        <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
          <span>Where the design system lives</span>
          <div class={ui({ display: "grid", gap: tokens.spacing[3], gridTemplateColumns: { sm: 2 } })}>
            <button
              type="button"
              class={cx(
                button({ tone: "bare" }),
                ui({
                  display: "flex",
                  flexDirection: "column",
                  gap: tokens.spacing[1],
                  borderRadius: tokens.radius.lg,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  padding: tokens.spacing[3],
                  textAlign: "left",
                }),
                props.dsMode === "app"
                  ? ui({ borderColor: tokens.color.primary })
                  : undefined,
              )}
              aria-pressed={props.dsMode === "app"}
              onClick={() => props.onDsMode("app")}
            >
              <span class={ui({ display: "block", textStyle: "label" })}>This app only</span>
              <span class={ui({ display: "block", textStyle: "caption", color: tokens.color.text_muted })}>
                The design system lives in spin/ in this project.
              </span>
            </button>
            <button
              type="button"
              class={cx(
                button({ tone: "bare" }),
                ui({
                  display: "flex",
                  flexDirection: "column",
                  gap: tokens.spacing[1],
                  borderRadius: tokens.radius.lg,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  padding: tokens.spacing[3],
                  textAlign: "left",
                }),
                props.dsMode === "package"
                  ? ui({ borderColor: tokens.color.primary })
                  : undefined,
              )}
              aria-pressed={props.dsMode === "package"}
              onClick={() => props.onDsMode("package")}
            >
              <span class={ui({ display: "block", textStyle: "label" })}>Share as a package</span>
              <span class={ui({ display: "block", textStyle: "caption", color: tokens.color.text_muted })}>
                Other apps import it by name.
              </span>
            </button>
          </div>
          <Show when={props.dsMode === "package"}>
            <label class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
              Package name
              <input
                type="text"
                class={ui({ width: tokens.spacing[36] })}
                aria-label="Design system package name"
                placeholder="@acme/ds"
                value={props.pkgName}
                onInput={(event) => props.onPkgName(event.currentTarget.value)}
              />
            </label>
            <Show when={props.pkgError}>
              {(error) => (
                <p class={ui({ color: tokens.color.semantic.error })} role="alert">
                  {error()}
                </p>
              )}
            </Show>
          </Show>
        </div>
        <label class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
          Description
          <textarea
            rows={2}
            class={ui({ width: "full" })}
            aria-label="Brand description"
            placeholder="What this brand is for."
            value={props.description}
            onInput={(event) => props.onDescription(event.currentTarget.value)}
          />
        </label>
        <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
          <span>Logo</span>
          <label
            class={ui({
              display: "flex",
              cursor: "pointer",
              alignItems: "center",
              gap: tokens.spacing[2],
              borderRadius: tokens.radius.md,
              borderWidth: tokens.border.width,
              borderStyle: "dashed",
              borderColor: tokens.color.border,
              padding: tokens.spacing[3],
            })}
          >
            Drop an SVG here, or pick one
            <input
              type="file"
              accept=".svg,image/svg+xml"
              class={ui({
                position: "absolute",
                width: 1,
                height: 1,
                overflow: "hidden",
                whiteSpace: "nowrap",
                clipPath: inset(pct(50)),
              })}
              onChange={async (event) => {
                const file = event.currentTarget.files?.[0];
                if (file === undefined) return;
                props.onLogo({ name: file.name, svg: await file.text() });
              }}
            />
          </label>
          <Show when={props.logo}>
            {(held) => (
              <div
                class={ui({
                  display: "block",
                  height: tokens.spacing[12],
                  width: tokens.spacing[12],
                  overflow: "hidden",
                  borderRadius: tokens.radius.md,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface,
                })}
                title={held().name}
                innerHTML={held().svg}
              />
            )}
          </Show>
        </div>
        <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[4] })}>
          <button
            type="button"
            class={button({ tone: "primary" })}
            disabled={!props.canContinue || props.busy}
            onClick={props.onContinue}
          >
            Continue
          </button>
          <A href="/">I&apos;ll do this later</A>
        </div>
      </div>
    </Section>
  );
}

function LanguageScreen(props: {
  languages: readonly { name: string; text: string; caption: string }[];
  language: string;
  busy: boolean;
  onPick: (name: string) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  return (
    <Section title="Design language" fact="pick one look">
      <div class={ui({ display: "grid", gap: tokens.spacing[3], gridTemplateColumns: { sm: 2 } })}>
        <For each={props.languages}>
          {(entry) => (
            <button
              type="button"
              class={cx(
                button({ tone: "bare" }),
                ui({
                  display: "flex",
                  flexDirection: "column",
                  gap: tokens.spacing[2],
                  borderRadius: tokens.radius.lg,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  padding: tokens.spacing[3],
                  textAlign: "left",
                }),
                props.language === entry.name
                  ? ui({ borderColor: tokens.color.primary })
                  : undefined,
              )}
              aria-pressed={props.language === entry.name}
              onClick={() => props.onPick(entry.name)}
            >
              <ThemePreview text={entry.text} name={entry.name} static />
              <span
                class={ui({ display: "block", textTransform: "capitalize", textStyle: "label" })}
              >
                {entry.name}
              </span>
              <span
                class={ui({
                  display: "block",
                  textStyle: "caption",
                  color: tokens.color.text_muted,
                })}
              >
                {entry.caption}
              </span>
            </button>
          )}
        </For>
      </div>
      <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
        <button type="button" class={button({ tone: "secondary" })} onClick={props.onBack}>
          Back
        </button>
        <button type="button" class={button({})} disabled={props.busy} onClick={props.onContinue}>
          Continue
        </button>
      </div>
    </Section>
  );
}

function ColorScreen(props: {
  languageText: string;
  primary: string;
  neutral: string;
  modes: "light" | "dark" | "both";
  busy: boolean;
  onPrimary: (value: string) => void;
  onNeutral: (value: string) => void;
  onModes: (modes: "light" | "dark" | "both") => void;
  onReset: () => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  return (
    <Section title="Color" fact="one primary seeds the palette">
      <div class={ui({ display: "grid", gap: tokens.spacing[6], gridTemplateColumns: { md: 2 } })}>
        <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
          <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
            <label
              class={ui({
                display: "flex",
                flexDirection: "row",
                flexWrap: "nowrap",
                alignItems: "center",
                gap: tokens.spacing[2],
              })}
            >
              Primary
              <input
                type="text"
                class={ui({ width: tokens.spacing[36] })}
                aria-label="Primary color"
                value={props.primary}
                onInput={(event) => props.onPrimary(event.currentTarget.value)}
              />
            </label>
            <ColorField
              value={props.primary}
              onCommit={(value) => {
                props.onPrimary(value);
                return true;
              }}
              bare
            />
          </div>
          <label
            class={ui({
              display: "flex",
              flexDirection: "row",
              flexWrap: "nowrap",
              alignItems: "center",
              gap: tokens.spacing[2],
            })}
          >
            Neutral seed
            <input
              type="text"
              class={ui({ width: tokens.spacing[36] })}
              aria-label="Neutral seed"
              placeholder="Paper and charcoal follow the primary"
              value={props.neutral}
              onInput={(event) => props.onNeutral(event.currentTarget.value)}
            />
          </label>
          <div
            class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}
            role="group"
            aria-label="Modes"
          >
            <For each={["light", "dark", "both"] as const}>
              {(choice) => (
                <button
                  type="button"
                  class={cx(
                    button({ tone: "secondary", size: "sm" }),
                    props.modes === choice
                      ? ui({ borderColor: tokens.color.primary })
                      : undefined,
                  )}
                  aria-pressed={props.modes === choice}
                  onClick={() => props.onModes(choice)}
                >
                  {choice}
                </button>
              )}
            </For>
          </div>
          <button
            type="button"
            class={cx(
              button({ tone: "bare" }),
              ui({ alignSelf: "start", padding: 0, color: tokens.color.text_muted }),
            )}
            onClick={props.onReset}
          >
            Use the design language palette
          </button>
        </div>
        <ThemePreview text={props.languageText} name="preview" static />
      </div>
      <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
        <button type="button" class={button({ tone: "secondary" })} onClick={props.onBack}>
          Back
        </button>
        <button type="button" class={button({})} disabled={props.busy} onClick={props.onContinue}>
          Continue
        </button>
      </div>
    </Section>
  );
}

function TypeScreen(props: {
  suggestions: readonly {
    language: string;
    display: string;
    body: string;
    mono: string;
    ratio: number;
  }[];
  faces: { display?: string; body?: string; mono?: string };
  suggestion: string | undefined;
  icons: string | undefined;
  stroke: string | undefined;
  collections: readonly IconCollection[];
  busy: boolean;
  onFaces: (faces: { display?: string; body?: string; mono?: string }) => void;
  onSuggestion: (suggestion: string | undefined) => void;
  onIcons: (icons: string | undefined) => void;
  onStroke: (stroke: string | undefined) => void;
  onBack: () => void;
  onFinish: () => void;
}) {
  const [query, setQuery] = createSignal("");
  const [custom, setCustom] = createSignal<readonly CatalogFont[]>([]);
  createEffect(() => {
    const needle = query().trim();
    if (needle === "") {
      setCustom([]);
      return;
    }
    let live = true;
    void spinClient()
      .then((client) => client.fonts.catalog({ query: needle }))
      .then((listed) => {
        if (!live) return;
        const fonts = (listed as readonly CatalogFont[]).slice(0, 6);
        injectFontFaces(fonts.map((font) => fontDeclarationFor(font)));
        setCustom(fonts);
      });
    return () => {
      live = false;
    };
  });
  return (
    <Section title="Type and icons" fact="faces, then the stroke beside them">
      <div class={ui({ display: "grid", gap: tokens.spacing[3], gridTemplateColumns: { sm: 2 } })}>
        <For each={props.suggestions}>
          {(entry) => (
            <button
              type="button"
              class={cx(
                button({ tone: "bare" }),
                ui({
                  display: "flex",
                  flexDirection: "column",
                  gap: tokens.spacing[2],
                  borderRadius: tokens.radius.lg,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  padding: tokens.spacing[3],
                  textAlign: "left",
                }),
                props.suggestion === entry.language
                  ? ui({ borderColor: tokens.color.primary })
                  : undefined,
              )}
              aria-pressed={props.suggestion === entry.language}
              onClick={() => {
                props.onSuggestion(entry.language);
                props.onFaces({});
              }}
            >
              <span
                class={ui({ display: "block", textStyle: "label", textTransform: "capitalize" })}
              >
                {entry.language}
              </span>
              <span
                class={ui({
                  display: "block",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  textStyle: "title",
                })}
                style={{ "font-family": entry.display }}
              >
                Ag
              </span>
              <span
                class={ui({
                  display: "block",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  textStyle: "body",
                })}
                style={{ "font-family": entry.body }}
              >
                The quick brown fox jumps over the lazy dog.
              </span>
              <span
                class={ui({
                  display: "block",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  textStyle: "code",
                })}
                style={{ "font-family": entry.mono }}
              >
                const brand = true;
              </span>
            </button>
          )}
        </For>
      </div>
      <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
        <label
          class={ui({
            display: "flex",
            flexDirection: "row",
            flexWrap: "nowrap",
            alignItems: "center",
            gap: tokens.spacing[2],
          })}
        >
          Or search for a face
          <input
            type="text"
            class={ui({ width: tokens.spacing[36] })}
            aria-label="Search faces"
            placeholder="Inter, Fraunces"
            value={query()}
            onInput={(event) => setQuery(event.currentTarget.value)}
          />
        </label>
        <Show when={custom().length > 0}>
          <ul class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
            <For each={custom()}>
              {(font) => (
                <li
                  class={ui({
                    display: "flex",
                    alignItems: "center",
                    gap: tokens.spacing[2],
                    flexWrap: "wrap",
                  })}
                >
                  <button
                    type="button"
                    class={button({ tone: "secondary", size: "sm" })}
                    onClick={() => {
                      props.onSuggestion(undefined);
                      props.onFaces({
                        ...props.faces,
                        body: `"${font.family}", ui-sans-serif, system-ui, sans-serif`,
                      });
                    }}
                  >
                    {font.family}
                  </button>
                  <span
                    style={{
                      "font-family": `"${font.family}", ui-sans-serif, system-ui, sans-serif`,
                    }}
                  >
                    {font.category}
                  </span>
                </li>
              )}
            </For>
          </ul>
        </Show>
        <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
          <span class={ui({ textStyle: "caption-emphasized", color: tokens.color.text_muted })}>
            Custom faces
          </span>
          <label
            class={ui({
              display: "flex",
              flexDirection: "row",
              flexWrap: "nowrap",
              alignItems: "center",
              gap: tokens.spacing[2],
            })}
          >
            Display
            <div class={ui({ minWidth: 0, flex: 1 })}>
              <FamilyField
                value={props.faces.display ?? ""}
                label="Display face"
                onCommit={(stack) => {
                  props.onSuggestion(undefined);
                  props.onFaces({ ...props.faces, display: stack });
                }}
              />
            </div>
          </label>
          <label
            class={ui({
              display: "flex",
              flexDirection: "row",
              flexWrap: "nowrap",
              alignItems: "center",
              gap: tokens.spacing[2],
            })}
          >
            Body
            <div class={ui({ minWidth: 0, flex: 1 })}>
              <FamilyField
                value={props.faces.body ?? ""}
                label="Body face"
                onCommit={(stack) => {
                  props.onSuggestion(undefined);
                  props.onFaces({ ...props.faces, body: stack });
                }}
              />
            </div>
          </label>
          <label
            class={ui({
              display: "flex",
              flexDirection: "row",
              flexWrap: "nowrap",
              alignItems: "center",
              gap: tokens.spacing[2],
            })}
          >
            Mono
            <div class={ui({ minWidth: 0, flex: 1 })}>
              <FamilyField
                value={props.faces.mono ?? ""}
                label="Mono face"
                onCommit={(stack) => {
                  props.onSuggestion(undefined);
                  props.onFaces({ ...props.faces, mono: stack });
                }}
              />
            </div>
          </label>
        </div>
        <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
          <span class={ui({ textStyle: "caption-emphasized", color: tokens.color.text_muted })}>
            Icons
          </span>
          <div
            class={ui({
              display: "flex",
              alignItems: "center",
              gap: tokens.spacing[2],
              flexWrap: "wrap",
            })}
            role="group"
            aria-label="Icon collection"
          >
            <For each={props.collections}>
              {(collection) => (
                <button
                  type="button"
                  class={cx(
                    button({ tone: "secondary", size: "sm" }),
                    props.icons === collection.prefix
                      ? ui({ borderColor: tokens.color.primary })
                      : undefined,
                  )}
                  aria-pressed={props.icons === collection.prefix}
                  onClick={() => props.onIcons(collection.prefix)}
                >
                  {collection.name}
                </button>
              )}
            </For>
          </div>
          <div
            class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}
            role="group"
            aria-label="Icon stroke"
          >
            <For each={["outline", "filled"] as const}>
              {(choice) => (
                <button
                  type="button"
                  class={cx(
                    button({ tone: "secondary", size: "sm" }),
                    props.stroke === choice
                      ? ui({ borderColor: tokens.color.primary })
                      : undefined,
                  )}
                  aria-pressed={props.stroke === choice}
                  onClick={() => props.onStroke(choice)}
                >
                  {choice}
                </button>
              )}
            </For>
          </div>
        </div>
      </div>
      <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
        <button type="button" class={button({ tone: "secondary" })} onClick={props.onBack}>
          Back
        </button>
        <button type="button" class={button({})} disabled={props.busy} onClick={props.onFinish}>
          Create brand
        </button>
      </div>
    </Section>
  );
}

/** The primitives step: adopt Spin's shipped set by re-export, all by default. */
function PrimitivesScreen(props: {
  names: readonly string[];
  selected: ReadonlySet<string>;
  busy: boolean;
  onToggle: (name: string) => void;
  onBack: () => void;
  onFinish: () => void;
}) {
  return (
    <Section title="Primitives">
      <p class={ui({ maxWidth: ch(65) })}>
        Spin's shipped primitives, adopted by this design system as re-exports. Vendor one later
        with <code class={ui({ textStyle: "code" })}>spin primitive copy</code> to customize it — until then it always
        tracks the shipped definition.
      </p>
      <div
        class={ui({
          display: "flex",
          flexWrap: "wrap",
          gap: tokens.spacing[2],
          marginBlock: tokens.spacing[3],
        })}
      >
        <For each={props.names}>
          {(name) => (
            <label class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[1] })}>
              <input
                type="checkbox"
                checked={props.selected.has(name)}
                onChange={() => props.onToggle(name)}
              />
              {name}
            </label>
          )}
        </For>
      </div>
      <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
        <button type="button" class={button({ tone: "secondary" })} onClick={props.onBack}>
          Back
        </button>
        <button type="button" class={button({})} disabled={props.busy} onClick={props.onFinish}>
          Create brand
        </button>
      </div>
    </Section>
  );
}
