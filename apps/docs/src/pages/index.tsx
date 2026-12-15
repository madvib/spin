import { icon } from "minimal-ui/icons";
import { createEffect, createSignal, For, Match, onCleanup, onMount, Show, Switch } from "solid-js";
import type { JSX } from "solid-js";
import { A, useNavigate } from "@solidjs/router";
import { COMPONENT_ICONS, UNIFIED_COMPONENT_GROUPS } from "@spinjs/runtime";
// Only the specimens the hover cards mount.
import "@spinjs/runtime/mode-picker/examples/basic.spin";
import "@spinjs/runtime/theme-picker/examples/basic.spin";
import "@spinjs/runtime/tabs/examples/basic.spin";
import "@spinjs/runtime/menu/examples/basic.spin";
import "@spinjs/runtime/pagination/examples/basic.spin";
import "@spinjs/runtime/steps/examples/basic.spin";
import "@spinjs/runtime/angle-slider/examples/basic.spin";
import "@spinjs/runtime/date-input/examples/basic.spin";
import { primitiveContracts } from "@spinjs/primitives/contracts";
import { primitiveElements } from "@spinjs/primitives/catalog";
import {
  Mark,
  type MarkPluckEvent,
  mode,
  palette,
  paletteOptions,
  setPalette,
  setTheme,
  spacing,
  languageList,
  theme,
} from "@spinjs/kit";
import { blur, cx, dvh, mix, rem, sub, ui, v } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { badge, button, kbd, progress, switchInput } from "minimal-ui/primitives";
const STAGE_COUNT = 7;
const WHEEL_THRESHOLD = 62;
const STEP_COOLDOWN_MS = 650;
const AUTOPLAY_MS = 10500;
const COPIED_FEEDBACK_MS = 1400;
const HOVER_OPEN_DELAY_MS = 90;
const HOVER_CLOSE_DELAY_MS = 150;
const TOUCH_MIN_SWIPE_PX = 44;
const HOVER_CARD_WIDTH_PX = 480;
const HOVER_CARD_HEIGHT_PX = 220;
const HOVER_EDGE_PX = 16;
const HOVER_GAP_PX = 10;
const HOVER_MIN_TOP_PX = 64;
const STAGE_INDICES = Array.from({ length: STAGE_COUNT }, (_, idx) => idx);

const EYEBROW_CLASS = ui({
  textStyle: "code",
  textTransform: "uppercase",
  color: tokens.color.primary,
});
const HEADING_BOX_CLASS = ui({
  display: "flex",
  maxWidth: "full",
  flexDirection: "column",
  gap: { base: tokens.spacing[1], sm: tokens.spacing[2] },
  borderRadius: tokens.radius.md,
  backgroundColor: mix(tokens.color.surface, "transparent", 40),
  paddingBlock: tokens.spacing[1],
  backdropFilter: blur(2),
});
const SECTION_CLASS = ui({
  pointerEvents: "auto",
  marginBlock: "auto",
  display: "flex",
  width: "full",
  minWidth: 0,
  maxWidth: rem(29),
  flexDirection: "column",
  alignItems: "start",
  gap: { base: tokens.spacing[2], sm: tokens.spacing[3] },
});
const HERO_SECTION_CLASS = ui({
  pointerEvents: "auto",
  marginBlock: "auto",
  display: "flex",
  width: "full",
  minWidth: 0,
  maxWidth: rem(42),
  flexDirection: "column",
  alignItems: "start",
  gap: { base: tokens.spacing[2], sm: tokens.spacing[4] },
});
const PANEL_CLASS = ui({
  display: "flex",
  width: "full",
  maxWidth: "full",
  flexDirection: "column",
  gap: { base: tokens.spacing[2], sm: tokens.spacing[3] },
  borderRadius: tokens.radius.lg,
  borderColor: tokens.color.border_strong,
  backgroundColor: tokens.color.surface_raised,
  padding: { base: tokens.spacing[3], sm: tokens.spacing[4] },
  boxShadow: tokens.shadow.sm,
});
const PANEL_FOOTER_CLASS = ui({
  display: "flex",
  alignItems: "center",
  justifyContent: "between",
  gap: tokens.spacing[4],
  textStyle: "caption",
});
const PRIMARY_LINK_CLASS = ui({
  textStyle: "body-emphasized",
  color: tokens.color.primary,
  textDecorationLine: "none",
  states: { hover: { textDecorationLine: "underline" } },
});
const ROW_CLASS = ui({
  display: "flex",
  alignItems: "center",
  justifyContent: "between",
  gap: tokens.spacing[2],
  borderBottomWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  paddingBottom: { base: tokens.spacing[1], sm: tokens.spacing[2] },
});
const SWATCH_DOT_CLASS = ui({
  height: tokens.spacing[2],
  width: tokens.spacing[2],
  borderRadius: tokens.radius.full,
  backgroundColor: tokens.color.primary,
});
const FAB_ICON_BUTTON_CLASS = cx(
  button({ tone: "bare" }),
  ui({
    display: "inline-flex",
    height: tokens.spacing[5],
    width: tokens.spacing[5],
    alignItems: "center",
    justifyContent: "center",
    borderRadius: tokens.radius.full,
    padding: 0,
    textStyle: "caption",
    transitionProperty: "colors",
    transitionDuration: tokens.motion.duration.fast,
  }),
);
const FAB_DOT_ACTIVE_CLASS = cx(
  button({ tone: "bare" }),
  ui({
    height: tokens.spacing[2],
    borderRadius: tokens.radius.full,
    width: tokens.spacing[4],
    backgroundColor: tokens.color.primary,
    color: tokens.color.on_primary,
    transitionProperty: "all",
    transitionDuration: tokens.motion.duration.fast,
  }),
);
const FAB_DOT_INACTIVE_CLASS = cx(
  button({ tone: "bare" }),
  ui({
    height: tokens.spacing[2],
    borderRadius: tokens.radius.full,
    width: tokens.spacing[2],
    backgroundColor: tokens.color.surface_raised,
    transitionProperty: "all",
    transitionDuration: tokens.motion.duration.fast,
    states: {
      hover: {
        backgroundColor: tokens.color.secondary,
        color: tokens.color.on_secondary,
      },
    },
  }),
);
const TRUNCATED_CLASS = ui({
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});
const MUTED_CLASS = ui({ color: tokens.color.text_muted });
const ROW_GROUP_CLASS = ui({
  display: "flex",
  flexShrink: 0,
  alignItems: "center",
  gap: tokens.spacing[2],
});
const FAB_NAV_BUTTON_CLASS = cx(
  FAB_ICON_BUTTON_CLASS,
  ui({
    states: {
      hover: { backgroundColor: tokens.color.surface },
      disabled: { opacity: tokens.opacity[40] },
    },
  }),
);
const CHIP_BASE_CLASS = cx(
  button({ tone: "bare" }),
  ui({
    display: "inline-flex",
    height: tokens.spacing[7],
    alignItems: "center",
    borderRadius: tokens.radius.md,
    paddingInline: tokens.spacing[2],
    transitionProperty: "colors",
    transitionDuration: tokens.motion.duration.fast,
  }),
);
const SEGMENTED_GROUP_CLASS = ui({
  display: "inline-flex",
  alignItems: "center",
  gap: tokens.spacing[1],
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
  padding: tokens.spacing[1],
  boxShadow: tokens.shadow.sm,
});
const DTCG_TAB_BASE_CLASS = cx(
  button({ tone: "bare" }),
  ui({
    borderRadius: tokens.radius.md,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    paddingInline: tokens.spacing[2],
    paddingBlock: tokens.spacing[1],
    transitionProperty: "colors",
    transitionDuration: tokens.motion.duration.fast,
  }),
);
const UTIL_CHIP_CLASS = cx(
  button({ tone: "bare" }),
  ui({
    borderRadius: tokens.radius.md,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface,
    paddingInline: tokens.spacing[2],
    paddingBlock: tokens.spacing[1],
    textStyle: "code",
    color: tokens.color.primary,
    states: { hover: { borderColor: tokens.color.primary } },
  }),
);
const UTIL_TRY_ACTIVE_CLASS = cx(
  button({ tone: "bare" }),
  ui({
    borderRadius: tokens.radius.md,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.primary,
    backgroundColor: tokens.color.primary,
    color: tokens.color.on_primary,
    paddingInline: tokens.spacing[2],
    paddingBlock: tokens.spacing[1],
    textStyle: "code",
  }),
);
const UTIL_TRY_INACTIVE_CLASS = cx(
  button({ tone: "bare" }),
  ui({
    borderRadius: tokens.radius.md,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface,
    color: tokens.color.text_muted,
    paddingInline: tokens.spacing[2],
    paddingBlock: tokens.spacing[1],
    textStyle: "code",
  }),
);
const FINDING_ROW_BASE_CLASS = cx(
  button({ tone: "bare" }),
  ui({
    display: "flex",
    width: "full",
    minWidth: 0,
    alignItems: "center",
    justifyContent: "between",
    gap: tokens.spacing[2],
    borderRadius: tokens.radius.md,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    backgroundColor: tokens.color.surface,
    paddingInline: tokens.spacing[3],
    paddingBlock: tokens.spacing[2],
    textAlign: "left",
    transitionProperty: "colors",
    transitionDuration: tokens.motion.duration.fast,
  }),
);
const STAGE_FEATURES = [
  { title: "Theme & Type", caption: "Palettes & scales" },
  { title: "Contrast Gate", caption: "AA / AAA matrix" },
  { title: "Icons & Motion", caption: "Glyphs & easing" },
  { title: "Recipes", caption: "Copyable markup" },
] as const;

const MACHINE_COUNT = UNIFIED_COMPONENT_GROUPS.reduce(
  (total, group) =>
    total + group.members.filter((member) => member.startsWith("component-")).length,
  0,
);
const ELEMENT_COUNT = primitiveElements().filter(
  (element) => primitiveContracts[element.name] !== undefined,
).length;

const PACKAGE_MANAGERS = [
  { id: "bun", command: "bun add -d @spinjs/dev && bun add @spinjs/runtime" },
  { id: "npm", command: "npm i -D @spinjs/dev && npm i @spinjs/runtime" },
  { id: "pnpm", command: "pnpm add -D @spinjs/dev && pnpm add @spinjs/runtime" },
  { id: "yarn", command: "yarn add -D @spinjs/dev && yarn add @spinjs/runtime" },
  { id: "deno", command: "deno add -D npm:@spinjs/dev && deno add npm:@spinjs/runtime" },
] as const;

type PackageManager = (typeof PACKAGE_MANAGERS)[number]["id"];

function isPackageManager(value: string): value is PackageManager {
  return PACKAGE_MANAGERS.some((manager) => manager.id === value);
}

interface HoverTileSpec {
  readonly name: string;
  readonly href: string;
  readonly icon: string;
  readonly mountHtml: string;
  readonly meta: string;
}

const MACHINE_TILES = [
  "mode-picker",
  "theme-picker",
  "tabs",
  "menu",
  "pagination",
  "steps",
  "angle-slider",
  "date-input",
] as const;

function machineTile(name: (typeof MACHINE_TILES)[number]): HoverTileSpec {
  return {
    name,
    href: `/components/${name}`,
    icon: COMPONENT_ICONS[name] ?? icon("box"),
    mountHtml: `<${name}-basic></${name}-basic>`,
    meta: "state machine",
  };
}

const HOVER_TILES: readonly HoverTileSpec[] = MACHINE_TILES.map(machineTile);
interface DtcgTokenSample {
  readonly path: string;
  readonly type: string;
  readonly role: string;
  readonly sample: "color" | "font" | "radius";
  readonly sampleClass: string;
  readonly pairing: string;
}

const DTCG_SAMPLES: readonly DtcgTokenSample[] = [
  {
    path: "color.primary",
    type: "color",
    role: "Brand action fill & focus accent",
    sample: "color",
    sampleClass: ui({ backgroundColor: tokens.color.primary }),
    pairing: "Paired with color.on-primary (≥ 4.5:1 AA)",
  },
  {
    path: "font.style.lead.size",
    type: "dimension",
    role: "Subheading & lead type scale",
    sample: "font",
    sampleClass: ui({ textStyle: "lead" }),
    pairing: "Scales from font.size.xs to font.size.3xl",
  },
  {
    path: "radius.lg",
    type: "dimension",
    role: "Container & panel corner geometry",
    sample: "radius",
    sampleClass: ui({ borderRadius: tokens.radius.lg }),
    pairing: "Scales across button, card, dialog & panel",
  },
] as const;

interface OracleFinding {
  readonly id: string;
  readonly rule: string;
  readonly badCode: string;
  readonly fixedCode: string;
}

// Encoded so the docs build does not lint its own failing specimen.
const BAD_SCALE_SPECIMEN = atob("PGRpdiBjbGFzcz0icC0xMyByb3VuZGVkLVs3cHhdIj5DYXJkPC9kaXY+");

const ORACLE_FINDINGS: readonly OracleFinding[] = [
  {
    id: "hex",
    rule: "spin/no-handwritten-tokens",
    badCode: atob("PHNwYW4gc3R5bGU9ImNvbG9yOiAjYzgxMDJlIj5QaW5uZWQ8L3NwYW4+"),
    fixedCode: '<span class={ui({ color: tokens.color.primary })}>Pinned</span>',
  },
  {
    id: "scale",
    rule: "spin/closed-vocabulary",
    badCode: BAD_SCALE_SPECIMEN,
    fixedCode: '<div class={ui({ padding: tokens.spacing[6], borderRadius: tokens.radius.md })}>Card</div>',
  },
] as const;

export default function Home(): JSX.Element {
  const navigate = useNavigate();

  const [stage, setStage] = createSignal(0);
  const [reweaveKey, setReweaveKey] = createSignal(0);
  const [autoPlay, setAutoPlay] = createSignal(false);
  const [controlsUnlocked, setControlsUnlocked] = createSignal(false);
  const [pluckedToken, setPluckedToken] = createSignal("color.primary");

  const [copiedCmd, setCopiedCmd] = createSignal(false);
  const [packageManager, setPackageManager] = createSignal<PackageManager>("bun");
  const installCommand = (): string =>
    PACKAGE_MANAGERS.find((manager) => manager.id === packageManager())?.command ??
    PACKAGE_MANAGERS[0].command;

  const cssVarOf = (path: string): string => `--${path.replaceAll(".", "-")}`;
  const liveTokenValue = (path: string): string => {
    theme();
    mode();
    palette();
    spacing();
    if (typeof document === "undefined") return "";
    return getComputedStyle(document.documentElement).getPropertyValue(cssVarOf(path)).trim();
  };

  const [selectedDtcgIdx, setSelectedDtcgIdx] = createSignal(0);

  const [utilPad, setUtilPad] = createSignal<3 | 5>(3);
  const [utilRadius, setUtilRadius] = createSignal<"sm" | "lg">("lg");
  const [utilSurface, setUtilSurface] = createSignal<"surface" | "surface-raised">(
    "surface-raised",
  );
  const [utilTryInvalid, setUtilTryInvalid] = createSignal(false);

  const [switchChecked, setSwitchChecked] = createSignal(true);
  const [progressVal, setProgressVal] = createSignal(72);
  const [hoveredTile, setHoveredTile] = createSignal<HoverTileSpec | null>(null);
  const [hoverCardPos, setHoverCardPos] = createSignal<{ top: number; left: number }>({
    top: 180,
    left: 180,
  });
  let hoverOpenTimer: number | undefined;
  let hoverCloseTimer: number | undefined;
  let copiedTimer: number | undefined;
  onCleanup(() => window.clearTimeout(copiedTimer));

  const [fixedIds, setFixedIds] = createSignal<Record<string, boolean>>({
    hex: false,
    scale: false,
  });

  let wheelAccum = 0;
  let lastStepAt = 0;
  let touchStartY: number | null = null;

  const selectStage = (nextStage: number) => {
    const clamped = Math.max(0, Math.min(STAGE_COUNT - 1, nextStage));
    if (clamped > 0) setControlsUnlocked(true);
    setHoveredTile(null);
    wheelAccum = 0;
    lastStepAt = performance.now();
    setStage(clamped);
  };

  const stepStage = (delta: 1 | -1) => {
    const now = performance.now();
    if (now - lastStepAt < STEP_COOLDOWN_MS) return;
    const next = stage() + delta;
    if (next < 0 || next >= STAGE_COUNT) {
      wheelAccum = 0;
      return;
    }
    selectStage(next);
  };

  createEffect(() => {
    if (!autoPlay()) return;
    const id = window.setInterval(() => {
      const next = (stage() + 1) % STAGE_COUNT;
      selectStage(next);
    }, AUTOPLAY_MS);
    onCleanup(() => window.clearInterval(id));
  });

  onMount(() => {
    const overlayBlocksStage = (target: EventTarget | null): boolean => {
      if (document.querySelector("dialog[open], [popover]:popover-open") !== null) {
        return true;
      }
      const el = target instanceof HTMLElement ? target : null;
      if (el === null) return false;
      if (
        el.closest(
          "dialog, [popover], [role='listbox'], [data-part='content'][data-state='open']",
        ) !== null
      ) {
        return true;
      }
      return false;
    };

    const onWheel = (e: WheelEvent) => {
      if (overlayBlocksStage(e.target)) return;
      if (Math.abs(e.deltaY) < 2) return;
      e.preventDefault();
      const now = performance.now();
      if (now - lastStepAt < STEP_COOLDOWN_MS) {
        wheelAccum = 0;
        return;
      }
      if ((e.deltaY > 0 && wheelAccum < 0) || (e.deltaY < 0 && wheelAccum > 0)) {
        wheelAccum = 0;
      }
      wheelAccum += e.deltaY;
      if (wheelAccum >= WHEEL_THRESHOLD) {
        stepStage(1);
      } else if (wheelAccum <= -WHEEL_THRESHOLD) {
        stepStage(-1);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (overlayBlocksStage(e.target)) return;
      const tag = e.target instanceof HTMLElement ? e.target.tagName : null;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowDown" || e.key === "PageDown") {
        e.preventDefault();
        stepStage(1);
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        stepStage(-1);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (overlayBlocksStage(e.target)) {
        touchStartY = null;
        return;
      }
      touchStartY = e.touches[0]?.clientY ?? null;
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (touchStartY === null) return;
      const endY = e.changedTouches[0]?.clientY ?? touchStartY;
      const dy = touchStartY - endY;
      touchStartY = null;
      if (Math.abs(dy) >= TOUCH_MIN_SWIPE_PX) {
        stepStage(dy > 0 ? 1 : -1);
      }
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });

    onCleanup(() => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      window.clearTimeout(hoverOpenTimer);
      window.clearTimeout(hoverCloseTimer);
    });
  });

  const handlePluck = (ev: MarkPluckEvent) => {
    setPluckedToken(ev.token);
  };

  const copyInstall = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(installCommand());
    }
    setCopiedCmd(true);
    window.clearTimeout(copiedTimer);
    copiedTimer = window.setTimeout(() => setCopiedCmd(false), COPIED_FEEDBACK_MS);
  };

  const openTileHoverCard = (tile: HoverTileSpec, triggerEl: HTMLElement) => {
    window.clearTimeout(hoverCloseTimer);
    window.clearTimeout(hoverOpenTimer);
    hoverOpenTimer = window.setTimeout(() => {
      const r = triggerEl.getBoundingClientRect();
      const left = Math.max(
        HOVER_EDGE_PX,
        Math.min(window.innerWidth - HOVER_CARD_WIDTH_PX - HOVER_EDGE_PX, r.left),
      );
      const preferTop = r.top - HOVER_CARD_HEIGHT_PX - HOVER_GAP_PX;
      const top =
        preferTop > HOVER_MIN_TOP_PX
          ? preferTop
          : Math.min(
              window.innerHeight - HOVER_CARD_HEIGHT_PX - HOVER_EDGE_PX,
              r.bottom + HOVER_GAP_PX,
            );
      setHoverCardPos({ top: Math.round(top), left: Math.round(left) });
      setHoveredTile(tile);
    }, HOVER_OPEN_DELAY_MS);
  };

  const scheduleCloseTileHoverCard = () => {
    window.clearTimeout(hoverOpenTimer);
    window.clearTimeout(hoverCloseTimer);
    hoverCloseTimer = window.setTimeout(() => {
      setHoveredTile(null);
    }, HOVER_CLOSE_DELAY_MS);
  };

  const keepTileHoverCardOpen = () => {
    window.clearTimeout(hoverCloseTimer);
  };

  const toggleFix = (id: string) => {
    setFixedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const fixAllFindings = () => {
    setFixedIds({ hex: true, scale: true });
  };

  const remainingFindings = () => ORACLE_FINDINGS.filter((item) => !fixedIds()[item.id]).length;

  const currentDtcg = () => DTCG_SAMPLES[selectedDtcgIdx()] ?? DTCG_SAMPLES[0];

  const sectionHeading = (eyebrow: string, title: string, description: JSX.Element) => (
    <>
      <span class={EYEBROW_CLASS}>{eyebrow}</span>
      <div class={HEADING_BOX_CLASS}>
        <h2 class={ui({ textStyle: "title" })}>{title}</h2>
        <p class={MUTED_CLASS}>{description}</p>
      </div>
    </>
  );

  return (
    <main
      class={ui({
        position: "relative",
        width: "full",
        overflow: "hidden",
        height: sub(dvh(100), rem(3.5)),
      })}
    >
      <div
        class={ui({
          pointerEvents: "none",
          position: "fixed",
          inset: 0,
          zIndex: tokens.z_index.base,
          overflow: "hidden",
        })}
      >
        <Mark
          class={ui({ height: "full", width: "full", userSelect: "none" })}
          stage={stage()}
          reweaveKey={reweaveKey()}
          activeToken={pluckedToken()}
          onPluck={handlePluck}
          onSelectStage={(next: number) => selectStage(next)}
          onNavigateLayer={(href: string) => navigate(href)}
        />
      </div>

      <Show when={hoveredTile()}>
        {(tile) => (
          <div
            style={{
              "--hover-top": `${hoverCardPos().top}px`,
              "--hover-left": `${hoverCardPos().left}px`,
            }}
            class={ui({
              position: "fixed",
              top: v("--hover-top", 0),
              left: v("--hover-left", 0),
              width: rem(30),
              zIndex: tokens.z_index.modal,
            })}
            onPointerEnter={keepTileHoverCardOpen}
            onPointerLeave={scheduleCloseTileHoverCard}
          >
            <div
              class={ui({
                overflow: "hidden",
                borderRadius: tokens.radius.md,
                borderColor: tokens.color.border_strong,
                backgroundColor: tokens.color.surface_raised,
                boxShadow: tokens.shadow.lg,
              })}
            >
              <div
                class={ui({
                  display: "flex",
                  minHeight: rem(8),
                  alignItems: "center",
                  justifyContent: "center",
                  overflow: "visible",
                  borderBottomWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface,
                  padding: tokens.spacing[4],
                })}
              >
                <div
                  class={ui({
                    display: "flex",
                    width: "full",
                    minWidth: 0,
                    flexDirection: "column",
                    alignItems: "center",
                    textAlign: "left",
                  })}
                  innerHTML={tile().mountHtml}
                />
              </div>
              <div
                class={ui({
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "between",
                  gap: tokens.spacing[2],
                  paddingInline: tokens.spacing[4],
                  paddingBlock: tokens.spacing[2],
                })}
              >
                <span
                  class={ui({
                    display: "flex",
                    minWidth: 0,
                    alignItems: "center",
                    gap: tokens.spacing[2],
                    textStyle: "body",
                  })}
                >
                  <span
                    class={cx(
                      tile().icon,
                      ui({
                        display: "inline-block",
                        width: tokens.spacing[4],
                        height: tokens.spacing[4],
                        flexShrink: 0,
                        color: tokens.color.text_muted,
                      }),
                    )}
                    aria-hidden="true"
                  />
                  <span class={TRUNCATED_CLASS}>{tile().name}</span>
                </span>
                <span
                  class={ui({ flexShrink: 0, textStyle: "code", color: tokens.color.text_muted })}
                >
                  {tile().meta}
                </span>
              </div>
            </div>
          </div>
        )}
      </Show>

      <div
        class={ui({
          pointerEvents: "none",
          position: "fixed",
          insetInline: 0,
          bottom: tokens.spacing[4],
          zIndex: tokens.z_index.dropdown,
          display: "flex",
          justifyContent: { base: "start", sm: "center" },
          paddingInline: tokens.spacing[4],
        })}
      >
        <Show
          when={stage() > 0 || controlsUnlocked()}
          fallback={
            <button
              type="button"
              onClick={() => selectStage(1)}
              class={cx(
                button({ tone: "bare" }),
                ui({
                  pointerEvents: "auto",
                  display: "inline-flex",
                  width: "fit",
                  alignItems: "center",
                  gap: tokens.spacing[2],
                  borderRadius: tokens.radius.full,
                  borderColor: tokens.color.border_strong,
                  backgroundColor: tokens.color.surface_raised,
                  paddingInline: tokens.spacing[3],
                  paddingBlock: tokens.spacing[1],
                  textStyle: "code",
                  boxShadow: tokens.shadow.md,
                  transitionProperty: "colors",
                  transitionDuration: tokens.motion.duration.fast,
                  states: { hover: { borderColor: tokens.color.primary } },
                }),
              )}
            >
              <span
                class={ui({
                  height: tokens.spacing[2],
                  width: tokens.spacing[2],
                  borderRadius: tokens.radius.full,
                  backgroundColor: tokens.color.primary,
                  color: tokens.color.on_primary,
                })}
              />
              <span>Scroll</span>
              <span aria-hidden="true" class={ui({ color: tokens.color.primary })}>
                ↓
              </span>
            </button>
          }
        >
          <div
            class={ui({
              pointerEvents: "auto",
              display: "inline-flex",
              width: "fit",
              alignItems: "center",
              gap: { base: tokens.spacing[1], sm: tokens.spacing[2] },
              borderRadius: tokens.radius.full,
              borderColor: tokens.color.border_strong,
              backgroundColor: tokens.color.surface_raised,
              paddingInline: tokens.spacing[2],
              paddingBlock: tokens.spacing[1],
              boxShadow: tokens.shadow.md,
            })}
            role="group"
            aria-label="Stage controls"
          >
            <button
              type="button"
              disabled={stage() === 0}
              onClick={() => selectStage(stage() - 1)}
              class={FAB_NAV_BUTTON_CLASS}
              title="Previous stage"
              aria-label="Previous stage"
            >
              ‹
            </button>

            <div
              class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[1] })}
              role="tablist"
              aria-label="Stages"
            >
              <For each={STAGE_INDICES}>
                {(idx) => {
                  const active = () => stage() === idx;
                  return (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={active()}
                      aria-label={`Stage ${idx + 1}`}
                      onClick={() => selectStage(idx)}
                      class={active() ? FAB_DOT_ACTIVE_CLASS : FAB_DOT_INACTIVE_CLASS}
                    />
                  );
                }}
              </For>
            </div>

            <button
              type="button"
              disabled={stage() === STAGE_COUNT - 1}
              onClick={() => selectStage(stage() + 1)}
              class={FAB_NAV_BUTTON_CLASS}
              title="Next stage"
              aria-label="Next stage"
            >
              ›
            </button>

            <span class={ui({ color: tokens.color.border_strong })}>·</span>

            <button
              type="button"
              aria-pressed={autoPlay()}
              onClick={() => setAutoPlay((v) => !v)}
              class={
                autoPlay()
                  ? cx(FAB_ICON_BUTTON_CLASS, ui({
                      backgroundColor: tokens.color.primary,
                      color: tokens.color.on_primary,
                    }))
                  : cx(FAB_ICON_BUTTON_CLASS, ui({
                      color: tokens.color.text_muted,
                      states: { hover: { backgroundColor: tokens.color.surface } },
                    }))
              }
              title={autoPlay() ? "Pause auto-play" : "Auto-play stages"}
              aria-label="Toggle auto-play"
            >
              {autoPlay() ? "⏸" : "▷"}
            </button>

            <button
              type="button"
              onClick={() => setReweaveKey((k) => k + 1)}
              class={cx(
                FAB_ICON_BUTTON_CLASS,
                ui({
                  color: tokens.color.text_muted,
                  states: {
                    hover: { backgroundColor: tokens.color.surface, color: tokens.color.primary },
                  },
                }),
              )}
              title="Replay current ring weave"
              aria-label="Replay current ring weave"
            >
              ↻
            </button>
          </div>
        </Show>
      </div>

      <div
        class={ui({
          position: "relative",
          zIndex: 10,
          marginInline: "auto",
          display: "flex",
          height: "full",
          maxWidth: tokens.breakpoint.xl,
          overflowY: "auto",
          paddingInline: { base: tokens.spacing[4], sm: tokens.spacing[6], md: tokens.spacing[10] },
          paddingTop: tokens.spacing[2],
          paddingBottom: tokens.spacing[16],
          paddingBlock: { md: 0 },
        })}
      >
        <Switch>
          <Match when={stage() === 0}>
            <section
              id="sec-hero"
              class={HERO_SECTION_CLASS}
            >
              <span
                class={ui({
                  display: "inline-flex",
                  width: "fit",
                  maxWidth: "full",
                  alignItems: "center",
                  gap: tokens.spacing[2],
                  borderRadius: tokens.radius.full,
                  borderColor: tokens.color.border_strong,
                  backgroundColor: tokens.color.surface_raised,
                  paddingInline: tokens.spacing[3],
                  paddingBlock: tokens.spacing[1],
                  textStyle: "code",
                  color: tokens.color.text_muted,
                  boxShadow: tokens.shadow.sm,
                })}
              >
                <span
                  class={ui({
                    height: tokens.spacing[2],
                    width: tokens.spacing[2],
                    flexShrink: 0,
                    borderRadius: tokens.radius.full,
                    backgroundColor: tokens.color.primary,
                    color: tokens.color.on_primary,
                  })}
                />
                <span class={TRUNCATED_CLASS}>
                  UI for developers and coding agents
                </span>
              </span>

              <div class={HEADING_BOX_CLASS}>
                <h1 class={ui({ textStyle: "display" })}>A design system your build can check.</h1>

                <p class={MUTED_CLASS}>
                  Choose your colors, type and spacing in Studio. Spin gives you and your coding
                  agent the same styles and components. If either of you uses a button style that
                  doesn’t exist, the build points to the line.
                </p>
              </div>

              <div
                class={ui({
                  display: "flex",
                  width: "fit",
                  maxWidth: "full",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: tokens.spacing[2],
                })}
              >
                <A
                  href="/docs/getting-started/quickstart"
                  role="button"
                  class={cx(button({}), ui({ textDecorationLine: "none" }))}
                >
                  Quickstart →
                </A>
                <A
                  href="/components"
                  role="button"
                  class={cx(button({ tone: "secondary" }), ui({ textDecorationLine: "none" }))}
                >
                  Components
                </A>
                <A
                  href="/studio"
                  role="button"
                  class={cx(
                    button({ tone: "secondary" }),
                    ui({
                      display: { base: "none", sm: "inline-flex" },
                      textDecorationLine: "none",
                    }),
                  )}
                >
                  Live Studio
                </A>
              </div>

              <div
                class={ui({
                  display: "flex",
                  width: "full",
                  maxWidth: "full",
                  alignItems: "center",
                  gap: tokens.spacing[1],
                  borderRadius: tokens.radius.md,
                  borderColor: tokens.color.border_strong,
                  backgroundColor: tokens.color.surface_raised,
                  padding: tokens.spacing[1],
                  boxShadow: tokens.shadow.sm,
                })}
              >
                <docs-select
                  id="install-pm"
                  prop:items={PACKAGE_MANAGERS.map((manager) => ({
                    value: manager.id,
                    label: manager.id,
                  }))}
                  on:value-change={(event: CustomEvent<{ value: readonly string[] }>) => {
                    const [value] = event.detail.value;
                    if (value !== undefined && isPackageManager(value)) {
                      setPackageManager(value);
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={copyInstall}
                  class={cx(
                    button({ tone: "bare" }),
                    ui({
                      display: "inline-flex",
                      minWidth: 0,
                      flex: 1,
                      alignItems: "center",
                      justifyContent: "center",
                      gap: tokens.spacing[2],
                      borderRadius: tokens.radius.md,
                      paddingInline: tokens.spacing[2],
                      paddingBlock: tokens.spacing[1],
                      textStyle: "code",
                      states: { hover: { backgroundColor: tokens.color.surface } },
                    }),
                  )}
                >
                  <span class={ui({ flexShrink: 0, color: tokens.color.text_muted })}>$</span>
                  <span
                    class={cx(TRUNCATED_CLASS, ui({ minWidth: 0, flex: 1, textAlign: "left" }))}
                  >
                    {installCommand()}
                  </span>
                  <span
                    class={
                      copiedCmd()
                        ? cx(
                            icon("check", { size: "sm" }),
                            ui({
                              display: "inline-block",
                              flexShrink: 0,
                              color: tokens.color.semantic.success,
                            }),
                          )
                        : cx(
                            icon("copy", { size: "sm" }),
                            ui({
                              display: "inline-block",
                              flexShrink: 0,
                              color: tokens.color.text_muted,
                            }),
                          )
                    }
                    aria-hidden="true"
                  />
                </button>
              </div>

              <div
                class={ui({
                  display: { base: "none", sm: "flex" },
                  width: "full",
                  maxWidth: "full",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: tokens.spacing[2],
                  paddingTop: tokens.spacing[1],
                })}
              >
                <div
                  role="group"
                  aria-label="Design language"
                  class={cx(SEGMENTED_GROUP_CLASS, ui({ flexWrap: "wrap" }))}
                >
                  <For each={languageList}>
                    {(name) => {
                      const active = () => theme() === name;
                      return (
                        <button
                          type="button"
                          aria-pressed={active()}
                          onClick={() => setTheme(name)}
                          class={
                            active()
                              ? cx(
                                  CHIP_BASE_CLASS,
                                  ui({
                                    gap: tokens.spacing[1],
                                    textStyle: "caption-emphasized",
                                    backgroundColor: tokens.color.primary,
                                    color: tokens.color.on_primary,
                                  }),
                                )
                              : cx(
                                  CHIP_BASE_CLASS,
                                  ui({
                                    gap: tokens.spacing[1],
                                    textStyle: "caption-emphasized",
                                    color: tokens.color.text_muted,
                                    states: { hover: { backgroundColor: tokens.color.surface } },
                                  }),
                                )
                          }
                        >
                          <span
                            data-swatch-theme={name}
                            class={ui({
                              display: "inline-flex",
                              flexShrink: 0,
                              alignItems: "center",
                            })}
                            aria-hidden="true"
                          >
                            <span
                              class={
                                active()
                                  ? cx(
                                      SWATCH_DOT_CLASS,
                                      ui({ backgroundColor: tokens.color.on_primary }),
                                    )
                                  : SWATCH_DOT_CLASS
                              }
                            />
                          </span>
                          <span>{`${name.charAt(0).toUpperCase()}${name.slice(1)}`}</span>
                        </button>
                      );
                    }}
                  </For>
                </div>

                <Show when={paletteOptions().length > 0}>
                  <div
                    role="group"
                    aria-label="Palette"
                    class={SEGMENTED_GROUP_CLASS}
                  >
                    <For each={paletteOptions()}>
                      {(option) => {
                        const active = () => palette() === option.value;
                        return (
                          <button
                            type="button"
                            aria-pressed={active()}
                            onClick={() => setPalette(option.value)}
                            class={
                              active()
                                ? cx(
                                    CHIP_BASE_CLASS,
                                    ui({
                                      gap: tokens.spacing[2],
                                      textStyle: "caption",
                                      backgroundColor: tokens.color.surface,
                                      color: tokens.color.primary,
                                      borderWidth: tokens.border.width,
                                      borderStyle: "solid",
                                      borderColor: tokens.color.border,
                                    }),
                                  )
                                : cx(
                                    CHIP_BASE_CLASS,
                                    ui({
                                      gap: tokens.spacing[2],
                                      textStyle: "caption",
                                      color: tokens.color.text_muted,
                                      states: { hover: { backgroundColor: tokens.color.surface } },
                                    }),
                                  )
                            }
                          >
                            <span
                              data-swatch-theme={option.value === "" ? theme() : undefined}
                              data-swatch-palette={option.value === "" ? undefined : option.value}
                              class={ui({
                                display: "inline-flex",
                                flexShrink: 0,
                                alignItems: "center",
                              })}
                              aria-hidden="true"
                            >
                              <span class={SWATCH_DOT_CLASS} />
                            </span>
                            <span>{option.label}</span>
                          </button>
                        );
                      }}
                    </For>
                  </div>
                </Show>
              </div>
            </section>
          </Match>

          <Match when={stage() === 1}>
            <section
              id="sec-themes"
              class={SECTION_CLASS}
            >
              {sectionHeading(
                "01 · Themes",
                "Change colors and fonts in one place.",
                <>
                  Try another theme or switch to dark mode. The same controls take on a different
                  look without a change to their markup.
                </>,
              )}

              <div class={PANEL_CLASS}>
                <div
                  class={ui({
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: tokens.spacing[2],
                    borderBottomWidth: tokens.border.width,
                    borderStyle: "solid",
                    borderColor: tokens.color.border,
                    paddingBottom: tokens.spacing[2],
                  })}
                >
                  <For each={DTCG_SAMPLES}>
                    {(sample, idx) => {
                      const active = () => selectedDtcgIdx() === idx();
                      return (
                        <button
                          type="button"
                          onClick={() => setSelectedDtcgIdx(idx())}
                          class={
                            active()
                              ? cx(
                                  DTCG_TAB_BASE_CLASS,
                                  ui({
                                    borderColor: tokens.color.primary,
                                    backgroundColor: tokens.color.primary,
                                    textStyle: "body-emphasized",
                                    color: tokens.color.on_primary,
                                  }),
                                )
                              : cx(
                                  DTCG_TAB_BASE_CLASS,
                                  ui({
                                    borderColor: tokens.color.border,
                                    backgroundColor: tokens.color.surface,
                                    textStyle: "code",
                                    states: { hover: { borderColor: tokens.color.border_strong } },
                                  }),
                                )
                          }
                        >
                          {sample.path}
                        </button>
                      );
                    }}
                  </For>
                </div>

                <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[3] })}>
                  <Show
                    when={currentDtcg().sample === "color"}
                    fallback={
                      <span
                        class={cx(
                          ui({
                            display: "flex",
                            width: tokens.spacing[8],
                            height: tokens.spacing[8],
                            flexShrink: 0,
                            alignItems: "center",
                            justifyContent: "center",
                            borderWidth: tokens.border.width,
                            borderStyle: "solid",
                            borderColor: tokens.color.primary,
                            backgroundColor: tokens.color.surface,
                          }),
                          currentDtcg().sampleClass,
                        )}
                      >
                        {currentDtcg().sample === "font" ? "Aa" : ""}
                      </span>
                    }
                  >
                    <span
                      class={cx(
                        ui({
                          width: tokens.spacing[8],
                          height: tokens.spacing[8],
                          flexShrink: 0,
                          borderRadius: tokens.radius.md,
                          borderWidth: tokens.border.width,
                          borderStyle: "solid",
                          borderColor: tokens.color.border,
                        }),
                        currentDtcg().sampleClass,
                      )}
                      aria-hidden="true"
                    />
                  </Show>
                  <div
                    class={ui({
                      display: "flex",
                      minWidth: 0,
                      flexDirection: "column",
                      gap: tokens.spacing[1],
                      textStyle: "code",
                    })}
                  >
                    <span class={MUTED_CLASS}>
                      {cssVarOf(currentDtcg().path)}
                    </span>
                    <strong class={TRUNCATED_CLASS}>
                      {liveTokenValue(currentDtcg().path) || "—"}
                    </strong>
                  </div>
                </div>

                <div
                  class={ui({
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "between",
                    gap: tokens.spacing[4],
                    borderTopWidth: tokens.border.width,
                    borderStyle: "solid",
                    borderColor: tokens.color.border,
                    paddingTop: tokens.spacing[2],
                    textStyle: "caption",
                  })}
                >
                  <span class={cx(TRUNCATED_CLASS, MUTED_CLASS)}>{currentDtcg().pairing}</span>
                  <A
                    href="/docs/theme/overview"
                    class={cx(PRIMARY_LINK_CLASS, ui({ flexShrink: 0 }))}
                  >
                    Themes →
                  </A>
                </div>
              </div>
            </section>
          </Match>

          <Match when={stage() === 2}>
            <section
              id="sec-utilities"
              class={SECTION_CLASS}
            >
              {sectionHeading(
                "02 · Layout",
                "Use the spacing you picked.",
                <>
                  Choose a step on your spacing scale with{" "}
                  <code class={ui({ textStyle: "code" })}>
                    ui({"{"} padding: tokens.spacing[4] {"}"})
                  </code>
                  . Try a different step below, then introduce a typo to see what Spin catches.
                </>,
              )}

              <div class={PANEL_CLASS}>
                <div
                  class={ui({
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: tokens.spacing[2],
                  })}
                >
                  <button
                    type="button"
                    onClick={() => setUtilPad((p) => (p === 3 ? 5 : 3))}
                    class={UTIL_CHIP_CLASS}
                  >
                    {`spacing[${utilPad()}]`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setUtilRadius((r) => (r === "lg" ? "sm" : "lg"))}
                    class={UTIL_CHIP_CLASS}
                  >
                    {`radius.${utilRadius()}`}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setUtilSurface((s) => (s === "surface-raised" ? "surface" : "surface-raised"))
                    }
                    class={UTIL_CHIP_CLASS}
                  >
                    {`color.${utilSurface()}`}
                  </button>
                  <button
                    type="button"
                    aria-pressed={utilTryInvalid()}
                    onClick={() => setUtilTryInvalid((v) => !v)}
                    class={utilTryInvalid() ? UTIL_TRY_ACTIVE_CLASS : UTIL_TRY_INACTIVE_CLASS}
                  >
                    + flrx
                  </button>
                </div>

                <div
                  class={cx(
                    ui({
                      display: "flex",
                      maxWidth: "full",
                      flexDirection: "column",
                      gap: tokens.spacing[1],
                      borderColor: tokens.color.border_strong,
                      transitionProperty: "all",
                      transitionDuration: tokens.motion.duration.fast,
                    }),
                    utilPad() === 3
                      ? ui({ padding: tokens.spacing[3] })
                      : ui({ padding: tokens.spacing[5] }),
                    utilRadius() === "sm"
                      ? ui({ borderRadius: tokens.radius.sm })
                      : ui({ borderRadius: tokens.radius.lg }),
                    utilSurface() === "surface"
                      ? ui({ backgroundColor: tokens.color.surface })
                      : ui({ backgroundColor: tokens.color.surface_raised }),
                  )}
                >
                  <div
                    class={ui({
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "between",
                      gap: tokens.spacing[3],
                    })}
                  >
                    <strong>Themed surface</strong>
                    <badge
                      class={
                        utilTryInvalid() ? badge({ tone: "warning" }) : badge({ tone: "success" })
                      }
                    >
                      {utilTryInvalid() ? "unknown: flrx" : "Verified"}
                    </badge>
                  </div>
                  <code class={TRUNCATED_CLASS}>
                    {utilTryInvalid()
                      ? `Rejected: "flrx" is not a valid "display". Did you mean "flex"?`
                      : `ui({ padding: tokens.spacing[${utilPad()}], borderRadius: tokens.radius.${utilRadius()}, backgroundColor: tokens.color.${utilSurface().replace("-", "_")} })`}
                  </code>
                </div>

                <div class={PANEL_FOOTER_CLASS}>
                  <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
                    Theme values only
                  </span>
                  <A
                    href="/docs/utilities/catalog"
                    class={PRIMARY_LINK_CLASS}
                  >
                    Utilities →
                  </A>
                </div>
              </div>
            </section>
          </Match>

          <Match when={stage() === 3}>
            <section
              id="sec-primitives"
              class={SECTION_CLASS}
            >
              {sectionHeading(
                "03 · Native controls",
                "Keep the HTML you know.",
                <>
                  Put <code class={ui({ textStyle: "code" })}>button()</code> on a button or{" "}
                  <code class={ui({ textStyle: "code" })}>field()</code> on an input to give it
                  your theme’s styles. The browser still handles forms and keyboard input.
                </>,
              )}

              <div class={PANEL_CLASS}>
                <div class={ROW_CLASS}>
                  <div class={ROW_GROUP_CLASS}>
                    <button type="button" class={button({ size: "sm" })}>
                      Save
                    </button>
                    <button type="button" class={button({ tone: "secondary", size: "sm" })}>
                      Cancel
                    </button>
                  </div>
                  <code class={ui({ flexShrink: 0 })}>&lt;button&gt;</code>
                </div>

                <div class={ROW_CLASS}>
                  <label class={ui({ flexShrink: 0, whiteSpace: "nowrap" })}>
                    <input
                      type="checkbox"
                      role="switch"
                      class={switchInput()}
                      checked={switchChecked()}
                      onChange={(e) => setSwitchChecked(e.currentTarget.checked)}
                    />
                    Auto-deploy
                  </label>
                  <code class={ui({ flexShrink: 0 })}>role="switch"</code>
                </div>

                <div class={ROW_CLASS}>
                  <div class={ROW_GROUP_CLASS}>
                    <progress
                      value={progressVal()}
                      max={100}
                      aria-label="Deployment progress"
                      class={cx(progress(), ui({ width: { base: tokens.spacing[16], sm: tokens.spacing[20] } }))}
                    />
                    <button
                      type="button"
                      onClick={() => setProgressVal((v) => (v >= 100 ? 35 : v + 20))}
                      class={cx(
                        button({ tone: "bare" }),
                        ui({
                          textStyle: "code",
                          color: tokens.color.primary,
                          states: { hover: { textDecorationLine: "underline" } },
                        }),
                      )}
                    >
                      {progressVal()}%
                    </button>
                  </div>
                  <code class={ui({ flexShrink: 0 })}>&lt;progress&gt;</code>
                </div>

                <div class={ROW_CLASS}>
                  <div class={ROW_GROUP_CLASS}>
                    <badge class={badge({ tone: "success" })}>Ready</badge>
                    <badge class={badge({ tone: "neutral" })}>CSS</badge>
                    <kbd class={kbd()}>⌘K</kbd>
                  </div>
                  <code class={ui({ flexShrink: 0 })}>&lt;badge&gt; · &lt;kbd&gt;</code>
                </div>

                <div class={PANEL_FOOTER_CLASS}>
                  <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
                    {ELEMENT_COUNT} styled elements
                  </span>
                  <A
                    href="/components?kind=primitives"
                    class={PRIMARY_LINK_CLASS}
                  >
                    Explore elements →
                  </A>
                </div>
              </div>
            </section>
          </Match>

          <Match when={stage() === 4}>
            <section
              id="sec-components"
              class={SECTION_CLASS}
            >
              {sectionHeading(
                `04 · ${MACHINE_COUNT} interactive components`,
                "Add a select, menu, or dialog.",
                <>
                  Copy a component into your project and edit its markup. The component handles
                  interaction and uses your theme; you can render it in React, Solid, Vue, Svelte,
                  or HTML.
                </>,
              )}

              <div
                class={ui({
                  display: "flex",
                  maxWidth: "full",
                  flexWrap: "wrap",
                  gap: tokens.spacing[2],
                })}
              >
                <For each={HOVER_TILES}>
                  {(tile) => (
                    <A
                      href={tile.href}
                      onPointerEnter={(e) => openTileHoverCard(tile, e.currentTarget)}
                      onPointerLeave={scheduleCloseTileHoverCard}
                      onFocus={(e) => openTileHoverCard(tile, e.currentTarget)}
                      onBlur={scheduleCloseTileHoverCard}
                      class={ui({
                        display: "inline-flex",
                        width: "fit",
                        alignItems: "center",
                        gap: tokens.spacing[2],
                        borderRadius: tokens.radius.md,
                        borderWidth: tokens.border.width,
                        borderStyle: "solid",
                        borderColor: tokens.color.border,
                        backgroundColor: tokens.color.surface_raised,
                        paddingInline: tokens.spacing[3],
                        paddingBlock: tokens.spacing[1],
                        textStyle: "caption",
                        textDecorationLine: "none",
                        boxShadow: tokens.shadow.sm,
                        transitionProperty: "colors",
                        transitionDuration: tokens.motion.duration.fast,
                        states: { hover: { borderColor: tokens.color.primary } },
                      })}
                    >
                      <span
                        class={cx(
                          tile.icon,
                          ui({
                            display: "inline-block",
                            width: tokens.spacing[4],
                            height: tokens.spacing[4],
                            color: tokens.color.primary,
                          }),
                        )}
                        aria-hidden="true"
                      />
                      <span class={ui({ textStyle: "code" })}>{tile.name}</span>
                      <span
                        class={cx(
                          icon("arrow-up-right"),
                          ui({
                            display: "inline-block",
                            height: tokens.spacing[3],
                            width: tokens.spacing[3],
                            color: tokens.color.text_muted,
                          }),
                        )}
                        aria-hidden="true"
                      />
                    </A>
                  )}
                </For>
              </div>

              <A
                href="/components?kind=machines"
                class={ui({
                  textStyle: "code",
                  color: tokens.color.primary,
                  textDecorationLine: "none",
                  states: { hover: { textDecorationLine: "underline" } },
                })}
              >
                Browse all {MACHINE_COUNT} components →
              </A>
            </section>
          </Match>

          <Match when={stage() === 5}>
            <section
              id="sec-tooling"
              class={SECTION_CLASS}
            >
              {sectionHeading(
                "05 · Build checks",
                "Catch mistakes before code review.",
                <>
                  Spin checks your styles during the build. Your editor and coding agent can also
                  point out problems and suggest fixes while you work.
                </>,
              )}

              <div class={PANEL_CLASS}>
                <div
                  class={ui({
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "between",
                    gap: tokens.spacing[4],
                    borderBottomWidth: tokens.border.width,
                    borderStyle: "solid",
                    borderColor: tokens.color.border,
                    paddingBottom: tokens.spacing[2],
                  })}
                >
                  <badge class={badge({ tone: remainingFindings() === 0 ? "success" : "warning" })}>
                    {remainingFindings() === 0
                      ? "0 errors · PASS"
                      : `${remainingFindings()} errors`}
                  </badge>
                  <button type="button" onClick={fixAllFindings} class={button({ size: "sm" })}>
                    Show fixes
                  </button>
                </div>

                <div
                  class={ui({
                    display: "flex",
                    width: "full",
                    flexDirection: "column",
                    gap: tokens.spacing[2],
                  })}
                >
                  <For each={ORACLE_FINDINGS}>
                    {(item) => {
                      const isFixed = () => fixedIds()[item.id] === true;
                      return (
                        <button
                          type="button"
                          onClick={() => toggleFix(item.id)}
                          class={
                            isFixed()
                              ? cx(FINDING_ROW_BASE_CLASS, ui({ borderColor: tokens.color.border }))
                              : cx(
                                  FINDING_ROW_BASE_CLASS,
                                  ui({ borderColor: tokens.color.primary }),
                                )
                          }
                        >
                          <code class={cx(TRUNCATED_CLASS, ui({ minWidth: 0 }))}>
                            {isFixed() ? item.fixedCode : item.badCode}
                          </code>
                          <span
                            class={ui({
                              flexShrink: 0,
                              textStyle: "code",
                              color: tokens.color.primary,
                            })}
                          >
                            {isFixed() ? "✓ Fixed" : "Fix →"}
                          </span>
                        </button>
                      );
                    }}
                  </For>
                </div>

                <div class={PANEL_FOOTER_CLASS}>
                  <A
                    href="/docs/tooling/lints"
                    class={PRIMARY_LINK_CLASS}
                  >
                    Lint rules →
                  </A>
                  <A
                    href="/docs/tooling/mcp"
                    class={PRIMARY_LINK_CLASS}
                  >
                    MCP server →
                  </A>
                </div>
              </div>
            </section>
          </Match>

          <Match when={stage() === 6}>
            <section
              id="sec-studio"
              class={SECTION_CLASS}
            >
              {sectionHeading(
                "06 · Spin Studio",
                "Edit your theme in Studio.",
                <>
                  Open Studio from your development server to change colors, fonts, and spacing.
                  Preview your changes and save them to your project's theme files.
                </>,
              )}

              <div class={PANEL_CLASS}>
                <div
                  class={ui({ display: "grid", gridTemplateColumns: 2, gap: tokens.spacing[2] })}
                >
                  <For each={STAGE_FEATURES}>
                    {(feature) => (
                      <div
                        class={ui({
                          display: "flex",
                          flexDirection: "column",
                          gap: tokens.spacing[1],
                          borderRadius: tokens.radius.md,
                          borderWidth: tokens.border.width,
                          borderStyle: "solid",
                          borderColor: tokens.color.border,
                          backgroundColor: tokens.color.surface,
                          padding: { base: tokens.spacing[2], sm: tokens.spacing[3] },
                        })}
                      >
                        <span class={ui({ textStyle: "code", color: tokens.color.primary })}>
                          {feature.title}
                        </span>
                        <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
                          {feature.caption}
                        </span>
                      </div>
                    )}
                  </For>
                </div>

                <div
                  class={ui({
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: tokens.spacing[2],
                    paddingTop: tokens.spacing[1],
                  })}
                >
                  <A
                    href="/studio"
                    role="button"
                    class={cx(button({ size: "sm" }), ui({ textDecorationLine: "none" }))}
                  >
                    Open Live Studio →
                  </A>
                  <A
                    href="/docs/getting-started/quickstart"
                    role="button"
                    class={cx(
                      button({ tone: "secondary", size: "sm" }),
                      ui({ textDecorationLine: "none" }),
                    )}
                  >
                    Quickstart →
                  </A>
                </div>
              </div>
            </section>
          </Match>
        </Switch>
      </div>
    </main>
  );
}
