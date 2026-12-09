/**
 * The 3-column `/docs/*` layout:
 * - Left rail: topic subgroups (`Getting Started`, `Themes & Tokens`, `Styling & Markup`, `Components & Runtime`, `Tooling & Agents`)
 * - Center column: page content + automatic Prev / Next page footer
 * - Right rail: `<docs-toc>` Spin component tracking `h2`/`h3` headings in the scroll container
 */
import { A, useLocation } from "@solidjs/router";
import type { RouteSectionProps } from "@solidjs/router";
import { createEffect, createSignal, For, onCleanup, Show } from "solid-js";
import type { JSX } from "solid-js";
import { type TocRow } from "@spinjs/components/toc";
import { DOCS_GROUPS, docsPageContext } from "../shell/nav.ts";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { prose } from "@spinjs/primitives";

export function DocsRail(props: { onSelect?: () => void }): JSX.Element {
  const location = useLocation();
  const isGroupActive = (items: readonly { href: string }[]): boolean =>
    items.some((item) => location.pathname === item.href);

  return (
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[6] })}>
      <For each={DOCS_GROUPS}>
        {(group) => (
          <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
            <span
              class={cx(
                ui({
                  paddingInline: tokens.spacing[2],
                  paddingBottom: tokens.spacing[1],
                  textStyle: "overline",
                  textTransform: "uppercase",
                }),
                isGroupActive(group.items)
                  ? ui({ color: tokens.color.primary })
                  : ui({ color: tokens.color.text_muted }),
              )}
            >
              {group.label}
            </span>
            <div
              class={ui({
                display: "flex",
                flexDirection: "column",
                borderInlineStartWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: tokens.color.border,
                marginInlineStart: tokens.spacing[2],
                paddingInlineStart: tokens.spacing[2],
              })}
            >
              <For each={group.items}>
                {(item) => (
                  <A
                    href={item.href}
                    end
                    onClick={() => props.onSelect?.()}
                    class={cx(
                      ui({
                        display: "block",
                        borderRadius: tokens.radius.sm,
                        paddingInline: tokens.spacing[2],
                        paddingBlock: tokens.spacing[1],
                        textStyle: "label",
                        textDecorationLine: "none",
                        transitionProperty: "colors",
                        transitionDuration: tokens.motion.duration.fast,
                      }),
                      location.pathname === item.href
                        ? ui({
                            backgroundColor: tokens.color.surface_raised,
                            color: tokens.color.primary,
                          })
                        : ui({ color: tokens.color.text_muted }),
                    )}
                  >
                    {item.title}
                  </A>
                )}
              </For>
            </div>
          </div>
        )}
      </For>
    </div>
  );
}

export function DocsLayout(props: RouteSectionProps): JSX.Element {
  const location = useLocation();
  let scrollEl: HTMLDivElement | undefined;
  const [headings, setHeadings] = createSignal<readonly TocRow[]>([]);
  const [activeIds, setActiveIds] = createSignal<readonly string[]>([]);

  createEffect(() => {
    const pathname = location.pathname;
    void pathname;
    if (scrollEl) {
      scrollEl.scrollTop = 0;
    }

    let io: IntersectionObserver | undefined;
    const visible = new Set<string>();

    const collectHeadings = () => {
      if (!scrollEl) return;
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

    const timer = setTimeout(collectHeadings, 30);
    const mo =
      scrollEl && "MutationObserver" in globalThis
        ? new MutationObserver(() => collectHeadings())
        : undefined;
    if (mo && scrollEl) {
      mo.observe(scrollEl, { childList: true, subtree: true });
    }

    onCleanup(() => {
      clearTimeout(timer);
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
          borderInlineEndWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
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
                borderColor: tokens.color.border,
                paddingTop: tokens.spacing[8],
                gridTemplateColumns: { sm: 2 },
              })}
            >
              <Show when={navContext().prev} fallback={<div />}>
                {(prev) => (
                  <A
                    href={prev().href}
                    class={ui({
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
                    })}
                  >
                    <span
                      class={ui({
                        textStyle: "caption",
                        textTransform: "uppercase",
                        color: tokens.color.text_muted,
                      })}
                    >
                      ← {prev().groupLabel}
                    </span>
                    <span class={ui({ textStyle: "body-emphasized" })}>{prev().title}</span>
                  </A>
                )}
              </Show>
              <Show when={navContext().next} fallback={<div />}>
                {(next) => (
                  <A
                    href={next().href}
                    class={ui({
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "end",
                      gap: tokens.spacing[1],
                      borderRadius: tokens.radius.lg,
                      borderWidth: tokens.border.width,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                      backgroundColor: tokens.color.surface,
                      padding: tokens.spacing[4],
                      textAlign: "right",
                      textDecorationLine: "none",
                      transitionProperty: "colors",
                      transitionDuration: tokens.motion.duration.fast,
                      states: {
                        hover: {
                          borderColor: tokens.color.border_strong,
                          backgroundColor: tokens.color.surface_raised,
                        },
                      },
                    })}
                  >
                    <span
                      class={ui({
                        textStyle: "caption",
                        textTransform: "uppercase",
                        color: tokens.color.text_muted,
                      })}
                    >
                      {next().groupLabel} →
                    </span>
                    <span class={ui({ textStyle: "body-emphasized" })}>{next().title}</span>
                  </A>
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
