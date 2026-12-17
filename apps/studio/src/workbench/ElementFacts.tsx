import { createMemo, createResource, createSignal, For, onCleanup, Show } from "solid-js";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { icon } from "studio-ui/icons";
import { caption, mono, row, smallPanel, spread, stack, words } from "./chrome.ts";
import type { ElementMatch } from "@spinjs/spinnaret/workbench/contract";
import { asset, type Preview } from "./token-session.ts";
import type { Selection } from "./probe.ts";
import { TokenPanel } from "./TokenPanel.tsx";
import { Chip } from "./TokenEditor.tsx";

function identify(el: Element, style: CSSStyleDeclaration) {
  const tag = el.localName;
  const layout = style.display.includes("flex")
    ? style.flexDirection.startsWith("column")
      ? "Stack"
      : "Row"
    : style.display.includes("grid")
      ? "Grid"
      : "Container";
  const role =
    el.getAttribute("role") ||
    (el.matches("a[href]")
      ? "link"
      : /^h[1-6]$/.test(tag)
        ? "heading"
        : tag === "p"
          ? "paragraph"
          : tag === "nav"
            ? "navigation"
            : tag === "img"
              ? "image"
              : ["div", "span", "section"].includes(tag)
                ? layout
                : tag);
  const label = el
    .getAttribute("aria-labelledby")
    ?.split(/\s+/)
    .map((id) => el.ownerDocument.getElementById(id)?.textContent)
    .join(" ")
    .trim();
  const text = el.matches(
    "a,button,label,p,h1,h2,h3,h4,h5,h6,span,li,summary,code,[role=button],[role=link]",
  )
    ? el.textContent
    : el.querySelector(":scope > :is(h1,h2,h3,h4,h5,h6)")?.textContent;
  const title =
    el.getAttribute("aria-label") ||
    label ||
    el.getAttribute("alt") ||
    el.getAttribute("title") ||
    text?.trim() ||
    el.id ||
    words(role);
  return { title: title.replace(/\s+/g, " ").slice(0, 100), role: words(role), tag, layout };
}

const colorLabel = (color: string) =>
  color === "rgba(0, 0, 0, 0)"
    ? "Transparent"
    : color.replace(
        /^rgb\((\d+), (\d+), (\d+)\)$/,
        (_, r, g, b) =>
          "#" + [r, g, b].map((n) => Number(n).toString(16).padStart(2, "0")).join(""),
      );
function paint(element: Element) {
  const style = getComputedStyle(element);
  const bounds = element.getBoundingClientRect();
  return {
    ...identify(element, style),
    size: `${Math.round(bounds.width)} × ${Math.round(bounds.height)}`,
    type: `${style.fontFamily.split(",")[0]!.replace(/["']/g, "")} · ${style.fontSize} · ${style.fontWeight}`,
    padding: style.padding,
    gap: style.gap === "normal" ? undefined : style.gap,
    colors: [
      { name: "Text", color: style.color },
      { name: "Fill", color: style.backgroundColor },
    ],
  };
}

export function ElementFacts(props: { selection: Selection; preview: Preview }) {
  const element = props.selection.element;
  const [stamp, update] = createSignal(0);
  const refresh = () => update((v) => v + 1);
  const resize = new ResizeObserver(refresh);
  resize.observe(element);
  const watch = new MutationObserver(refresh);
  watch.observe(element, { attributes: true, childList: true, characterData: true, subtree: true });
  watch.observe(document.documentElement, { attributes: true });
  element.addEventListener("transitionend", refresh);
  onCleanup(() => {
    resize.disconnect();
    watch.disconnect();
    element.removeEventListener("transitionend", refresh);
  });
  const facts = createMemo(() => {
    stamp();
    props.preview.revision();
    return paint(element);
  });
  const [match] = createResource(
    () => {
      stamp();
      return element.classList.value;
    },
    async (classes) => {
      const url = asset("element.json");
      url.searchParams.set("classes", classes);
      const response = await fetch(url);
      if (!response.ok) throw new Error("Project styles unavailable");
      return response.json() as Promise<ElementMatch>;
    },
  );
  return (
    <>
      <div class={cx(stack, smallPanel)}>
        <div class={spread}>
          <span class={caption}>
            {facts().role} · {facts().tag}
          </span>
          <span class={mono}>{facts().size}</span>
        </div>
        <strong class={ui({ textStyle: "heading", overflowWrap: "anywhere" })}>
          {facts().title}
        </strong>
        <Show when={!match.error && match()?.primitive}>
          {(primitive) => (
            <div class={cx(row, caption, ui({ flexWrap: "wrap" }))}>
              <span class={icon("layers", { size: "sm" })} />
              <span class={ui({ color: tokens.color.primary })}>{words(primitive().name)}</span>
              <For each={primitive().variants}>{(item) => <span>· {words(item)}</span>}</For>
            </div>
          )}
        </Show>
      </div>
      <div class={cx(row, caption)}>
        <span class={icon("type", { size: "sm" })} />
        {facts().type}
      </div>
      <div class={cx(spread, caption)}>
        <span class={row}>
          <span class={icon("ruler", { size: "sm" })} />
          Padding
        </span>
        <span class={mono}>{facts().padding}</span>
        <Show when={facts().gap}>
          <span>Gap · {facts().gap}</span>
        </Show>
      </div>
      <div class={spread}>
        <For each={facts().colors}>
          {(item) => (
            <div class={row}>
              <Chip color={item.color} />
              <div class={ui({ minWidth: 0 })}>
                <div class={caption}>{item.name}</div>
                <div
                  title={item.color}
                  class={cx(
                    mono,
                    ui({
                      maxWidth: tokens.spacing[24],
                      overflow: "hidden",
                      whiteSpace: "nowrap",
                      textOverflow: "ellipsis",
                    }),
                  )}
                >
                  {colorLabel(item.color)}
                </div>
              </div>
            </div>
          )}
        </For>
      </div>
      <Show when={!match.error} fallback={<span class={caption}>Project styles unavailable</span>}>
        <Show when={match()?.reads.length}>
          <TokenPanel
            selection={props.selection}
            preview={props.preview}
            matches={match()!.reads}
          />
        </Show>
      </Show>
    </>
  );
}
