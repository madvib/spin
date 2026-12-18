// `/docs/*` layout: nav rail, content with prev/next footer, scroll-spy TOC.
import { A, useLocation } from "@solidjs/router";
import type { RouteSectionProps } from "@solidjs/router";
import { createEffect, createMemo, createSignal, For, onCleanup, Show } from "solid-js";
import type { JSX } from "solid-js";
import { type TocRow } from "@spinjs/spin/machines";
import { DOCS_GROUPS, docsPageContext } from "../shell/nav.ts";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { prose } from "minimal-ui/primitives";

export function DocsRail(props: { onSelect?: () => void }): JSX.Element {
  const location = useLocation();
  const current = createMemo(() => docsPageContext(location.pathname).current);

  return (
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[6] })}>
      <For each={DOCS_GROUPS}>
        {(group) => (
          <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
            <h2
              class={cx(
                ui({ margin: 0, textStyle: "body-emphasized" }),
                current()?.groupId === group.id
                  ? ui({ color: tokens.color.primary })
                  : ui({ color: tokens.color.text }),
              )}
            >
              {group.label}
            </h2>
            <For each={group.sections}>
              {(section) => (
                <div>
                  <Show when={section.label}>
                    {(label) => (
                      <h3
                        class={ui({
                          margin: 0,
                          paddingBlock: tokens.spacing[2],
                          textStyle: "overline",
                          textTransform: "uppercase",
                          color: tokens.color.text_muted,
                        })}
                      >
                        {label()}
                      </h3>
                    )}
                  </Show>
                  <For each={section.items}>
                    {(item) => (
                      <A
                        href={item.href}
                        end
                        onClick={() => props.onSelect?.()}
                        class={cx(
                          ui({
                            display: "block",
                            borderInlineStartWidth: tokens.border.width_2,
                            borderStyle: "solid",
                            paddingInlineStart: tokens.spacing[3],
                            paddingInlineEnd: tokens.spacing[1],
                            paddingBlock: tokens.spacing[1],
                            textStyle: "body-sm",
                            textDecorationLine: "none",
                            transitionProperty: "colors",
                            transitionDuration: tokens.motion.duration.fast,
                            states: { hover: { backgroundColor: tokens.color.surface_raised, color: tokens.color.text } },
                          }),
                          current()?.href === item.href
                            ? ui({
                                borderColor: tokens.color.primary,
                                backgroundColor: tokens.color.surface_raised,
                                color: tokens.color.primary,
                              })
                            : ui({ borderColor: "transparent", color: tokens.color.text_muted }),
                        )}
                      >
                        {item.title}
                      </A>
                    )}
                  </For>
                </div>
              )}
            </For>
          </div>
        )}
      </For>
    </div>
  );
}

function PaginationCard(props: {
  href: string;
  eyebrow: string;
  title: string;
  alignEnd?: boolean;
}): JSX.Element {
  return (
    <A
      href={props.href}
      class={cx(
        ui({
          display: "flex",
          flexDirection: "column",
          gap: tokens.spacing[1],
          borderRadius: tokens.radius.lg,
          borderWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          backgroundColor: tokens.color.surface,
          padding: tokens.spacing[4],
          textDecorationLine: "none",
          transitionProperty: "colors",
          transitionDuration: tokens.motion.duration.fast,
          states: {
            hover: {
              borderColor: tokens.color.border_strong,
              backgroundColor: tokens.color.surface_raised,
            },
          },
        }),
        props.alignEnd ? ui({ alignItems: "end", textAlign: "right" }) : ui({}),
      )}
    >
      <span
        class={ui({
          textStyle: "caption",
          textTransform: "uppercase",
          color: tokens.color.text_muted,
        })}
      >
        {props.eyebrow}
      </span>
      <span class={ui({ textStyle: "body-emphasized" })}>{props.title}</span>
    </A>
  );
}

export function DocsLayout(props: RouteSectionProps): JSX.Element {
  const location = useLocation();
  let scrollEl: HTMLDivElement | undefined;
  const [headings, setHeadings] = createSignal<readonly TocRow[]>([]);
  const [activeIds, setActiveIds] = createSignal<readonly string[]>([]);

  createEffect(() => {
    void location.pathname;
    let targetId = location.hash.slice(1);
    if (scrollEl && !targetId) scrollEl.scrollTop = 0;

    let io: IntersectionObserver | undefined;
    const visible = new Set<string>();

    const collectHeadings = () => {
      if (!scrollEl) return;
      if (targetId) {
        const target = scrollEl.querySelector<HTMLElement>(`main #${CSS.escape(targetId)}`);
        if (target) {
          target.scrollIntoView({ block: "start" });
          targetId = "";
        }
      }
      const rawNodes = Array.from(
        scrollEl.querySelectorAll<HTMLElement>(
          "main h2[id], main h3[id], main section[id] > div > h2, main section[id] > h2",
        ),
      );
      const seenIds = new Set<string>();
      const trackedTargets: HTMLElement[] = [];
      const nextItems: TocRow[] = [];
      for (const node of rawNodes) {
        const sec = node.id ? node : node.closest<HTMLElement>("section[id]");
        const id = node.id || sec?.id || "";
        const label = (node.textContent ?? "").replace(/#$/, "").trim();
        if (!id || !label || seenIds.has(id)) continue;
        seenIds.add(id);
        trackedTargets.push(sec ?? node);
        nextItems.push({
          value: id,
          label,
          depth: node.tagName === "H3" ? 3 : 2,
        });
      }

      setHeadings((prev) => {
        if (
          prev.length === nextItems.length &&
          prev.every(
            (item, idx) =>
              item.value === nextItems[idx]?.value &&
              item.label === nextItems[idx]?.label &&
              item.depth === nextItems[idx]?.depth,
          )
        ) {
          return prev;
        }
        return nextItems;
      });

      io?.disconnect();
      visible.clear();
      if (trackedTargets.length === 0 || !("IntersectionObserver" in globalThis)) {
        setActiveIds([]);
        return;
      }

      setActiveIds([trackedTargets[0]!.id]);
      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const id = (entry.target as HTMLElement).id;
            if (!id) continue;
            if (entry.isIntersecting) visible.add(id);
            else visible.delete(id);
          }
          const firstVisible = trackedTargets.find((n) => visible.has(n.id));
          if (firstVisible) {
            setActiveIds([firstVisible.id]);
          }
        },
        {
          root: scrollEl,
          rootMargin: "-16px 0px -65% 0px",
          threshold: 0,
        },
      );
      for (const target of trackedTargets) io.observe(target);
    };

    collectHeadings();
    const mo =
      scrollEl && "MutationObserver" in globalThis
        ? new MutationObserver(() => collectHeadings())
        : undefined;
    if (mo && scrollEl) {
      mo.observe(scrollEl, { childList: true, subtree: true });
    }

    onCleanup(() => {
      mo?.disconnect();
      io?.disconnect();
    });
  });

  const navContext = () => docsPageContext(location.pathname);

  return (
    <div
      ref={scrollEl}
      class={ui({
        display: "flex",
        height: "full",
        minHeight: 0,
        width: "full",
        alignItems: "start",
        overflowY: "auto",
        scrollbarWidth: "none",
        backgroundColor: tokens.color.surface,
      })}
    >
      <nav
        class={ui({
          position: "sticky",
          top: 0,
          display: { base: "none", md: "flex" },
          height: "full",
          width: tokens.spacing[60],
          flexShrink: 0,
          flexDirection: "column",
          overflowY: "auto",
          scrollbarWidth: "none",
          borderInlineEndWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.neutral[300],
          paddingInline: tokens.spacing[4],
          paddingBlock: tokens.spacing[8],
        })}
        aria-label="Documentation"
      >
        <DocsRail />
      </nav>

      <div
        class={ui({
          display: "flex",
          minWidth: 0,
          flex: 1,
          alignItems: "start",
          justifyContent: "center",
        })}
      >
        <div
          class={cx(
            prose(),
            ui({
              minWidth: 0,
              flex: 1,
              maxWidth: tokens.breakpoint.md,
              paddingInline: { base: tokens.spacing[6], md: tokens.spacing[10] },
              paddingBlock: { base: tokens.spacing[10], md: tokens.spacing[12] },
            }),
          )}
        >
          {props.children}

          <Show when={navContext().prev || navContext().next}>
            <nav
              aria-label="Pagination"
              class={ui({
                marginTop: tokens.spacing[14],
                display: "grid",
                gap: tokens.spacing[4],
                borderTopWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: tokens.color.neutral[300],
                paddingTop: tokens.spacing[8],
                gridTemplateColumns: { sm: 2 },
              })}
            >
              <Show when={navContext().prev} fallback={<div />}>
                {(prev) => (
                  <PaginationCard
                    href={prev().href}
                    eyebrow={`← ${prev().groupLabel}`}
                    title={prev().title}
                  />
                )}
              </Show>
              <Show when={navContext().next} fallback={<div />}>
                {(next) => (
                  <PaginationCard
                    href={next().href}
                    eyebrow={`${next().groupLabel} →`}
                    title={next().title}
                    alignEnd
                  />
                )}
              </Show>
            </nav>
          </Show>
        </div>

        <aside
          aria-label="On this page"
          onClick={(event) => {
            const anchor = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>(
              "a[data-value]",
            );
            const targetId = anchor?.getAttribute("data-value");
            if (!targetId || !scrollEl) return;
            event.preventDefault();
            setActiveIds([targetId]);
            const target = scrollEl.querySelector<HTMLElement>(`#${CSS.escape(targetId)}`);
            target?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
          class={ui({
            position: "sticky",
            top: 0,
            display: { base: "none", xl: "block" },
            height: "full",
            width: tokens.spacing[56],
            flexShrink: 0,
            overflowY: "auto",
            scrollbarWidth: "none",
            paddingBlock: tokens.spacing[10],
            paddingInlineEnd: tokens.spacing[6],
          })}
        >
          <Show when={headings().length > 0}>
            <docs-toc prop:items={headings()} prop:activeIds={activeIds()} />
          </Show>
        </aside>
      </div>
    </div>
  );
}
