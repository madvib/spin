import {
  createEffect,
  createMemo,
  createResource,
  createSignal,
  For,
  onCleanup,
  Show,
} from "solid-js";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import type { TocRow } from "@spinjs/spin/machines";
import { field } from "studio-ui/primitives";
import { caption, row, stack } from "./chrome.ts";
import { componentTitle, projectComponents } from "./Library.tsx";
import type { Binding, Edge, Selection } from "./probe.ts";

const input = cx(field(), ui({ minWidth: 0, flex: 1 }));
const current = (item: HTMLElement) =>
  item.getAttribute("aria-selected") === "true" || item.getAttribute("aria-current") === "location";

export function interactions(host: Element, binding: Binding, edges: Edge[]) {
  const scope = `[id^="${CSS.escape(binding.id)}:"]`;
  const [stamp, change] = createSignal(0);
  const watch = new MutationObserver(() => change((n) => n + 1));
  watch.observe(host, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["aria-selected", "aria-current", "disabled", "aria-disabled"],
  });
  onCleanup(() => watch.disconnect());
  const rows = createMemo(() => {
    stamp();
    return Array.from(
      host.querySelectorAll<HTMLElement>(`${scope}:is([role=tab],[role=option],a[data-part=link])`),
    );
  });
  const selected = () => rows().find(current);
  const trigger = createMemo(() => {
    stamp();
    const button = host.querySelector<HTMLButtonElement>(
      `${scope}[data-part=trigger][aria-expanded]`,
    );
    return button && !button.disabled ? button : undefined;
  });
  const focusable = () => trigger() ?? selected() ?? rows()[0];
  const canFocus = edges.some(({ event, to }) => event.endsWith(".FOCUS") && to === "focused");
  const canBlur = edges.some(({ event, to }) => event.endsWith(".BLUR") && to === "idle");
  const canOpen = edges.some(({ event, to }) => event === "TRIGGER.CLICK" && to === "open");
  function action(name: string) {
    if (name === "open" && canOpen && trigger()) return "Open the control";
    if (name === "focused" && canFocus && focusable()) return "Focus the control";
    if (name === "idle" && canBlur && focusable()) return "Release focus";
  }
  function reach(name: string) {
    const button = trigger();
    if (name === "open") return button?.click();
    if (button?.getAttribute("aria-expanded") === "true" && canOpen) button.click();
    if (name === "focused") focusable()?.focus({ preventScroll: true });
    if (name === "idle") {
      const focused = host.ownerDocument.activeElement;
      if (focused && host.contains(focused) && focused.matches(scope))
        (focused as HTMLElement).blur();
    }
  }
  function choose(node: HTMLElement) {
    if (
      node.getAttribute("role") === "option" &&
      trigger()?.getAttribute("aria-expanded") === "false"
    )
      trigger()?.click();
    node.click();
  }
  return { action, reach, rows, selected, choose };
}

export function Choice(props: { controls: ReturnType<typeof interactions> }) {
  const { rows, selected, choose } = props.controls;
  const label = () => {
    switch (rows()[0]?.getAttribute("role")) {
      case "tab":
        return "Selected tab";
      case "option":
        return "Selected option";
      default:
        return "Active heading";
    }
  };
  return (
    <Show when={rows().length && selected()}>
      <label class={cx(row, caption)}>
        {label()}
        <select
          class={input}
          aria-label={label()}
          value={selected()?.id}
          on:change={(event) => {
            const item = rows().find((node) => node.id === event.currentTarget.value);
            if (item) choose(item);
          }}
        >
          <For each={rows()}>
            {(node) => (
              <option
                value={node.id}
                selected={node === selected()}
                disabled={node.matches(':disabled,[aria-disabled="true"],[data-disabled]')}
              >
                {node.getAttribute("aria-label") || node.textContent?.trim()}
              </option>
            )}
          </For>
        </select>
      </label>
    </Show>
  );
}

function pageHeadings(): TocRow[] {
  const content =
    document.querySelector("main article") ?? document.querySelector("main") ?? document.body;
  const seen = new Set<string>();
  const rows: TocRow[] = [];
  for (const heading of content.querySelectorAll("h1,h2,h3,h4,h5,h6")) {
    const label = heading.textContent?.trim();
    if (!label || heading.closest("nav,aside,[hidden]")) continue;
    const value = heading.id || `heading-${rows.length + 1}`;
    if (seen.has(value)) continue;
    seen.add(value);
    rows.push({ value, label, depth: Number(heading.localName[1]) });
  }
  return rows;
}

export function OutlineContent(props: { selection: Selection; standalone: boolean }) {
  const { host, binding } = props.selection;
  if (binding?.name !== "toc" || !("items" in host) || host.querySelector('[data-part="item"]'))
    return;
  const page = props.standalone ? [] : pageHeadings();
  const [inventory] = createResource(projectComponents);
  const [source, setSource] = createSignal(page.length ? "page" : "project");
  const project = createMemo((): TocRow[] => {
    if (inventory.error || !inventory()) return [];
    const rows: TocRow[] = [];
    let last = "";
    for (const component of inventory()!) {
      const folder = component.file.slice(0, component.file.lastIndexOf("/") + 1);
      if (folder && folder !== last)
        rows.push({ label: folder.slice(0, -1), value: `group-${rows.length}`, depth: 2 });
      last = folder;
      rows.push({ label: componentTitle(component), value: component.tag, depth: folder ? 3 : 2 });
    }
    return rows;
  });
  createEffect(() => {
    host.items = source() === "page" ? page : source() === "project" ? project() : [];
  });
  return (
    <div class={stack}>
      <label class={cx(row, caption)}>
        Outline content
        <select
          class={input}
          aria-label="Outline content"
          value={source()}
          on:change={(e) => setSource(e.currentTarget.value)}
        >
          <Show when={page.length}>
            <option value="page">Page headings</option>
          </Show>
          <option value="project">Project components</option>
          <option value="empty">Empty default</option>
        </select>
      </label>
      <Show when={source() === "project" && inventory.error}>
        <span role="alert" class={caption}>
          Project outline unavailable
        </span>
      </Show>
      <Show when={source() === "empty"}>
        <span class={caption}>No headings supplied by this component.</span>
      </Show>
    </div>
  );
}
