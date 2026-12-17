import { ui, vh } from "@spinjs/spinnaret/runtime";

export function inspectStage(stage: HTMLElement) {
  const query = new URLSearchParams(location.search);
  for (const axis of ["palette", "spacing"] as const) {
    const value = query.get(axis);
    if (value) stage.ownerDocument.documentElement.dataset[axis] = value;
  }
  stage.className = ui({
    display: "grid",
    justifyItems: "center",
    alignItems: "center",
    minHeight: vh(100),
  });
}

type Candidate = string | { target?: string; cond?: unknown };
type Handlers = Readonly<Record<string, Candidate | readonly Candidate[]>>;
interface Description {
  initial: string;
  on?: Handlers;
  states: Readonly<Record<string, { on?: Handlers }>>;
}

export interface Edge {
  from: string;
  event: string;
  to?: string;
  guarded: boolean;
}

export interface Binding {
  name: string;
  key: string;
  id: string;
  state: () => string;
  graph(): { initial: string; states: string[]; edges: Edge[] };
  observe(transition: (event: string, from: string, to: string) => void): () => void;
}

interface Host {
  source: string;
  bindings: Binding[];
}

function graph(config: Description) {
  const edges: Edge[] = [];
  const add = (from: string, handlers?: Handlers) => {
    if (!handlers) return;
    for (const [event, value] of Object.entries(handlers)) {
      for (const candidate of Array.isArray(value) ? value : [value]) {
        edges.push({
          from,
          event,
          to: typeof candidate === "string" ? candidate : candidate.target,
          guarded: typeof candidate !== "string" && candidate.cond !== undefined,
        });
      }
    }
  };
  for (const [state, node] of Object.entries(config.states)) add(state, node.on);
  add("*", config.on);
  return { initial: config.initial, states: Object.keys(config.states), edges };
}

const request = "spin:inspect-binding";

export function inspectHost(
  el: HTMLElement,
  scope: { own(dispose: () => void): void },
  source: string,
) {
  const host: Host = { source, bindings: [] };
  const describe = (event: Event) => {
    if (event.target === el) (event as CustomEvent<{ host?: Host }>).detail.host = host;
  };
  el.addEventListener(request, describe);
  scope.own(() => el.removeEventListener(request, describe));
  return (key: string) => {
    const observation: {
      transition?: (event: string, from: string, to: string) => void;
      start(name: string, id: string, config: Description, state: () => string): void;
    } = {
      start(name, id, config, state) {
        host.bindings.push({
          name,
          key,
          id,
          state,
          graph: () => graph(config),
          observe(transition) {
            observation.transition = transition;
            return () => {
              observation.transition = undefined;
            };
          },
        });
      },
    };
    return observation;
  };
}

export interface Selection {
  element: Element;
  host: Element;
  source?: string;
  part?: string;
  binding?: Binding;
}

export function inspect(element: Element): Selection {
  for (let host: Element | null = element; host; host = host.parentElement) {
    if (!host.localName.includes("-")) continue;
    const detail: { host?: Host } = {};
    host.dispatchEvent(new CustomEvent(request, { detail }));
    if (!detail.host) continue;
    const { source, bindings } = detail.host;
    const control = element.closest(
      "button[data-part],a[data-part],input[data-part],[role=option][data-part]",
    );
    const part = control ?? element.closest("[data-part]");
    const node = part && host.contains(part) ? part : host;
    const binding =
      bindings.find(({ id }) => node.id === id || node.id.startsWith(`${id}:`)) ??
      (bindings.length === 1 ? bindings[0] : undefined);
    return {
      element: node,
      host,
      part: node.getAttribute("data-part") ?? undefined,
      source,
      binding,
    };
  }
  const subject = element.closest(
    "a[href],button,label,summary,[role=button],[role=link],[role=tab],[role=menuitem],h1,h2,h3,h4,h5,h6",
  );
  const target = element.matches("input,textarea,select") ? element : (subject ?? element);
  return { element: target, host: target };
}
