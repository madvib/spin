/** Studio-first setup: inspect first, preview the real design, review the plan, apply once. */

import {
  createEffect,
  createMemo,
  createSignal,
  For,
  onCleanup,
  onMount,
  Show,
  type JSX,
} from "solid-js";
import { designLanguages, typeSuggestions } from "@spinjs/theme";
import { previewCssSafely, rewriteFontUrls } from "./preview.ts";
import type { SpinFontDeclaration } from "./fonts.ts";
import { ThemePreview } from "./ThemePreview.tsx";
import { SpinFile } from "./SpinFile.tsx";
import ColorField from "./ColorField.tsx";
import { FamilyField } from "./FamilyField.tsx";
import {
  BRAND_CARD_CLASS,
  CHOICE_CARD_CLASS,
  COLUMN_STACK_CLASS,
  ErrorText,
  FIELD_LABEL_CLASS,
  FIELD_ROW_CLASS,
  FOOTER_ROW_CLASS,
  MUTED_CAPTION_CLASS,
  MUTED_HEADING_CLASS,
  SELECTED_CLASS,
  StepFooter,
  TEXT_INPUT_CLASS,
  TWO_COL_GRID_CLASS,
  WRAP_ROW_CLASS,
  ChoiceCard,
} from "./setup-controls.tsx";
import { cx, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { badge, button } from "studio-ui/primitives";
import { spinRpc } from "./rpc.ts";

type PackageManager = "npm" | "pnpm" | "yarn" | "bun";

interface FaceChoice {
  stack: string;
  font?: SpinFontDeclaration;
}

interface Choices {
  mode: "app" | "package";
  system: string;
  brand: string;
  description?: string;
  preset: string | null;
  color?: { primary?: string; neutral?: string };
  type?: {
    display?: string | FaceChoice;
    body?: string | FaceChoice;
    mono?: string | FaceChoice;
    suggestion?: string;
    icons?: string;
    stroke?: string;
  };
  primitives?: { names: string[]; explicit: boolean };
  components?: string[];
  linter?: "oxlint" | "eslint" | "none";
  skill?: boolean;
  brandSkill?: boolean;
  skillDir?: string;
  mcp?: boolean;
  wiring?: { entry?: string; bundler?: string };
  install?: "auto" | "manual";
  packageManager?: PackageManager;
}

interface Inspect {
  root: string;
  path: string;
  target: string;
  workspace: { detected: boolean; root: string | null; members: string[] };
  package: { name: string | null };
  spin: { themes: string[] };
  packageManager: { suggested: PackageManager | "unknown"; conflicting: string[] };
  host: {
    name: string | null;
    supported: boolean;
    manual: boolean;
    reason: string | null;
    choices: string[];
  };
  browser: {
    entry: string | null;
    entries: { script: string | null; exists: boolean }[];
    multiple: boolean;
    reason: string | null;
  };
  linter: {
    detected: "oxlint" | "eslint" | null;
    config: { file: string; compatible: boolean } | null;
  };
  skills: { homes: { dir: string; general: boolean }[]; suggestedDir: string };
  mcp: { present: boolean; configured: boolean; problem: string | null };
  catalog: {
    primitives: string[];
    components: { name: string; examples: string[] }[];
    languages: string[];
  };
  conflicts: string[];
  openable: boolean;
}

interface Design {
  name: string;
  primary: { light: string; dark: string };
  valid: boolean;
  issues: { path: string; message: string }[];
  css: string;
  text: string;
  error: string | null;
}

interface InstallAction {
  display: string;
  cwd: string;
  packages: { name: string; range: string; reason: string }[];
  lifecycle: string;
  lockfileImpact: string;
}

interface ManualStep {
  title: string;
  detail: string;
  path?: string;
  code?: string;
  required: boolean;
}

interface Plan {
  reviewId: string;
  target: string;
  mode: "app" | "package";
  files: { path: string; action: "create" | "update" | "keep"; diff: string; summary: string }[];
  install: InstallAction | null;
  manual: ManualStep[];
  warnings: string[];
  conflicts: string[];
  canApply: boolean;
  dependencyVersions: Record<string, string>;
}

interface ApplyResult {
  status: "applied" | "action_required" | "error" | "stale";
  target: string;
  written: string[];
  installed: { ok: boolean; command: string[]; output: string } | null;
  manual: ManualStep[];
  error: string | null;
}

const STEPS = [
  { title: "Project", caption: "Where the system lives" },
  { title: "Design system", caption: "Name and starting design" },
  { title: "Tools and integrations", caption: "Lint rules, skill, MCP" },
  { title: "Review changes", caption: "Files, install, and manual steps" },
] as const;

const PAGE = ui({
  minHeight: 0,
  minWidth: 0,
  flex: 1,
  overflowY: "auto",
  backgroundColor: tokens.color.surface,
  color: tokens.color.text,
  padding: { base: tokens.spacing[4], sm: tokens.spacing[6] },
});
const PAGE_COLUMN = ui({
  marginInline: "auto",
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[5],
  maxWidth: rem(84),
});
const HERO = ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] });
const STEP_LIST = ui({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: tokens.spacing[2],
});
const STEP_ITEM = ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] });
const STEP_NUMBER = ui({
  display: "grid",
  height: tokens.spacing[8],
  width: tokens.spacing[8],
  placeItems: "center",
  borderRadius: tokens.radius.full,
  borderWidth: tokens.border.width_2,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  textStyle: "body-emphasized",
});
const STEP_ACTIVE = ui({
  borderColor: tokens.color.primary,
  backgroundColor: tokens.color.primary,
  color: tokens.color.on_primary,
});
const STEP_DONE = ui({
  backgroundColor: tokens.color.surface_raised,
  color: tokens.color.text,
});
const SECTION = ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[3],
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
  padding: tokens.spacing[4],
});
const SECTION_HEADER = ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[1],
});
const MUTED = ui({ color: tokens.color.text_muted });
const CODE_BLOCK = ui({
  display: "block",
  overflowX: "auto",
  borderRadius: tokens.radius.md,
  backgroundColor: tokens.color.surface_sunken,
  padding: tokens.spacing[3],
  textStyle: "code",
  whiteSpace: "pre-wrap",
  wordBreak: "break-all",
});
const CONFLICT_BOX = ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[1],
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.semantic.error,
  padding: tokens.spacing[3],
});
const NOTICE_BOX = ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[1],
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  padding: tokens.spacing[3],
});
const INLINE_ROW = ui({
  display: "flex",
  alignItems: "center",
  gap: tokens.spacing[2],
  flexWrap: "wrap",
});
const STACKED = ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3] });
const PREVIEW_SURFACE = ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[3],
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
  padding: tokens.spacing[4],
});
const PREVIEW_PANEL = ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[3],
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
  padding: tokens.spacing[4],
});
const PREVIEW_HEADER = ui({
  display: "flex",
  alignItems: "center",
  justifyContent: "between",
  gap: tokens.spacing[2],
});
const PREVIEW_LIST = ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[2],
  margin: 0,
  padding: 0,
  listStyleType: "none",
});
const PREVIEW_MEMBER = ui({
  display: "flex",
  alignItems: "center",
  justifyContent: "between",
  gap: tokens.spacing[2],
  borderRadius: tokens.radius.md,
  backgroundColor: tokens.color.surface,
  padding: tokens.spacing[2],
});
const PREVIEW_ACTION = ui({
  display: "flex",
  alignItems: "center",
  gap: tokens.spacing[2],
  flexWrap: "wrap",
});
const PREVIEW_INPUT = ui({
  flex: 1,
  minWidth: 0,
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.field,
  paddingBlock: tokens.spacing[2],
  paddingInline: tokens.spacing[3],
});
const PRIMITIVE_GRID = ui({
  display: "grid",
  gap: tokens.spacing[2],
  gridTemplateColumns: { sm: 3 },
});
const PRIMITIVE_LABEL = ui({
  display: "flex",
  alignItems: "center",
  gap: tokens.spacing[1],
  textStyle: "caption",
});
const FILE_DETAILS = ui({
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  padding: tokens.spacing[3],
});
const FILE_SUMMARY = ui({ cursor: "pointer", textStyle: "body-emphasized" });
const DIFF_TEXT = ui({
  margin: 0,
  overflowX: "auto",
  textStyle: "code",
  whiteSpace: "pre",
});

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function relativeFrom(from: string, to: string): string {
  const left = from.replace(/\\/g, "/").split("/").filter(Boolean);
  const right = to.replace(/\\/g, "/").split("/").filter(Boolean);
  let shared = 0;
  while (shared < left.length && shared < right.length && left[shared] === right[shared]) shared++;
  const rest = right.slice(shared);
  return rest.length === 0 ? "." : rest.join("/");
}

function joinPath(base: string, rel: string): string {
  if (rel.startsWith("/")) return rel;
  return `${base.replace(/\/+$/, "")}/${rel.replace(/^\.\//, "")}`;
}

export function SetupPanel(props: {
  readonly capability?: string;
  readonly close: () => void;
  readonly done: () => void;
}) {
  const capability = props.capability;
  const [step, setStep] = createSignal(0);
  const [inspect, setInspect] = createSignal<Inspect | null>(null);
  const [inspectError, setInspectError] = createSignal<string | null>(null);
  const [inspecting, setInspecting] = createSignal(false);
  const [pathInput, setPathInput] = createSignal(".");

  const [mode, setMode] = createSignal<"app" | "package">("app");
  const [systemName, setSystemName] = createSignal("");
  const [brandName, setBrandName] = createSignal("");
  const [description, setDescription] = createSignal("");
  const [preset, setPreset] = createSignal<string | null>("minimal");
  const [primary, setPrimary] = createSignal("");
  const [neutral, setNeutral] = createSignal("");
  const [typeSuggestion, setTypeSuggestion] = createSignal("");
  const [faceDisplay, setFaceDisplay] = createSignal("");
  const [faceBody, setFaceBody] = createSignal("");
  const [faceMono, setFaceMono] = createSignal("");
  const [faceDisplayFont, setFaceDisplayFont] = createSignal<SpinFontDeclaration | undefined>();
  const [faceBodyFont, setFaceBodyFont] = createSignal<SpinFontDeclaration | undefined>();
  const [faceMonoFont, setFaceMonoFont] = createSignal<SpinFontDeclaration | undefined>();
  const [icons, setIcons] = createSignal("");
  const [stroke, setStroke] = createSignal("");
  const [primitives, setPrimitives] = createSignal<readonly string[]>([]);
  const [components, setComponents] = createSignal<readonly string[]>([]);
  const [linter, setLinter] = createSignal<"oxlint" | "eslint" | "none">("oxlint");
  const [skill, setSkill] = createSignal(true);
  const [brandSkill, setBrandSkill] = createSignal(false);
  const [skillDir, setSkillDir] = createSignal(".agents/skills");
  const [mcp, setMcp] = createSignal(true);
  const [installMode, setInstallMode] = createSignal<"auto" | "manual">("auto");
  const [packageManager, setPackageManager] = createSignal("");
  const [wiringEntry, setWiringEntry] = createSignal("");
  const [wiringBundler, setWiringBundler] = createSignal("");
  const [bundlerTouched, setBundlerTouched] = createSignal(false);
  const [ready, setReady] = createSignal(false);

  const [design, setDesign] = createSignal<Design | null>(null);
  const [previewCss, setPreviewCss] = createSignal("");
  const [previewError, setPreviewError] = createSignal<string | null>(null);
  const [previewMode, setPreviewMode] = createSignal<"light" | "dark">("light");
  const [plan, setPlan] = createSignal<Plan | null>(null);
  const [planError, setPlanError] = createSignal<string | null>(null);
  const [applied, setApplied] = createSignal<ApplyResult | null>(null);
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal<string | null>(null);

  let inspectSeq = 0;
  let previewSeq = 0;
  let pathTimer: ReturnType<typeof setTimeout> | undefined;
  let initialized = false;

  function applyInspectDefaults(result: Inspect, resetPath: boolean) {
    if (resetPath) setPathInput(result.path);
    if (!initialized) {
      initialized = true;
      const languages = result.catalog.languages;
      setPreset(languages.includes("minimal") ? "minimal" : (languages[0] ?? null));
      setPrimitives(result.catalog.primitives);
      setLinter(
        result.linter.detected === "eslint"
          ? "eslint"
          : result.linter.detected === "oxlint"
            ? "oxlint"
            : "none",
      );
      setSkillDir(result.skills.suggestedDir);
      setPackageManager(
        result.packageManager.suggested === "unknown" ? "" : result.packageManager.suggested,
      );
      setWiringEntry(result.browser.entry ?? "");
      setWiringBundler(
        result.host.name !== null && !result.host.manual
          ? result.host.name
          : result.host.manual && result.host.choices.length <= 1
            ? "manual"
            : "",
      );
      setReady(true);
    } else {
      const entries = result.browser.entries.filter((entry) => entry.script !== null && entry.exists).map((entry) => entry.script!);
      if (!entries.includes(wiringEntry())) setWiringEntry(result.browser.entry ?? "");
      const hosts = result.host.choices;
      if (!bundlerTouched() || (wiringBundler() !== "manual" && !hosts.includes(wiringBundler()))) {
        setWiringBundler(
          result.host.name !== null && !result.host.manual
            ? result.host.name
            : result.host.manual && hosts.length <= 1
              ? "manual"
              : "",
        );
      }
      if (packageManager() === "" && result.packageManager.suggested !== "unknown") {
        setPackageManager(result.packageManager.suggested);
      }
      const availablePrimitives = new Set(result.catalog.primitives);
      setPrimitives((current) => current.filter((name) => availablePrimitives.has(name)));
    }
  }

  async function loadInspect(path: string | undefined, resetPath = false): Promise<void> {
    const seq = ++inspectSeq;
    setInspecting(true);
    setInspectError(null);
    try {
      const result = await spinRpc<Inspect>("project/setup/inspect", {
        ...(capability === undefined ? {} : { capability }),
        ...(path === undefined ? {} : { path }),
      });
      if (seq !== inspectSeq) return;
      setInspect(result);
      applyInspectDefaults(result, resetPath);
    } catch (err) {
      if (seq === inspectSeq) setInspectError(errorText(err));
    } finally {
      if (seq === inspectSeq) setInspecting(false);
    }
  }

  onMount(() => {
    void loadInspect(undefined, true);
  });
  onCleanup(() => {
    if (pathTimer !== undefined) clearTimeout(pathTimer);
    const tag = document.getElementById("spin-setup-preview");
    tag?.remove();
  });

  function onPathInput(value: string): void {
    setPathInput(value);
    if (pathTimer !== undefined) clearTimeout(pathTimer);
    pathTimer = setTimeout(() => {
      void loadInspect(value.trim() === "" ? "." : value.trim(), false);
    }, 350);
  }

  function pickPath(path: string): void {
    setPathInput(path);
    if (pathTimer !== undefined) clearTimeout(pathTimer);
    void loadInspect(path, false);
  }

  const choices = createMemo<Choices>(() => {
    const color: { primary?: string; neutral?: string } = {};
    if (primary().trim() !== "") color.primary = primary().trim();
    if (neutral().trim() !== "") color.neutral = neutral().trim();
    type FaceChoice = string | { stack: string; font?: SpinFontDeclaration };
    const type: {
      display?: FaceChoice;
      body?: FaceChoice;
      mono?: FaceChoice;
      suggestion?: string;
      icons?: string;
      stroke?: string;
    } = {};
    const withFont = (
      stack: string,
      font: SpinFontDeclaration | undefined,
    ): FaceChoice => (font === undefined ? stack : { stack, font });
    if (faceDisplay().trim() !== "") type.display = withFont(faceDisplay().trim(), faceDisplayFont());
    if (faceBody().trim() !== "") type.body = withFont(faceBody().trim(), faceBodyFont());
    if (faceMono().trim() !== "") type.mono = withFont(faceMono().trim(), faceMonoFont());
    if (typeSuggestion().trim() !== "") type.suggestion = typeSuggestion().trim();
    if (icons().trim() !== "") type.icons = icons().trim();
    if (stroke().trim() !== "") type.stroke = stroke().trim();
    const wiring: { entry?: string; bundler?: string } = {};
    if (wiringEntry().trim() !== "") wiring.entry = wiringEntry().trim();
    if (wiringBundler().trim() !== "") wiring.bundler = wiringBundler().trim();
    return {
      mode: mode(),
      system: systemName().trim(),
      brand: brandName().trim(),
      ...(description().trim() === "" ? {} : { description: description().trim() }),
      preset: preset(),
      ...(Object.keys(color).length === 0 ? {} : { color }),
      ...(Object.keys(type).length === 0 ? {} : { type }),
      primitives: { names: [...primitives()], explicit: true },
      components: [...components()],
      linter: linter(),
      skill: skill(),
      brandSkill: brandSkill(),
      skillDir: skillDir().trim() || ".agents/skills",
      mcp: mcp(),
      wiring,
      install: installMode(),
      ...(packageManager().trim() === "" ? {} : { packageManager: packageManager().trim() as Choices["packageManager"] }),
    };
  });

  createEffect(() => {
    if (!ready()) return;
    const wanted = choices();
    const seq = ++previewSeq;
    const timer = setTimeout(async () => {
      try {
        const next = await spinRpc<Design>("project/setup/preview", {
          ...(capability === undefined ? {} : { capability }),
          choices: wanted,
        });
        if (seq !== previewSeq) return;
        const css = await previewCssSafely(next.text, next.name, { root: false });
        if (seq !== previewSeq) return;
        setDesign(next);
        setPreviewError(typeof css === "string" ? null : css.error);
        setPreviewCss(typeof css === "string" ? css : rewriteFontUrls(next.css));
      } catch (err) {
        if (seq === previewSeq) setPreviewError(errorText(err));
      }
    }, 80);
    onCleanup(() => clearTimeout(timer));
  });

  createEffect(() => {
    const css = previewCss();
    if (typeof document === "undefined") return;
    let tag = document.getElementById("spin-setup-preview");
    if (css === "") {
      tag?.remove();
      return;
    }
    if (tag === null) {
      tag = document.createElement("style");
      tag.id = "spin-setup-preview";
      document.head.appendChild(tag);
    }
    tag.textContent = css;
  });

  const issuesFor = (prefix: string): string | undefined =>
    design()?.issues.find((issue) => issue.path.startsWith(prefix))?.message;

  const previewName = () => design()?.name ?? "setup-preview";
  const primaryShown = () =>
    previewMode() === "dark" ? (design()?.primary.dark ?? "") : (design()?.primary.light ?? "");
  const locationMembers = createMemo(() => {
    const result = inspect();
    if (result === null || !result.workspace.detected || result.workspace.root === null) return [];
    return result.workspace.members.map((member) => {
      const abs = joinPath(result.workspace.root!, member);
      return { label: member, path: relativeFrom(result.root, abs) };
    });
  });

  async function openConfigured(): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      await spinRpc("project/setup/open", {
        ...(capability === undefined ? {} : { capability }),
        ...(pathInput().trim() === "" ? {} : { path: pathInput().trim() }),
      });
      props.done();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  async function requestPlan(): Promise<void> {
    setBusy(true);
    setPlanError(null);
    setApplied(null);
    try {
      const next = await spinRpc<Plan>("project/setup/plan", {
        ...(capability === undefined ? {} : { capability }),
        ...(pathInput().trim() === "" ? {} : { path: pathInput().trim() }),
        choices: choices(),
      });
      setPlan(next);
    } catch (err) {
      setPlanError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function applyPlan(): Promise<void> {
    const wanted = plan();
    if (wanted === null || busy()) return;
    setBusy(true);
    setError(null);
    try {
      const result = await spinRpc<ApplyResult>("project/setup/apply", {
        ...(capability === undefined ? {} : { capability }),
        reviewId: wanted.reviewId,
      });
      setApplied(result);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function cancel(): Promise<void> {
    if (capability !== undefined) {
      try {
        await spinRpc("project/setup/cancel", { capability });
      } catch {
        // The launcher may already have closed.
      }
    }
    props.close();
  }

  function goNext(): void {
    const current = step();
    if (current === 0) {
      setStep(1);
    } else if (current === 1) {
      setStep(2);
    } else if (current === 2) {
      setStep(3);
      void requestPlan();
    }
  }

  function goBack(): void {
    setStep((value) => Math.max(0, value - 1));
  }

  const canContinueFromDesign = () => {
    const current = design();
    return current !== null && current.valid;
  };

  return (
    <section
      aria-label="Set up your design system"
      class={ui({
        position: "fixed",
        inset: 0,
        overflow: "auto",
        backgroundColor: tokens.color.neutral[50],
        padding: tokens.spacing[6],
        pointerEvents: "auto",
        color: tokens.color.text,
      })}
    >
      <div class={PAGE}>
        <div class={PAGE_COLUMN}>
          <header class={HERO}>
            <p class={MUTED_CAPTION_CLASS}>Spin Studio setup</p>
            <h1 class={ui({ textStyle: "display" })}>Set up your design system</h1>
            <p class={MUTED}>
              Inspect the project first. Nothing is written to disk until you review and apply the
              plan.
            </p>
          </header>

          <ol class={STEP_LIST} aria-label="Setup steps">
            <For each={STEPS}>
              {(entry, index) => (
                <li class={STEP_ITEM}>
                  <span
                    class={cx(
                      STEP_NUMBER,
                      index() < step() ? STEP_DONE : index() === step() ? STEP_ACTIVE : undefined,
                    )}
                    aria-current={index() === step() ? "step" : undefined}
                  >
                    {index() + 1}
                  </span>
                  <span class={ui({ display: "flex", flexDirection: "column" })}>
                    <span class={ui({ textStyle: "caption-emphasized" })}>{entry.title}</span>
                    <span class={MUTED_CAPTION_CLASS}>{entry.caption}</span>
                  </span>
                </li>
              )}
            </For>
          </ol>

          <Show when={error()}>
            {(message) => (
              <div class={CONFLICT_BOX} role="alert">
                <strong>Action required</strong>
                <span>{message()}</span>
              </div>
            )}
          </Show>

          <Show when={inspectError()}>
              {(message) => (
                <section class={CONFLICT_BOX} role="alert">
                  <h2 class={ui({ textStyle: "title" })}>Studio could not inspect this location</h2>
                  <p>{message()}</p>
                  <p class={MUTED}>
                    Run <code class={ui({ textStyle: "code" })}>npx @spinjs/dev init</code> from the
                    project directory to start a local setup session.
                  </p>
                  <div class={INLINE_ROW}>
                    <button
                      type="button"
                      class={button({ tone: "secondary" })}
                      onClick={() => props.close()}
                    >
                      Close
                    </button>
                  </div>
                </section>
              )}
            </Show>

            <Show when={inspect()}>
              {(current) => (
                <>
                  <Show when={step() === 0}>
                    <Section
                      title="Choose where your design system lives"
                      caption="Inspect the selected project before anything is written."
                    >
                      <div class={COLUMN_STACK_CLASS}>
                        <div class={FIELD_LABEL_CLASS}>
                          <span class={MUTED_HEADING_CLASS}>Location</span>
                          <div class={INLINE_ROW}>
                            <input
                              type="text"
                              class={TEXT_INPUT_CLASS}
                              aria-label="Location"
                              value={pathInput()}
                              onInput={(event) => onPathInput(event.currentTarget.value)}
                              onBlur={(event) => {
                                if (inspect()?.path !== event.currentTarget.value.trim()) {
                                  void loadInspect(event.currentTarget.value.trim() || ".", false);
                                }
                              }}
                              onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                  void loadInspect(event.currentTarget.value.trim() || ".", false);
                                }
                              }}
                            />
                            <span class={MUTED_CAPTION_CLASS}>
                              {inspecting() ? "Inspecting…" : `Resolved: ${current().target}`}
                            </span>
                          </div>
                        </div>

                        <Show when={locationMembers().length > 0}>
                          <div class={FIELD_LABEL_CLASS}>
                            <span class={MUTED_HEADING_CLASS}>Workspace members</span>
                            <div class={WRAP_ROW_CLASS}>
                              <For each={locationMembers()}>
                                {(member) => (
                                  <button
                                    type="button"
                                    class={cx(
                                      button({ tone: "secondary", size: "sm" }),
                                      pathInput() === member.path ? SELECTED_CLASS : undefined,
                                    )}
                                    aria-pressed={pathInput() === member.path}
                                    onClick={() => pickPath(member.path)}
                                  >
                                    {member.label}
                                  </button>
                                )}
                              </For>
                            </div>
                          </div>
                        </Show>

                        <div class={FIELD_LABEL_CLASS}>
                          <span class={MUTED_HEADING_CLASS}>This design system</span>
                          <div class={TWO_COL_GRID_CLASS}>
                            <ChoiceCard
                              cardClass={BRAND_CARD_CLASS}
                              pressed={mode() === "app"}
                              onPick={() => setMode("app")}
                            >
                              <span class={ui({ display: "block", textStyle: "label" })}>
                                Add Spin to an existing app
                              </span>
                              <span class={MUTED_CAPTION_CLASS}>
                                Keep the app's own package.json; the design system lives in spin/.
                              </span>
                            </ChoiceCard>
                            <ChoiceCard
                              cardClass={BRAND_CARD_CLASS}
                              pressed={mode() === "package"}
                              onPick={() => setMode("package")}
                            >
                              <span class={ui({ display: "block", textStyle: "label" })}>
                                Create a design system package
                              </span>
                              <span class={MUTED_CAPTION_CLASS}>
                                Create a local package whose root exports the design system.
                              </span>
                            </ChoiceCard>
                          </div>
                        </div>

                        <div class={NOTICE_BOX}>
                          <span class={MUTED_HEADING_CLASS}>What Studio found</span>
                          <Show
                            when={current().openable}
                            fallback={
                              <div class={STACKED}>
                                <p class={MUTED}>
                                  Package:{" "}
                                  <code class={ui({ textStyle: "code" })}>
                                    {current().package.name ?? "none yet"}
                                  </code>
                                  {" · "}Package manager:{" "}
                                  <code class={ui({ textStyle: "code" })}>
                                    {current().packageManager.suggested === "unknown"
                                      ? "conflicting evidence"
                                      : current().packageManager.suggested}
                                  </code>
                                </p>
                                <p class={MUTED}>
                                  Build host:{" "}
                                  <code class={ui({ textStyle: "code" })}>
                                    {current().host.name ?? current().host.reason ?? "manual"}
                                  </code>
                                  {" · "}Browser entry:{" "}
                                  <code class={ui({ textStyle: "code" })}>
                                    {current().browser.entry ?? current().browser.reason ?? "manual"}
                                  </code>
                                </p>
                                <Show when={current().browser.multiple}>
                                  <div class={FIELD_LABEL_CLASS}>
                                    <span class={MUTED_HEADING_CLASS}>Browser entry</span>
                                    <select
                                      class={TEXT_INPUT_CLASS}
                                      aria-label="Browser entry"
                                      value={wiringEntry()}
                                      onChange={(event) => setWiringEntry(event.currentTarget.value)}
                                    >
                                      <option value="">Choose an entry</option>
                                      <For
                                        each={current().browser.entries.filter(
                                          (entry) => entry.script !== null && entry.exists,
                                        )}
                                      >
                                        {(entry) => <option value={entry.script!}>{entry.script}</option>}
                                      </For>
                                    </select>
                                  </div>
                                </Show>
                                <Show
                                  when={
                                    current().host.manual ||
                                    current().host.choices.length > 1 ||
                                    current().host.supported === false
                                  }
                                >
                                  <div class={FIELD_LABEL_CLASS}>
                                    <span class={MUTED_HEADING_CLASS}>Build host</span>
                                    <select
                                      class={TEXT_INPUT_CLASS}
                                      aria-label="Build host"
                                      value={wiringBundler()}
                                      onChange={(event) => {
                                        setBundlerTouched(true);
                                        setWiringBundler(event.currentTarget.value);
                                      }}
                                    >
                                      <option value="">Choose a build host</option>
                                      <For each={current().host.choices}>
                                        {(choice) => <option value={choice}>{choice}</option>}
                                      </For>
                                      <option value="manual">Manual setup</option>
                                    </select>
                                  </div>
                                </Show>
                                <Show when={current().conflicts.length > 0}>
                                  <div class={CONFLICT_BOX}>
                                    <strong>Conflicts to resolve</strong>
                                    <For each={current().conflicts}>
                                      {(conflict) => <span>{conflict}</span>}
                                    </For>
                                  </div>
                                </Show>
                              </div>
                            }
                          >
                            <div class={STACKED}>
                              <p>
                                This location already holds a Spin design system (
                                {current().spin.themes.join(", ")}).
                              </p>
                              <div class={INLINE_ROW}>
                                <button
                                  type="button"
                                  class={button({ tone: "primary" })}
                                  disabled={busy()}
                                  onClick={() => void openConfigured()}
                                >
                                  Open Studio
                                </button>
                              </div>
                            </div>
                          </Show>
                        </div>
                      </div>
                      <Show when={!current().openable}>
                        <div class={FOOTER_ROW_CLASS}>
                          <button
                            type="button"
                            class={button({ tone: "secondary" })}
                            onClick={() => void cancel()}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            class={button({})}
                            onClick={goNext}
                            disabled={inspecting()}
                          >
                            Continue
                          </button>
                        </div>
                      </Show>
                    </Section>
                  </Show>

                  <Show when={step() === 1}>
                    <DesignStep
                      choices={choices()}
                      design={design()}
                      previewError={previewError()}
                      mode={mode()}
                      systemName={systemName()}
                      brandName={brandName()}
                      description={description()}
                      preset={preset()}
                      primary={primary()}
                      neutral={neutral()}
                      typeSuggestion={typeSuggestion()}
                      faceDisplay={faceDisplay()}
                      faceBody={faceBody()}
                      faceMono={faceMono()}
                      icons={icons()}
                      stroke={stroke()}
                      primitives={primitives()}
                      components={components()}
                      catalog={current().catalog}
                      issuesFor={issuesFor}
                      previewMode={previewMode()}
                      primaryShown={primaryShown()}
                      previewName={previewName()}
                      busy={busy()}
                      onSystem={setSystemName}
                      onBrand={setBrandName}
                      onDescription={setDescription}
                      onPreset={setPreset}
                      onPrimary={setPrimary}
                      onNeutral={setNeutral}
                      onTypeSuggestion={setTypeSuggestion}
                      onFaceDisplay={(value, font) => {
                        setFaceDisplay(value);
                        setFaceDisplayFont(font);
                      }}
                      onFaceBody={(value, font) => {
                        setFaceBody(value);
                        setFaceBodyFont(font);
                      }}
                      onFaceMono={(value, font) => {
                        setFaceMono(value);
                        setFaceMonoFont(font);
                      }}
                      onIcons={setIcons}
                      onStroke={setStroke}
                      onPrimitives={setPrimitives}
                      onComponents={setComponents}
                      onPreviewMode={setPreviewMode}
                      onCancel={() => void cancel()}
                      onBack={goBack}
                      onContinue={goNext}
                      canContinue={canContinueFromDesign()}
                    />
                  </Show>

                  <Show when={step() === 2}>
                    <ToolsStep
                      inspect={current()}
                      linter={linter()}
                      skill={skill()}
                      brandSkill={brandSkill()}
                      skillDir={skillDir()}
                      mcp={mcp()}
                      installMode={installMode()}
                      packageManager={packageManager()}
                      busy={busy()}
                      onLinter={setLinter}
                      onSkill={setSkill}
                      onBrandSkill={setBrandSkill}
                      onSkillDir={setSkillDir}
                      onMcp={setMcp}
                      onInstallMode={setInstallMode}
                      onPackageManager={setPackageManager}
                      onCancel={() => void cancel()}
                      onBack={goBack}
                      onContinue={goNext}
                    />
                  </Show>

                  <Show when={step() === 3}>
                    <Show
                      when={applied()}
                      fallback={
                        <ReviewStep
                          inspect={current()}
                          plan={plan()}
                          planError={planError()}
                          busy={busy()}
                          onBack={goBack}
                          onCancel={() => void cancel()}
                          onApply={() => void applyPlan()}
                          onRefresh={() => void requestPlan()}
                        />
                      }
                    >
                      {(result) => (
                        <ResultStep
                          result={result()}
                          busy={busy()}
                          onOpen={() => props.done()}
                          onBack={() => {
                            setApplied(null);
                            setStep(2);
                          }}
                        />
                      )}
                    </Show>
                  </Show>
                </>
              )}
          </Show>
        </div>
      </div>
    </section>
  );
}

function Section(props: { title: string; caption?: string; children: JSX.Element }) {
  return (
    <section class={SECTION}>
      <header class={SECTION_HEADER}>
        <h2 class={ui({ textStyle: "title" })}>{props.title}</h2>
        <Show when={props.caption}>
          {(caption) => <p class={MUTED}>{caption()}</p>}
        </Show>
      </header>
      {props.children}
    </section>
  );
}

function DesignStep(props: {
  choices: Choices;
  design: Design | null;
  previewError: string | null;
  mode: "app" | "package";
  systemName: string;
  brandName: string;
  description: string;
  preset: string | null;
  primary: string;
  neutral: string;
  typeSuggestion: string;
  faceDisplay: string;
  faceBody: string;
  faceMono: string;
  icons: string;
  stroke: string;
  primitives: readonly string[];
  components: readonly string[];
  catalog: Inspect["catalog"];
  issuesFor: (prefix: string) => string | undefined;
  previewMode: "light" | "dark";
  primaryShown: string;
  previewName: string;
  busy: boolean;
  onSystem: (value: string) => void;
  onBrand: (value: string) => void;
  onDescription: (value: string) => void;
  onPreset: (value: string | null) => void;
  onPrimary: (value: string) => void;
  onNeutral: (value: string) => void;
  onTypeSuggestion: (value: string) => void;
  onFaceDisplay: (value: string, font?: SpinFontDeclaration) => void;
  onFaceBody: (value: string, font?: SpinFontDeclaration) => void;
  onFaceMono: (value: string, font?: SpinFontDeclaration) => void;
  onIcons: (value: string) => void;
  onStroke: (value: string) => void;
  onPrimitives: (value: readonly string[]) => void;
  onComponents: (value: readonly string[]) => void;
  onPreviewMode: (value: "light" | "dark") => void;
  onCancel: () => void;
  onBack: () => void;
  onContinue: () => void;
  canContinue: boolean;
}) {
  const starters = () =>
    props.catalog.languages.map((name) => ({
      name,
      text: JSON.stringify(designLanguages[name as keyof typeof designLanguages] ?? {}),
      caption:
        name === "minimal"
          ? "Quiet surfaces, hairlines, nothing to prove."
          : name === "material"
            ? "Tonal steps and ink that means it."
            : name === "neobrutalist"
              ? "Hard offsets, loud borders, no apologies."
              : name === "neumorphic"
                ? "Soft extrude, light that comes from inside."
                : name === "editorial"
                  ? "Print on screen: serif display, hairline rules."
                  : name === "glassmorphic"
                    ? "Frosted layers floating over the page."
                    : "High-contrast night surfaces.",
    }));
  const suggestions = () => typeSuggestions();
  const togglePrimitive = (name: string): void => {
    const held = new Set(props.primitives);
    if (held.has(name)) held.delete(name);
    else held.add(name);
    props.onPrimitives([...held]);
  };
  const toggleComponent = (name: string): void => {
    const held = new Set(props.components);
    if (held.has(name)) held.delete(name);
    else held.add(name);
    props.onComponents([...held]);
  };
  return (
    <>
      <Section title="Name your design system" caption="The import name and first brand.">
        <div class={COLUMN_STACK_CLASS}>
          <div class={TWO_COL_GRID_CLASS}>
            <label class={FIELD_LABEL_CLASS}>
              Design system name
              <input
                type="text"
                class={TEXT_INPUT_CLASS}
                aria-label="Design system name"
                placeholder="orbit or @acme/orbit"
                value={props.systemName}
                onInput={(event) => props.onSystem(event.currentTarget.value)}
              />
            </label>
            <label class={FIELD_LABEL_CLASS}>
              Brand name
              <input
                type="text"
                class={TEXT_INPUT_CLASS}
                aria-label="Brand name"
                placeholder="daylight"
                value={props.brandName}
                onInput={(event) => props.onBrand(event.currentTarget.value)}
              />
            </label>
          </div>
          <ErrorText message={props.issuesFor("system")} />
          <ErrorText message={props.issuesFor("brand")} />
          <div class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
            {props.systemName.trim() === "" ? "import name" : `import "${props.systemName.trim()}/styles.css"`}
            {" · "}
            {props.brandName.trim() === "" ? "spin/<brand>/" : `spin/${props.brandName.trim()}/`}
          </div>
          <label class={FIELD_LABEL_CLASS}>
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
        </div>
      </Section>

      <Section title="Starting design" caption="Pick a preset or start from the bare base document.">
        <div class={TWO_COL_GRID_CLASS}>
          <ChoiceCard
            cardClass={CHOICE_CARD_CLASS}
            pressed={props.preset === null}
            onPick={() => props.onPreset(null)}
          >
            <span class={ui({ display: "block", textStyle: "label" })}>No preset</span>
            <span class={MUTED_CAPTION_CLASS}>
              Start from Spin's base document with only the overrides you choose.
            </span>
          </ChoiceCard>
          <For each={starters()}>
            {(entry) => (
              <ChoiceCard
                cardClass={CHOICE_CARD_CLASS}
                pressed={props.preset === entry.name}
                onPick={() => props.onPreset(entry.name)}
              >
                <ThemePreview text={entry.text} name={entry.name} static />
                <span class={ui({ display: "block", textStyle: "label", textTransform: "capitalize" })}>
                  {entry.name}
                </span>
                <span class={MUTED_CAPTION_CLASS}>{entry.caption}</span>
              </ChoiceCard>
            )}
          </For>
        </div>
        <ErrorText message={props.issuesFor("preset")} />
      </Section>

      <Section title="Color, type, icons, primitives and components" caption="Every choice is optional.">
        <div class={STACKED}>
          <div class={FIELD_LABEL_CLASS}>
            <span class={MUTED_HEADING_CLASS}>Color</span>
            <div class={WRAP_ROW_CLASS}>
              <label class={FIELD_ROW_CLASS}>
                Primary color
                <input
                  type="text"
                  class={TEXT_INPUT_CLASS}
                  aria-label="Primary color"
                  placeholder={props.design?.primary.light || "#1d4ed8"}
                  value={props.primary}
                  onInput={(event) => props.onPrimary(event.currentTarget.value)}
                />
              </label>
              <ColorField
                value={props.primary.trim() === "" ? props.primaryShown : props.primary}
                onCommit={(value) => {
                  props.onPrimary(value);
                  return true;
                }}
                bare
              />
              <label class={FIELD_ROW_CLASS}>
                Neutral seed
                <input
                  type="text"
                  class={TEXT_INPUT_CLASS}
                  aria-label="Neutral seed"
                  placeholder="Follows primary"
                  value={props.neutral}
                  onInput={(event) => props.onNeutral(event.currentTarget.value)}
                />
              </label>
              <button
                type="button"
                class={button({ tone: "secondary", size: "sm" })}
                onClick={() => {
                  props.onPrimary("");
                  props.onNeutral("");
                }}
              >
                Reset color
              </button>
            </div>
            <ErrorText message={props.issuesFor("color")} />
            <div class={INLINE_ROW}>
              <span class={MUTED_CAPTION_CLASS}>Light: {props.design?.primary.light ?? "—"}</span>
              <span class={MUTED_CAPTION_CLASS}>Dark: {props.design?.primary.dark ?? "—"}</span>
            </div>
          </div>

          <div class={FIELD_LABEL_CLASS}>
            <span class={MUTED_HEADING_CLASS}>Type</span>
            <div class={TWO_COL_GRID_CLASS}>
              <label class={FIELD_ROW_CLASS}>
                Type suggestion
                <select
                  class={TEXT_INPUT_CLASS}
                  aria-label="Type suggestion"
                  value={props.typeSuggestion}
                  onChange={(event) => props.onTypeSuggestion(event.currentTarget.value)}
                >
                  <option value="">None</option>
                  <For each={suggestions()}>
                    {(entry) => <option value={entry.language}>{entry.language}</option>}
                  </For>
                </select>
              </label>
              <span />
              <label class={FIELD_ROW_CLASS}>
                Display face
                <FamilyField
                  value={props.faceDisplay}
                  label="Display face"
                  onCommit={(value, font) => {
                    props.onFaceDisplay(value, font);
                  }}
                />
              </label>
              <label class={FIELD_ROW_CLASS}>
                Body face
                <FamilyField
                  value={props.faceBody}
                  label="Body face"
                  onCommit={(value, font) => {
                    props.onFaceBody(value, font);
                  }}
                />
              </label>
              <label class={FIELD_ROW_CLASS}>
                Mono face
                <FamilyField
                  value={props.faceMono}
                  label="Mono face"
                  onCommit={(value, font) => {
                    props.onFaceMono(value, font);
                  }}
                />
              </label>
              <label class={FIELD_ROW_CLASS}>
                Icon collection
                <input
                  type="text"
                  class={TEXT_INPUT_CLASS}
                  aria-label="Icon collection"
                  placeholder="lucide"
                  value={props.icons}
                  onInput={(event) => props.onIcons(event.currentTarget.value)}
                />
              </label>
              <label class={FIELD_ROW_CLASS}>
                Icon stroke
                <select
                  class={TEXT_INPUT_CLASS}
                  aria-label="Icon stroke"
                  value={props.stroke}
                  onChange={(event) => props.onStroke(event.currentTarget.value)}
                >
                  <option value="">Starter</option>
                  <option value="outline">outline</option>
                  <option value="filled">filled</option>
                </select>
              </label>
            </div>
            <ErrorText message={props.issuesFor("type")} />
          </div>

          <div class={FIELD_LABEL_CLASS}>
            <span class={MUTED_HEADING_CLASS}>Primitives</span>
            <div class={INLINE_ROW}>
              <button
                type="button"
                class={button({ tone: "secondary", size: "sm" })}
                onClick={() => props.onPrimitives([...props.catalog.primitives])}
              >
                All
              </button>
              <button
                type="button"
                class={button({ tone: "secondary", size: "sm" })}
                onClick={() => props.onPrimitives([])}
              >
                None
              </button>
              <span class={MUTED_CAPTION_CLASS}>
                {props.primitives.length} of {props.catalog.primitives.length} selected
              </span>
            </div>
            <div class={PRIMITIVE_GRID}>
              <For each={props.catalog.primitives}>
                {(name) => (
                  <label class={PRIMITIVE_LABEL}>
                    <input
                      type="checkbox"
                      checked={props.primitives.includes(name)}
                      aria-label={`Primitive ${name}`}
                      onChange={() => togglePrimitive(name)}
                    />
                    {name}
                  </label>
                )}
              </For>
            </div>
          </div>

          <div class={FIELD_LABEL_CLASS}>
            <span class={MUTED_HEADING_CLASS}>Component recipes</span>
            <p class={MUTED_CAPTION_CLASS}>
              Optional .spin examples copied into {props.mode === "package" ? "the package" : "spin/"}.
              The app always resolves the design system's tokens.
            </p>
            <div class={PRIMITIVE_GRID}>
              <For each={props.catalog.components}>
                {(entry) => (
                  <label class={PRIMITIVE_LABEL}>
                    <input
                      type="checkbox"
                      checked={props.components.includes(entry.name)}
                      aria-label={`Component ${entry.name}`}
                      onChange={() => toggleComponent(entry.name)}
                    />
                    {entry.name}
                  </label>
                )}
              </For>
            </div>
          </div>
        </div>
      </Section>

      <Section title="Preview" caption="The same design decisions your app and agent tools use.">
        <div class={PREVIEW_SURFACE}>
          <div class={WRAP_ROW_CLASS}>
            <span class={MUTED_HEADING_CLASS}>Mode</span>
            <button
              type="button"
              class={cx(
                button({ tone: "secondary", size: "sm" }),
                props.previewMode === "light" ? SELECTED_CLASS : undefined,
              )}
              aria-pressed={props.previewMode === "light"}
              onClick={() => props.onPreviewMode("light")}
            >
              Light
            </button>
            <button
              type="button"
              class={cx(
                button({ tone: "secondary", size: "sm" }),
                props.previewMode === "dark" ? SELECTED_CLASS : undefined,
              )}
              aria-pressed={props.previewMode === "dark"}
              onClick={() => props.onPreviewMode("dark")}
            >
              Dark
            </button>
            <span class={MUTED_CAPTION_CLASS}>
              Primary {props.design?.primary[props.previewMode] ?? "—"}
            </span>
          </div>
          <ErrorText message={props.previewError ?? props.design?.error ?? undefined} />
          <Show when={props.design !== null}>
            <div data-theme={props.previewName} data-mode={props.previewMode}>
              <div class={PREVIEW_PANEL}>
                <div class={PREVIEW_HEADER}>
                  <div>
                    <span class={ui({ display: "block", textStyle: "title" })}>
                      Project access
                    </span>
                    <span class={MUTED_CAPTION_CLASS}>
                      Members and roles for the launch workspace
                    </span>
                  </div>
                  <span class={badge({ tone: "primary" })}>Live preview</span>
                </div>
                <ul class={PREVIEW_LIST}>
                  <For
                    each={[
                      { name: "Maya Chen", role: "Owner", status: "Active" },
                      { name: "Jon Bell", role: "Editor", status: "Active" },
                      { name: "Priya Shah", role: "Viewer", status: "Invited" },
                    ]}
                  >
                    {(member) => (
                      <li class={PREVIEW_MEMBER}>
                        <span class={ui({ display: "flex", flexDirection: "column" })}>
                          <span class={ui({ textStyle: "body-emphasized" })}>{member.name}</span>
                          <span class={MUTED_CAPTION_CLASS}>{member.role}</span>
                        </span>
                        <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
                          {member.status}
                        </span>
                      </li>
                    )}
                  </For>
                </ul>
                <div class={PREVIEW_ACTION}>
                  <input
                    type="text"
                    class={PREVIEW_INPUT}
                    aria-label="Invite email"
                    placeholder="teammate@example.com"
                  />
                  <button type="button" class={button({ tone: "primary" })}>
                    Invite member
                  </button>
                </div>
                <div class={INLINE_ROW}>
                  <span
                    class={ui({
                      display: "inline-block",
                      height: tokens.spacing[4],
                      width: tokens.spacing[4],
                      borderRadius: tokens.radius.full,
                      backgroundColor: tokens.color.primary,
                    })}
                    aria-label="Primary swatch"
                  />
                  <span
                    class={ui({
                      display: "inline-block",
                      height: tokens.spacing[4],
                      width: tokens.spacing[4],
                      borderRadius: tokens.radius.full,
                      backgroundColor: tokens.color.accent,
                    })}
                  />
                  <span
                    class={ui({
                      display: "inline-block",
                      height: tokens.spacing[4],
                      width: tokens.spacing[4],
                      borderRadius: tokens.radius.full,
                      backgroundColor: tokens.color.semantic.error,
                    })}
                  />
                  <span class={MUTED_CAPTION_CLASS}>Tokens from {props.previewName}</span>
                </div>
              </div>
            </div>
          </Show>
        </div>
      </Section>

      <div class={FOOTER_ROW_CLASS}>
        <button type="button" class={button({ tone: "secondary" })} onClick={props.onCancel}>
          Cancel
        </button>
        <StepFooter
          busy={props.busy || !props.canContinue}
          onBack={props.onBack}
          onContinue={props.onContinue}
        />
      </div>
      <Show when={!props.canContinue}>
        <p class={MUTED_CAPTION_CLASS}>Fix the validation messages above to continue.</p>
      </Show>
    </>
  );
}

function ToolsStep(props: {
  inspect: Inspect;
  linter: "oxlint" | "eslint" | "none";
  skill: boolean;
  brandSkill: boolean;
  skillDir: string;
  mcp: boolean;
  installMode: "auto" | "manual";
  packageManager: string;
  busy: boolean;
  onLinter: (value: "oxlint" | "eslint" | "none") => void;
  onSkill: (value: boolean) => void;
  onBrandSkill: (value: boolean) => void;
  onSkillDir: (value: string) => void;
  onMcp: (value: boolean) => void;
  onInstallMode: (value: "auto" | "manual") => void;
  onPackageManager: (value: string) => void;
  onCancel: () => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const homes = () => {
    const found = new Set(props.inspect.skills.homes.map((home) => home.dir));
    found.add(".agents/skills");
    found.add(".claude/skills");
    found.add(".cursor/skills");
    return [...found];
  };
  const managerNeedsChoice =
    props.inspect.packageManager.suggested === "unknown" ||
    props.inspect.packageManager.conflicting.length > 0;
  return (
    <>
      <Section title="Connect your tools" caption="Enable Spin's lint rules, skill, and MCP server.">
        <div class={STACKED}>
          <div class={FIELD_LABEL_CLASS}>
            <span class={MUTED_HEADING_CLASS}>Linter</span>
            <div class={WRAP_ROW_CLASS} role="group" aria-label="Linter">
              <For each={["oxlint", "eslint", "none"] as const}>
                {(choice) => (
                  <button
                    type="button"
                    class={cx(
                      button({ tone: "secondary", size: "sm" }),
                      props.linter === choice ? SELECTED_CLASS : undefined,
                    )}
                    aria-pressed={props.linter === choice}
                    onClick={() => props.onLinter(choice)}
                  >
                    {choice === "none" ? "Skip" : choice}
                  </button>
                )}
              </For>
            </div>
            <span class={MUTED_CAPTION_CLASS}>
              {props.inspect.linter.config !== null
                ? `Existing config: ${props.inspect.linter.config.file}${props.inspect.linter.config.compatible ? "" : " (needs manual merge)"}`
                : "No existing linter config was found."}
            </span>
          </div>

          <div class={FIELD_LABEL_CLASS}>
            <span class={MUTED_HEADING_CLASS}>Agent skill</span>
            <label class={PRIMITIVE_LABEL}>
              <input
                type="checkbox"
                checked={props.skill}
                aria-label="Project skill"
                onChange={(event) => props.onSkill(event.currentTarget.checked)}
              />
              Install the project skill
            </label>
            <label class={PRIMITIVE_LABEL}>
              <input
                type="checkbox"
                checked={props.brandSkill}
                aria-label="Brand skill"
                onChange={(event) => props.onBrandSkill(event.currentTarget.checked)}
              />
              Install the brand skill
            </label>
            <label class={FIELD_ROW_CLASS}>
              Skill directory
              <select
                class={TEXT_INPUT_CLASS}
                aria-label="Skill directory"
                value={props.skillDir}
                onChange={(event) => props.onSkillDir(event.currentTarget.value)}
              >
                <For each={homes()}>
                  {(home) => {
                    const state = props.inspect.skills.homes.find((entry) => entry.dir === home);
                    return (
                      <option value={home}>
                        {home}
                        {state?.general ? " (installed)" : ""}
                      </option>
                    );
                  }}
                </For>
              </select>
            </label>
          </div>

          <div class={FIELD_LABEL_CLASS}>
            <span class={MUTED_HEADING_CLASS}>MCP server</span>
            <label class={PRIMITIVE_LABEL}>
              <input
                type="checkbox"
                checked={props.mcp}
                aria-label="Spin MCP server"
                onChange={(event) => props.onMcp(event.currentTarget.checked)}
              />
              Configure Spin MCP in .mcp.json
            </label>
            <span class={MUTED_CAPTION_CLASS}>
              {props.inspect.mcp.present
                ? props.inspect.mcp.configured
                  ? "Already configured in .mcp.json."
                  : props.inspect.mcp.problem ?? "The Spin entry will be updated in .mcp.json."
                : "Adds only the spin entry; other servers are preserved."}
            </span>
          </div>

          <div class={FIELD_LABEL_CLASS}>
            <span class={MUTED_HEADING_CLASS}>Installation</span>
            <label class={FIELD_ROW_CLASS}>
              Package manager
              <select
                class={TEXT_INPUT_CLASS}
                aria-label="Package manager"
                value={props.packageManager}
                onChange={(event) => props.onPackageManager(event.currentTarget.value)}
              >
                <Show when={managerNeedsChoice}>
                  <option value="">Choose a package manager</option>
                </Show>
                <For each={["npm", "pnpm", "yarn", "bun"] as const}>
                  {(manager) => <option value={manager}>{manager}</option>}
                </For>
              </select>
            </label>
            <Show when={props.inspect.packageManager.conflicting.length > 0}>
              <span class={MUTED_CAPTION_CLASS}>
                Conflicting evidence: {props.inspect.packageManager.conflicting.join(", ")}
              </span>
            </Show>
            <div class={WRAP_ROW_CLASS} role="group" aria-label="Dependency installation">
              <button
                type="button"
                class={cx(
                  button({ tone: "secondary", size: "sm" }),
                  props.installMode === "auto" ? SELECTED_CLASS : undefined,
                )}
                aria-pressed={props.installMode === "auto"}
                onClick={() => props.onInstallMode("auto")}
              >
                Install automatically
              </button>
              <button
                type="button"
                class={cx(
                  button({ tone: "secondary", size: "sm" }),
                  props.installMode === "manual" ? SELECTED_CLASS : undefined,
                )}
                aria-pressed={props.installMode === "manual"}
                onClick={() => props.onInstallMode("manual")}
              >
                Manual installation
              </button>
            </div>
          </div>
        </div>
      </Section>

      <div class={FOOTER_ROW_CLASS}>
        <button type="button" class={button({ tone: "secondary" })} onClick={props.onBack}>
          Back
        </button>
        <button type="button" class={button({ tone: "secondary" })} onClick={props.onCancel}>
          Cancel
        </button>
        <button type="button" class={button({})} disabled={props.busy} onClick={props.onContinue}>
          Review changes
        </button>
      </div>
    </>
  );
}

function ReviewStep(props: {
  inspect: Inspect;
  plan: Plan | null;
  planError: string | null;
  busy: boolean;
  onBack: () => void;
  onCancel: () => void;
  onApply: () => void;
  onRefresh: () => void;
}) {
  return (
    <>
      <Section title="Review changes" caption="Nothing has been written yet.">
        <Show when={props.planError}>
          {(message) => (
            <div class={CONFLICT_BOX} role="alert">
              <strong>Could not plan this setup</strong>
              <span>{message()}</span>
            </div>
          )}
        </Show>
        <Show when={props.plan}>
          {(current) => (
            <div class={STACKED}>
              <Show when={current().conflicts.length > 0}>
                <div class={CONFLICT_BOX} role="alert">
                  <strong>Conflicts to resolve before applying</strong>
                  <For each={current().conflicts}>{(conflict) => <span>{conflict}</span>}</For>
                </div>
              </Show>
              <Show when={current().warnings.length > 0}>
                <div class={NOTICE_BOX}>
                  <strong>Warnings</strong>
                  <For each={current().warnings}>{(warning) => <span>{warning}</span>}</For>
                </div>
              </Show>

              <div class={NOTICE_BOX}>
                <strong>Target</strong>
                <span class={ui({ textStyle: "code" })}>
                  {current().mode === "app" ? "Add Spin to an existing app" : "Create a design system package"}
                  {" · "}
                  {current().target}
                </span>
              </div>

              <div class={STACKED}>
                <h3 class={ui({ textStyle: "title" })}>Files</h3>
                <For each={current().files}>
                  {(file) => (
                    <details class={FILE_DETAILS}>
                      <summary class={FILE_SUMMARY}>
                        {file.action} · <SpinFile path={file.path} />
                      </summary>
                      <p class={MUTED_CAPTION_CLASS}>{file.summary}</p>
                      <pre class={DIFF_TEXT}>{file.diff}</pre>
                    </details>
                  )}
                </For>
              </div>

              <Show when={current().install}>
                {(install) => (
                  <div class={NOTICE_BOX}>
                    <strong>Install</strong>
                    <p class={MUTED}>
                      Working directory:{" "}
                      <code class={ui({ textStyle: "code" })}>{install().cwd}</code>
                    </p>
                    <pre class={CODE_BLOCK}>{install().display}</pre>
                    <p class={MUTED}>{install().lockfileImpact}</p>
                    <p class={MUTED}>{install().lifecycle}</p>
                    <div class={STACKED}>
                      <For each={install().packages}>
                        {(entry) => (
                          <div class={INLINE_ROW}>
                            <code class={ui({ textStyle: "code" })}>{entry.name}</code>
                            <span>{entry.range}</span>
                            <span class={MUTED_CAPTION_CLASS}>{entry.reason}</span>
                          </div>
                        )}
                      </For>
                    </div>
                  </div>
                )}
              </Show>

              <Show when={Object.keys(current().dependencyVersions).length > 0}>
                <div class={NOTICE_BOX}>
                  <strong>Dependency versions</strong>
                  <For each={Object.entries(current().dependencyVersions)}>
                    {([name, version]) => (
                      <div class={INLINE_ROW}>
                        <code class={ui({ textStyle: "code" })}>{name}</code>
                        <span>{version}</span>
                      </div>
                    )}
                  </For>
                </div>
              </Show>

              <Show when={current().manual.length > 0}>
                <div class={CONFLICT_BOX}>
                  <strong>Action required</strong>
                  <For each={current().manual}>
                    {(step) => (
                      <details class={FILE_DETAILS} open={step.required}>
                        <summary class={FILE_SUMMARY}>{step.title}</summary>
                        <p>{step.detail}</p>
                        <Show when={step.path}>
                          {(path) => (
                            <p class={MUTED}>
                              File: <SpinFile path={path()} />
                            </p>
                          )}
                        </Show>
                        <Show when={step.code}>
                          {(code) => <pre class={CODE_BLOCK}>{code()}</pre>}
                        </Show>
                      </details>
                    )}
                  </For>
                </div>
              </Show>

              <div class={FOOTER_ROW_CLASS}>
                <button type="button" class={button({ tone: "secondary" })} onClick={props.onBack}>
                  Back
                </button>
                <button type="button" class={button({ tone: "secondary" })} onClick={props.onRefresh}>
                  Refresh plan
                </button>
                <button type="button" class={button({ tone: "secondary" })} onClick={props.onCancel}>
                  Cancel
                </button>
                <button
                  type="button"
                  class={button({ tone: "primary" })}
                  disabled={props.busy || !current().canApply}
                  onClick={props.onApply}
                >
                  {props.busy ? "Applying…" : "Apply changes"}
                </button>
              </div>
            </div>
          )}
        </Show>
        <Show when={props.plan === null && props.planError === null}>
          <p class={MUTED}>Building the plan…</p>
        </Show>
      </Section>
    </>
  );
}

function ResultStep(props: {
  result: ApplyResult;
  busy: boolean;
  onOpen: () => void;
  onBack: () => void;
}) {
  const statusTitle = () => {
    if (props.result.status === "applied") return "Applied";
    if (props.result.status === "action_required") return "Action required";
    if (props.result.status === "stale") return "Review is stale";
    return "Could not apply";
  };
  return (
    <Section title={statusTitle()} caption={props.result.target}>
      <div class={STACKED}>
        <Show when={props.result.error}>
          {(message) => (
            <div class={CONFLICT_BOX} role="alert">
              <span>{message()}</span>
            </div>
          )}
        </Show>
        <Show when={props.result.written.length > 0}>
          <div class={NOTICE_BOX}>
            <strong>Written files</strong>
            <For each={props.result.written}>
              {(path) => (
                <code class={ui({ textStyle: "code" })}>
                  <SpinFile path={path} />
                </code>
              )}
            </For>
          </div>
        </Show>
        <Show when={props.result.installed}>
          {(installed) => (
            <div class={CONFLICT_BOX}>
              <strong>Install {installed().ok ? "completed" : "failed"}</strong>
              <pre class={CODE_BLOCK}>{installed().command.join(" ")}</pre>
              <Show when={installed().output !== ""}>
                <pre class={CODE_BLOCK}>{installed().output}</pre>
              </Show>
            </div>
          )}
        </Show>
        <Show when={props.result.manual.length > 0}>
          <div class={CONFLICT_BOX}>
            <strong>Action required</strong>
            <For each={props.result.manual}>
              {(step) => (
                <details class={FILE_DETAILS} open={step.required}>
                  <summary class={FILE_SUMMARY}>{step.title}</summary>
                  <p>{step.detail}</p>
                  <Show when={step.path}>
                    {(path) => (
                      <p class={MUTED}>
                        File: <SpinFile path={path()} />
                      </p>
                    )}
                  </Show>
                  <Show when={step.code}>
                    {(code) => <pre class={CODE_BLOCK}>{code()}</pre>}
                  </Show>
                </details>
              )}
            </For>
          </div>
        </Show>
        <div class={FOOTER_ROW_CLASS}>
          <button
            type="button"
            class={button({ tone: "primary" })}
            disabled={
              props.busy ||
              props.result.status === "stale" ||
              (props.result.status === "error" && props.result.written.length === 0)
            }
            onClick={props.onOpen}
          >
            Open Studio
          </button>
          <button type="button" class={button({ tone: "secondary" })} onClick={props.onBack}>
            Back to tools
          </button>
        </div>
      </div>
    </Section>
  );
}
