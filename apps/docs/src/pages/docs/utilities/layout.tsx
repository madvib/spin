import { icon } from "minimal-ui/icons";
import { createSignal, For, Show, type JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader, Section, languageDoc } from "@docs/ui/page-header.tsx";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button, card } from "minimal-ui/primitives";
import { layoutGuide } from "./layout-guide.ts";

function readGroupStep(group: string, step: string, fallback: string): string {
  const doc = languageDoc() as Record<string, unknown>;
  const table = doc[group] as Record<string, { $value?: unknown }> | undefined;
  const raw = table?.[step]?.$value;
  return typeof raw === "string" || typeof raw === "number" ? String(raw) : fallback;
}

const SCALE_ROWS = [
  { step: "4", bar: ui({ width: tokens.spacing[4] }) },
  { step: "8", bar: ui({ width: tokens.spacing[8] }) },
  { step: "12", bar: ui({ width: tokens.spacing[12] }) },
  { step: "16", bar: ui({ width: tokens.spacing[16] }) },
] as const;

function ScalePreview(): JSX.Element {
  return (
    <div
      role="group"
      aria-label="Spacing scale in the current theme"
      class={ui({
        display: "grid",
        gap: tokens.spacing[3],
        marginBlock: tokens.spacing[4],
        padding: tokens.spacing[4],
        borderRadius: tokens.radius.lg,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        backgroundColor: tokens.color.surface_raised,
      })}
    >
      <span class={ui({ textStyle: "overline", color: tokens.color.text_muted })}>
        Spacing scale
      </span>
      <For each={SCALE_ROWS}>
        {(row) => (
          <div class={ui({ display: "grid", gap: tokens.spacing[1] })}>
            <div
              class={ui({
                display: "flex",
                alignItems: "baseline",
                justifyContent: "between",
                gap: tokens.spacing[3],
              })}
            >
              <code class={ui({ textStyle: "code" })}>tokens.spacing[{row.step}]</code>
              <code class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
                {readGroupStep("spacing", row.step, "—")}
              </code>
            </div>
            <span
              aria-hidden="true"
              class={cx(
                row.bar,
                ui({
                  display: "block",
                  height: tokens.spacing[2],
                  borderRadius: tokens.radius.sm,
                  backgroundColor: tokens.color.primary,
                }),
              )}
            />
          </div>
        )}
      </For>
    </div>
  );
}

const REGIONS = ["us-east", "eu-central", "ap-northeast"] as const;

function ResponsivePreview(): JSX.Element {
  return (
    <div
      role="group"
      aria-label="Responsive regions preview"
      class={ui({
        display: "grid",
        gridTemplateColumns: { base: 1, sm: 2, lg: 3 },
        gap: tokens.spacing[3],
        maxWidth: tokens.breakpoint.lg,
        marginInline: "auto",
        marginBlock: tokens.spacing[4],
      })}
    >
      <For each={REGIONS}>
        {(region) => (
          <article class={card().root}>
            <div>
              <h3 class={ui({ textStyle: "subtitle" })}>{region}</h3>
              <p class={ui({ textStyle: "body-sm", color: tokens.color.text_muted })}>
                Active edge region
              </p>
            </div>
          </article>
        )}
      </For>
    </div>
  );
}

const TRIGGER = cx(
  button({ tone: "secondary", size: "sm" }),
  ui({ position: "relative", anchorName: "--release-menu" }),
);

const PANEL_BASE = {
  position: "absolute" as const,
  positionAnchor: "--release-menu",
  zIndex: tokens.z_index.dropdown,
  display: "grid",
  gap: tokens.spacing[1],
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid" as const,
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
  padding: tokens.spacing[3],
  boxShadow: tokens.shadow.lg,
};

const PANEL_TOP = ui({ ...PANEL_BASE, positionArea: "top" });
const PANEL_BOTTOM = ui({ ...PANEL_BASE, positionArea: "bottom span-right" });

function AnchorPreview(): JSX.Element {
  const [area, setArea] = createSignal<"top" | "bottom">("bottom");
  const [open, setOpen] = createSignal(true);
  const place = (next: "top" | "bottom"): void => {
    setArea(next);
    setOpen(true);
  };
  return (
    <div class={ui({ display: "grid", gap: tokens.spacing[3], marginBlock: tokens.spacing[4] })}>
      <div
        role="group"
        aria-label="Anchor preview controls"
        class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[2] })}
      >
        <button
          type="button"
          aria-pressed={area() === "bottom"}
          class={
            area() === "bottom"
              ? button({ tone: "primary", size: "sm" })
              : button({ tone: "secondary", size: "sm" })
          }
          onClick={() => place("bottom")}
        >
          Below
        </button>
        <button
          type="button"
          aria-pressed={area() === "top"}
          class={
            area() === "top"
              ? button({ tone: "primary", size: "sm" })
              : button({ tone: "secondary", size: "sm" })
          }
          onClick={() => place("top")}
        >
          Above
        </button>
      </div>
      <div
        role="group"
        aria-label="Anchored panel preview"
        class={ui({
          isolation: "isolate",
          position: "relative",
          display: "flex",
          flexDirection: "column",
          alignItems: "start",
          justifyContent: "center",
          minHeight: tokens.spacing[56],
          borderRadius: tokens.radius.lg,
          borderWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          backgroundColor: tokens.color.surface,
          padding: tokens.spacing[4],
        })}
      >
        <Show when={open()}>
          <div class={area() === "top" ? PANEL_TOP : PANEL_BOTTOM}>
            <strong>{area() === "top" ? "Pinned above trigger" : "Pinned below trigger"}</strong>
            <code class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
              {area() === "top" ? 'positionArea: "top"' : 'positionArea: "bottom span-right"'}
            </code>
          </div>
        </Show>
        <button
          type="button"
          class={TRIGGER}
          aria-expanded={open()}
          onClick={() => setOpen((value) => !value)}
        >
          Release targets
        </button>
      </div>
    </div>
  );
}

const ICON_STEPS = [
  { size: "sm", label: "Small", glyph: icon("calendar", { size: "sm" }) },
  { size: "md", label: "Default", glyph: icon("calendar", { size: "md" }) },
  { size: "lg", label: "Large", glyph: icon("calendar", { size: "lg" }) },
] as const;

function IconPreview(): JSX.Element {
  return (
    <div
      role="group"
      aria-label="Icon sizes in the current theme"
      class={ui({
        display: "grid",
        gridTemplateColumns: { base: 1, sm: 3 },
        gap: tokens.spacing[3],
        marginBlock: tokens.spacing[4],
      })}
    >
      <For each={ICON_STEPS}>
        {(item) => (
          <div
            class={ui({
              display: "flex",
              alignItems: "center",
              gap: tokens.spacing[3],
              borderRadius: tokens.radius.lg,
              borderWidth: tokens.border.width,
              borderStyle: "solid",
              borderColor: tokens.color.border,
              backgroundColor: tokens.color.surface_raised,
              padding: tokens.spacing[3],
            })}
          >
            <span
              class={cx(item.glyph, ui({ flexShrink: 0, color: tokens.color.primary }))}
              aria-hidden="true"
            />
            <div class={ui({ display: "grid", gap: tokens.spacing[1] })}>
              <strong class={ui({ textStyle: "label" })}>{item.label}</strong>
              <code class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
                {item.size} · {readGroupStep("icon", item.size, "—")}
              </code>
            </div>
          </div>
        )}
      </For>
    </div>
  );
}

const PALETTE_TRIGGER = cx(
  button({ tone: "bare" }),
  ui({
    display: "inline-flex",
    alignItems: "center",
    gap: tokens.spacing[2],
    borderRadius: tokens.radius.md,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface,
    color: tokens.color.text,
    paddingInline: tokens.spacing[3],
    paddingBlock: tokens.spacing[1],
  }),
);

function BarePreview(): JSX.Element {
  return (
    <div
      role="group"
      aria-label="Ghost and bare controls preview"
      class={ui({
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: tokens.spacing[3],
        marginBlock: tokens.spacing[4],
        borderRadius: tokens.radius.md,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        backgroundColor: tokens.color.surface,
        padding: tokens.spacing[4],
      })}
    >
      <button type="button" class={button({ tone: "ghost", size: "sm" })}>
        Ghost action
      </button>
      <button type="button" class={PALETTE_TRIGGER}>
        <span>Command palette</span>
        <kbd>⌘K</kbd>
      </button>
    </div>
  );
}

export default function StylingLayout(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Layout"
        lede="Compose space, responsive layouts, positioned elements and icons from theme tokens."
      />
      <For each={layoutGuide}>
        {(section) => (
          <Section id={section.id} title={section.title}>
            <Markdown text={section.text} />
            <Show when={section.id === "scale"}>
              <ScalePreview />
            </Show>
            <Show when={section.id === "responsive"}>
              <ResponsivePreview />
            </Show>
            <Show when={section.id === "anchors"}>
              <AnchorPreview />
            </Show>
            <Show when={section.id === "icons"}>
              <IconPreview />
            </Show>
            <Show when={section.id === "bare"}>
              <BarePreview />
            </Show>
          </Section>
        )}
      </For>
    </main>
  );
}
