/** Studio Inbox: local annotated UI issues stored in `.spin/issues.json`. */
import { icon } from "studio-ui/icons";
import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import { spinClient } from "../lib/client.ts";
import { cx, em, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { badge, button, join, card } from "studio-ui/primitives";

const ROW = ui({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: tokens.spacing[2],
});
const MUTED = ui({ color: tokens.color.text_muted });
const CODE = ui({ textStyle: "code" });
const CAPTION_MUTED = ui({ textStyle: "caption", color: tokens.color.text_muted });
const ANNOTATION = ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[1],
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
  padding: tokens.spacing[3],
});
const FILTERS = [
  { value: "open", label: "Open" },
  { value: "resolved", label: "Resolved" },
  { value: "all", label: "All" },
] as const;

interface IssueAnnotation {
  readonly selector: string;
  readonly boundingBox: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  readonly route: string;
  readonly tag: string;
  readonly classes?: string;
  readonly component?: string;
  readonly comment: string;
}

interface IssueItem {
  readonly id: string;
  readonly title: string;
  readonly status: "open" | "resolved";
  readonly route: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly annotations: readonly IssueAnnotation[];
}

export default function InboxPage() {
  const [issues, setIssues] = createSignal<readonly IssueItem[]>([]);
  const [loading, setLoading] = createSignal(true);
  const [filter, setFilter] = createSignal<"open" | "resolved" | "all">("open");

  async function refresh() {
    setLoading(true);
    try {
      const rpc = await spinClient();
      const res = await rpc.issues.list({});
      setIssues(res.issues);
    } catch {
      setIssues([]);
    } finally {
      setLoading(false);
    }
  }

  createEffect(() => {
    void refresh();
  });

  const filtered = createMemo(() => {
    const f = filter();
    return f === "all" ? issues() : issues().filter((item) => item.status === f);
  });

  async function toggleStatus(item: IssueItem) {
    const rpc = await spinClient();
    if (item.status === "open") {
      await rpc.issues.resolve({ id: item.id });
    } else {
      await rpc.issues.reopen({ id: item.id });
    }
    await refresh();
  }

  async function remove(id: string) {
    const rpc = await spinClient();
    await rpc.issues.remove({ id });
    await refresh();
  }

  return (
    <div
      class={ui({
        marginInline: "auto",
        display: "flex",
        width: "full",
        maxWidth: tokens.breakpoint.lg,
        flexDirection: "column",
        gap: tokens.spacing[6],
        padding: tokens.spacing[6],
      })}
    >
      <div
        class={ui({
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "between",
          gap: tokens.spacing[4],
        })}
      >
        <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
          <h1 class={ui({ textStyle: "display" })}>Agent Inbox</h1>
          <p class={MUTED}>
            UI annotations captured from the page FAB, stored in <code class={CODE}>.spin/issues.json</code> and
            readable via <code class={CODE}>spin mcp</code>.
          </p>
        </div>
        <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
          <div class={join({}).root}>
            <For each={FILTERS}>
              {(f) => (
                <button
                  type="button"
                  class={cx(
                    "join-item",
                    filter() === f.value
                      ? button({ tone: "primary", size: "sm" })
                      : button({ tone: "secondary", size: "sm" }),
                  )}
                  onClick={() => setFilter(f.value)}
                >
                  {f.label}
                </button>
              )}
            </For>
          </div>
          <button
            type="button"
            class={button({ tone: "secondary", size: "sm" })}
            onClick={() => void refresh()}
          >
            Refresh
          </button>
        </div>
      </div>

      <Show
        when={!loading()}
        fallback={<p class={MUTED}>Loading inbox…</p>}
      >
        <Show
          when={filtered().length > 0}
          fallback={
            <article class={card().root}>
              <div
                class={ui({
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: tokens.spacing[2],
                  paddingBlock: tokens.spacing[10],
                  textAlign: "center",
                })}
              >
                <span
                  class={cx(
                    icon("inbox", { size: "lg" }),
                    ui({
                      display: "inline-block",
                      verticalAlign: em(-0.125),
                      fontSize: tokens.icon.lg,
                      color: tokens.color.text_muted,
                    }),
                  )}
                  aria-hidden="true"
                />
                <span class={ui({ textStyle: "body-emphasized" })}>
                  No {filter() === "all" ? "" : filter() + " "}issues
                </span>
                <span class={CAPTION_MUTED}>
                  Use the Studio FAB → Annotate page on your running app to capture element feedback
                  for coding agents.
                </span>
              </div>
            </article>
          }
        >
          <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3] })}>
            <For each={filtered()}>
              {(item) => (
                <article class={card().root}>
                  <div>
                    <h3
                      class={ROW}
                    >
                      <span>{item.title}</span>
                      <badge
                        class={badge({ tone: item.status === "open" ? "warning" : "success" })}
                      >
                        {item.status}
                      </badge>
                    </h3>
                    <p
                      class={ROW}
                    >
                      <code class={CODE}>{item.route}</code>
                      <span>·</span>
                      <span>{item.id}</span>
                    </p>
                    <div class={ROW}>
                      <button
                        type="button"
                        class={button({ tone: "secondary", size: "xs" })}
                        onClick={() => void toggleStatus(item)}
                      >
                        {item.status === "open" ? "Resolve" : "Reopen"}
                      </button>
                      <button
                        type="button"
                        class={button({ tone: "ghost", size: "xs" })}
                        onClick={() => void remove(item.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <div
                    class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}
                  >
                    <For each={item.annotations}>
                      {(ann) => (
                        <div class={ANNOTATION}>
                          <div
                            class={ui({
                              display: "flex",
                              flexWrap: "wrap",
                              alignItems: "center",
                              justifyContent: "between",
                              gap: tokens.spacing[2],
                            })}
                          >
                            <code class={CODE}>{ann.selector}</code>
                            <span
                              class={CAPTION_MUTED}
                            >
                              {ann.boundingBox.width}×{ann.boundingBox.height} @ (
                              {ann.boundingBox.x}, {ann.boundingBox.y})
                            </span>
                          </div>
                          <p class={ui({ textStyle: "body" })}>{ann.comment}</p>
                        </div>
                      )}
                    </For>
                  </div>
                </article>
              )}
            </For>
          </div>
        </Show>
      </Show>
    </div>
  );
}
