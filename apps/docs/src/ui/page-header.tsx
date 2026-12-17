/** Standard header for `/docs/*` pages, with Markdown-for-Agents controls. */
import { icon } from "minimal-ui/icons";
import { A, useLocation } from "@solidjs/router";
import { createSignal, onCleanup, Show } from "solid-js";
import type { JSX } from "solid-js";
import { docsPageContext } from "../shell/nav.ts";
import { mode, Section as SharedSection, theme } from "@spinjs/kit";
import { designLanguages, isDesignLanguage, type ThemeDocument } from "@spinjs/theme";
import { cx, definePrimitive, em, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";

export type { ThemeDocument } from "@spinjs/theme";

const COPIED_MS = 1400;
const HEADER_CLASS = ui({
  marginBottom: tokens.spacing[8],
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[3],
  borderBottomWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.neutral[300],
  paddingBottom: tokens.spacing[6],
});
const WRAP_ROW_CLASS = ui({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: tokens.spacing[2],
});
const TOP_ROW_CLASS = cx(WRAP_ROW_CLASS, ui({ justifyContent: "between" }));
const LEDE_CLASS = ui({ maxWidth: tokens.prose.measure, textStyle: "body", color: tokens.color.text_muted });
const H1_CLASS = ui({ textStyle: "display" });
const GROUP_CLASS = ui({
  textStyle: "overline",
  textTransform: "uppercase",
  color: tokens.color.primary,
});
const PLAYGROUND_LINK_CLASS = ui({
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
});
const PLAY_ICON_CLASS = cx(
  icon("play", { size: "sm" }),
  ui({ display: "inline-block", verticalAlign: em(-0.125), fontSize: tokens.icon.sm }),
);
const COPY_BUTTON_CLASS = cx(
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
);
const CHECKED_ICON_CLASS = cx(icon("check", { size: "sm" }), ui({ color: tokens.color.primary }));
const MD_LINK_CLASS = ui({
  color: tokens.color.link,
  textDecorationLine: "underline",
  textDecorationThickness: tokens.link.underline,
  textUnderlineOffset: tokens.link.offset,
});
const CHIP_CLASS = ui({
  borderRadius: tokens.radius.sm,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
  paddingInline: tokens.spacing[2],
  paddingBlock: tokens.spacing[1],
  textStyle: "code",
  color: tokens.color.text_muted,
});
const PROBE_CLASS = ui({
  borderRadius: tokens.radius.sm,
  backgroundColor: tokens.color.surface,
  padding: tokens.spacing[3],
});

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
      const heading = /^h([1-3])$/.exec(tag);
      if (heading) {
        lines.push(`${"#".repeat(Number(heading[1]))} ${(child.textContent ?? "").trim()}`, "");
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
      timer = setTimeout(() => setCopiedMd(false), COPIED_MS);
    } catch {
      // Clipboard unavailable.
    }
  };

  return (
    <header class={HEADER_CLASS}>
      <div data-md-ignore="true" class={TOP_ROW_CLASS}>
        <span class={GROUP_CLASS}>{groupLabel()}</span>
        <div class={WRAP_ROW_CLASS}>
          <Show when={props.playgroundExample}>
            {(ex) => (
              <A href={`/playground?example=${ex()}`} class={PLAYGROUND_LINK_CLASS}>
                <span class={PLAY_ICON_CLASS} aria-hidden="true" />
                <span>Playground</span>
              </A>
            )}
          </Show>
          <button
            type="button"
            onClick={onCopyMarkdown}
            class={COPY_BUTTON_CLASS}
          >
            <span
              class={copiedMd() ? CHECKED_ICON_CLASS : icon("file-text", { size: "sm" })}
              aria-hidden="true"
            />
            <span>{copiedMd() ? "Copied .md" : "Copy Markdown"}</span>
          </button>
          <a href={mdHref()} target="_blank" rel="noreferrer" class={MD_LINK_CLASS}>
            View .md
          </a>
        </div>
      </div>
      <h1 class={H1_CLASS}>{props.title}</h1>
      <Show when={props.lede}>
        <p class={LEDE_CLASS}>{props.lede}</p>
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
const SECTION_CLASS = cx(
  sectionInk(),
  ui({
    marginBottom: tokens.spacing[10],
    width: "full",
    scrollMarginTop: tokens.spacing[20],
  }),
);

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
      class={SECTION_CLASS}
      muted
    >
      {props.children}
    </SharedSection>
  );
}

export function Chip(props: { children: JSX.Element }): JSX.Element {
  return <span class={CHIP_CLASS}>{props.children}</span>;
}

export function Probe(props: { children: JSX.Element }): JSX.Element {
  return (
    <div class={PROBE_CLASS} data-theme={theme()} data-mode={mode() === "dark" ? "light" : "dark"}>
      {props.children}
    </div>
  );
}

export function languageDoc(): ThemeDocument {
  const name = theme();
  return isDesignLanguage(name) ? designLanguages[name] : designLanguages.minimal;
}
