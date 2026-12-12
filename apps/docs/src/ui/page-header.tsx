/**
 * Standard header for `/docs/*` pages: subgroup eyebrow, h1, lede, and
 * Markdown-for-Agents controls (`Copy Markdown` and `View .md`).
 */
import { icon } from "spin/icons";
import { A, useLocation } from "@solidjs/router";
import { createSignal, onCleanup, Show } from "solid-js";
import type { JSX } from "solid-js";
import { docsPageContext } from "../shell/nav.ts";
import { mode, Section as SharedSection, theme } from "@spinjs/kit";
import { designLanguages, isDesignLanguage } from "@spinjs/theme";
import { ch, cx, definePrimitive, em, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { button } from "spin/primitives";

export function serializeMainToMarkdown(
  main: HTMLElement,
  meta: { title: string; description?: string; path: string },
): string {
  const lines: string[] = ["---", `title: ${JSON.stringify(meta.title)}`];
  if (meta.description) {
    lines.push(`description: ${JSON.stringify(meta.description)}`);
  }
  lines.push(`url: ${JSON.stringify(meta.path)}`, "---", "");

  const walk = (root: Element) => {
    for (const child of Array.from(root.children)) {
      const tag = child.tagName.toLowerCase();
      if (child.getAttribute("data-md-ignore") === "true") continue;
      if (tag === "h1") {
        lines.push(`# ${(child.textContent ?? "").trim()}`, "");
      } else if (tag === "h2") {
        lines.push(`## ${(child.textContent ?? "").trim()}`, "");
      } else if (tag === "h3") {
        lines.push(`### ${(child.textContent ?? "").trim()}`, "");
      } else if (tag === "p") {
        const text = (child.textContent ?? "").trim();
        if (text) lines.push(text, "");
      } else if (tag === "pre") {
        const code = (child.textContent ?? "").trim();
        if (code) lines.push("```", code, "```", "");
      } else if (tag === "ul" || tag === "ol") {
        const items = Array.from(child.querySelectorAll(":scope > li"));
        items.forEach((li, idx) => {
          const prefix = tag === "ol" ? `${idx + 1}. ` : "- ";
          lines.push(`${prefix}${(li.textContent ?? "").trim()}`);
        });
        if (items.length > 0) lines.push("");
      } else {
        walk(child);
      }
    }
  };
  walk(main);
  return (
    lines
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim() + "\n"
  );
}

export function PageHeader(props: {
  readonly title: string;
  readonly lede?: JSX.Element | string;
  readonly group?: string;
  readonly playgroundExample?: string;
}): JSX.Element {
  const location = useLocation();
  const [copiedMd, setCopiedMd] = createSignal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(timer));

  const ctx = () => docsPageContext(location.pathname);
  const groupLabel = () => props.group ?? ctx().current?.groupLabel ?? "Docs";
  const mdHref = () => `${location.pathname.replace(/\/$/, "")}.md`;

  const onCopyMarkdown = async () => {
    try {
      const res = await fetch(mdHref(), {
        headers: { Accept: "text/markdown" },
      });
      if (res.ok && res.headers.get("content-type")?.includes("markdown")) {
        const text = await res.text();
        await navigator.clipboard.writeText(text);
      } else {
        const main = document.querySelector<HTMLElement>("main");
        if (main) {
          const md = serializeMainToMarkdown(main, {
            title: props.title,
            description: ctx().current?.summary,
            path: location.pathname,
          });
          await navigator.clipboard.writeText(md);
        }
      }
      setCopiedMd(true);
      clearTimeout(timer);
      timer = setTimeout(() => setCopiedMd(false), 1400);
    } catch {
      // Clipboard unavailable.
    }
  };

  return (
    <header
      class={ui({
        marginBottom: tokens.spacing[8],
        display: "flex",
        flexDirection: "column",
        gap: tokens.spacing[3],
        borderBottomWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        paddingBottom: tokens.spacing[6],
      })}
    >
      <div
        data-md-ignore="true"
        class={ui({
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "between",
          gap: tokens.spacing[2],
        })}
      >
        <span
          class={ui({
            textStyle: "overline",
            textTransform: "uppercase",
            color: tokens.color.primary,
          })}
        >
          {groupLabel()}
        </span>
        <div
          class={ui({
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: tokens.spacing[2],
          })}
        >
          <Show when={props.playgroundExample}>
            {(ex) => (
              <A
                href={`/playground?example=${ex()}`}
                class={ui({
                  display: "inline-flex",
                  alignItems: "center",
                  gap: tokens.spacing[1],
                  borderRadius: tokens.radius.md,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface_raised,
                  paddingInline: tokens.spacing[2],
                  paddingBlock: tokens.spacing[1],
                  textStyle: "code",
                  textDecorationLine: "none",
                  transitionProperty: "colors",
                  transitionDuration: tokens.motion.duration.fast,
                  states: {
                    hover: { borderColor: tokens.color.primary, color: tokens.color.primary },
                  },
                })}
              >
                <span
                  class={cx(
                    icon("play", { size: "sm" }),
                    ui({
                      display: "inline-block",
                      verticalAlign: em(-0.125),
                      fontSize: tokens.icon.sm,
                    }),
                  )}
                  aria-hidden="true"
                />
                <span>Playground</span>
              </A>
            )}
          </Show>
          <button
            type="button"
            onClick={onCopyMarkdown}
            class={cx(
              button({ tone: "subtle", size: "xs" }),
              ui({
                display: "inline-flex",
                alignItems: "center",
                gap: tokens.spacing[1],
                textStyle: "code",
                color: tokens.color.text_muted,
                transitionProperty: "colors",
                transitionDuration: tokens.motion.duration.fast,
              }),
            )}
          >
            <span
              class={
                copiedMd()
                  ? cx(icon("check", { size: "sm" }), ui({ color: tokens.color.primary }))
                  : icon("file-text", { size: "sm" })
              }
              aria-hidden="true"
            />
            <span>{copiedMd() ? "Copied .md" : "Copy Markdown"}</span>
          </button>
          <a href={mdHref()} target="_blank" rel="noreferrer" class={ui({ color: tokens.color.link, textDecorationLine: "underline", textDecorationThickness: tokens.link.underline, textUnderlineOffset: tokens.link.offset })}>
            View .md
          </a>
        </div>
      </div>
      <h1 class={ui({ textStyle: "display" })}>{props.title}</h1>
      <Show when={props.lede}>
        <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>{props.lede}</p>
      </Show>
    </header>
  );
}

const sectionInk = definePrimitive("page-section", {
  base: {
    nest: {
      "h2 a": { color: tokens.color.text },
    },
  },
});

export function Section(props: {
  title: string;
  id?: string;
  fact?: string;
  note?: string;
  children: JSX.Element;
}): JSX.Element {
  return (
    <SharedSection
      title={props.title}
      id={props.id}
      fact={props.fact}
      note={props.note}
      class={cx(
        sectionInk(),
        ui({
          marginBottom: tokens.spacing[10],
          width: "full",
          scrollMarginTop: tokens.spacing[20],
        }),
      )}
      muted
    >
      {props.children}
    </SharedSection>
  );
}

export function Chip(props: { children: JSX.Element }): JSX.Element {
  return (
    <span
      class={ui({
        borderRadius: tokens.radius.sm,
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
      {props.children}
    </span>
  );
}

export function Probe(props: { children: JSX.Element }): JSX.Element {
  return (
    <div
      class={ui({
        borderRadius: tokens.radius.sm,
        backgroundColor: tokens.color.surface,
        padding: tokens.spacing[3],
      })}
      data-theme={theme()}
      data-mode={mode() === "dark" ? "light" : "dark"}
    >
      {props.children}
    </div>
  );
}

export interface ThemeDocument {
  color?: Record<string, unknown>;
  [key: string]: unknown;
}

export function languageDoc(): ThemeDocument {
  const name = theme();
  return (
    isDesignLanguage(name) ? designLanguages[name] : designLanguages.editorial
  ) as ThemeDocument;
}
