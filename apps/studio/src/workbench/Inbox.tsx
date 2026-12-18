import { createMemo, createResource, createSignal, For, onCleanup, onMount, Show } from "solid-js";
import { cx, rem, sub, ui, vh, vw } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { icon } from "studio-ui/icons";
import { button } from "studio-ui/primitives";
import { caption, mono, quiet, row, smallPanel, spread, stack, surface } from "./chrome.ts";
import { asset } from "./token-session.ts";

/**
 * Browser client for the daemon's issues procedures. The typed client lives in
 * @spinjs/dev, which the workbench bundle must not import, so this mirrors the
 * oRPC JSON wire format: POST `<rpc>/<path>` with `{ json: input }`, answered
 * with `{ json: output }`.
 */
async function call<T>(path: string, input: unknown): Promise<T> {
  const response = await fetch(new URL(path, new URL("../rpc/", import.meta.url)), {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ json: input }),
  });
  if (!response.ok) throw new Error(`Inbox request failed (${response.status})`);
  const body = (await response.json()) as { json: T };
  return body.json;
}

export interface IssueEvidence {
  readonly path: string;
  readonly mediaType: string;
  readonly width: number;
  readonly height: number;
  readonly bytes: number;
}

export interface IssueAnnotation {
  readonly selector: string;
  readonly boundingBox: { x: number; y: number; width: number; height: number };
  readonly route: string;
  readonly tag: string;
  readonly classes?: string;
  readonly component?: string;
  readonly comment: string;
  readonly state?: string;
  readonly viewport?: { width: number; height: number };
  readonly brand?: string;
  readonly mode?: string;
  readonly evidence?: IssueEvidence;
}

export interface Issue {
  readonly id: string;
  readonly title: string;
  readonly status: "open" | "resolved";
  readonly route: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly annotations: readonly IssueAnnotation[];
}

/** Open issues for the dock badge; omitted when the inbox is unreachable. */
export async function countOpenIssues(): Promise<number> {
  const { issues } = await call<{ issues: Issue[] }>("issues/list", {});
  return issues.filter((issue) => issue.status === "open").length;
}

const panel = cx(
  surface,
  ui({
    width: rem(22),
    maxWidth: sub(vw(100), tokens.spacing[6]),
    maxHeight: sub(vh(100), tokens.spacing[36]),
    boxSizing: "border-box",
    animationName: "slide-up",
    animationDuration: tokens.motion.duration.fast,
    states: { motionReduce: { animationName: "none" } },
  }),
);
const heading = ui({ textStyle: "heading", overflowWrap: "anywhere" });
const accent = ui({ color: tokens.color.primary, flexShrink: 0 });
const scrolling = cx(stack, ui({ minHeight: 0, overflowY: "auto", overscrollBehavior: "contain" }));
const entry = cx(
  button({ tone: "bare", size: "sm" }),
  ui({
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    gap: tokens.spacing[1],
    width: "full",
    height: "auto",
    padding: tokens.spacing[2],
    textAlign: "left",
    whiteSpace: "normal",
    borderRadius: tokens.radius.md,
    transitionProperty: "colors",
    transitionDuration: tokens.motion.duration.fast,
    states: { hover: { backgroundColor: tokens.color.neutral[200] } },
  }),
);
const title = ui({ textStyle: "label", overflowWrap: "anywhere" });
const dot = (open: boolean) =>
  ui({
    width: tokens.spacing[1],
    height: tokens.spacing[1],
    flexShrink: 0,
    borderRadius: tokens.radius.full,
    backgroundColor: open ? tokens.color.semantic.warning : tokens.color.semantic.success,
  });
const field = cx(
  mono,
  ui({
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: tokens.spacing[1],
  }),
);
const warning = ui({ color: tokens.color.semantic.error });
const time = (value: string) =>
  new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export function Inbox(props: {
  close: () => void;
  selected?: string;
  onChanged?: () => void;
}) {
  const [issues, { refetch }] = createResource(() =>
    call<{ issues: Issue[] }>("issues/list", {}).then((result) => result.issues),
  );
  const [selectedId, setSelectedId] = createSignal<string>();
  const [busy, setBusy] = createSignal(false);
  const [failure, setFailure] = createSignal<string>();
  const [confirming, setConfirming] = createSignal<string>();
  const selected = createMemo(() => {
    const id = selectedId() ?? props.selected;
    return id === undefined ? undefined : issues()?.find((issue) => issue.id === id);
  });

  onMount(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      props.close();
    };
    document.addEventListener("keydown", onKey);
    onCleanup(() => document.removeEventListener("keydown", onKey));
  });

  async function act(kind: "resolve" | "reopen" | "remove", issue: Issue) {
    setBusy(true);
    setFailure(undefined);
    try {
      if (kind === "remove") await call("issues/remove", { id: issue.id });
      else await call(`issues/${kind}`, { id: issue.id });
      setConfirming(undefined);
      if (kind === "remove" && selected()?.id === issue.id) setSelectedId(undefined);
      await refetch();
      props.onChanged?.();
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "The issue could not be updated.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Inbox" class={panel}>
      <div class={spread}>
        <div class={row}>
          <span class={cx(icon("inbox", { size: "md" }), accent)} />
          <span class={heading}>Inbox</span>
          <Show when={issues()}>{(list) => <span class={caption}>{list().length}</span>}</Show>
        </div>
        <button type="button" class={quiet} aria-label="Close inbox" on:click={props.close}>
          <span class={icon("close", { size: "sm" })} />
        </button>
      </div>

      <Show when={failure()}>
        {(message) => (
          <p role="alert" class={cx(caption, warning, ui({ margin: 0 }))}>
            {message()}
          </p>
        )}
      </Show>

      <Show when={issues.error}>
        <div class={stack} role="alert">
          <span class={caption}>The inbox could not be read.</span>
          <button
            type="button"
            class={cx(button({ tone: "secondary", size: "sm" }), row)}
            on:click={() => void refetch()}
          >
            <span class={icon("refresh-cw", { size: "sm" })} />
            Retry
          </button>
        </div>
      </Show>

      <Show when={!issues.error && issues.loading}>
        <span class={caption}>Loading issues…</span>
      </Show>

      <Show when={!issues.error && issues()}>
        <Show
          when={selected()}
          keyed
          fallback={
            <Show
              when={issues()!.length > 0}
              fallback={
                <div class={cx(stack, smallPanel)}>
                  <span class={ui({ textStyle: "body-emphasized" })}>No issues</span>
                  <span class={caption}>
                    Annotations you send from Studio land here, ready to resolve.
                  </span>
                </div>
              }
            >
              <div
                role="list"
                aria-label="Issues"
                class={ui({
                  display: "flex",
                  flexDirection: "column",
                  gap: tokens.spacing[1],
                })}
              >
                <For each={issues()}>
                  {(issue) => (
                    <div role="listitem">
                      <button
                        type="button"
                        class={entry}
                        aria-label={`${issue.title} · ${issue.status}`}
                        on:click={() => setSelectedId(issue.id)}
                      >
                        <span class={spread}>
                          <span class={title}>{issue.title}</span>
                          <span class={cx(caption, row, ui({ flexShrink: 0 }))}>
                            <span aria-hidden="true" class={dot(issue.status === "open")} />
                            {issue.status}
                          </span>
                        </span>
                        <span class={spread}>
                          <span class={mono}>{issue.route}</span>
                          <span class={caption}>{time(issue.createdAt)}</span>
                        </span>
                      </button>
                    </div>
                  )}
                </For>
              </div>
            </Show>
          }
        >
          {(issue) => (
            <div
              role="region"
              aria-label="Issue details"
              class={cx(stack, ui({ minHeight: 0 }))}
            >
              <div class={spread}>
                <button
                  type="button"
                  class={cx(quiet, row)}
                  aria-label="Back to issues"
                  on:click={() => setSelectedId(undefined)}
                >
                  <span class={icon("chevron-left", { size: "sm" })} />
                  Issues
                </button>
                <span class={cx(caption, row)}>
                  <span aria-hidden="true" class={dot(issue.status === "open")} />
                  {issue.status}
                </span>
              </div>
              <div class={stack}>
                <span class={ui({ textStyle: "body-emphasized", overflowWrap: "anywhere" })}>
                  {issue.title}
                </span>
                <span class={field}>
                  <span class={icon("map-pin", { size: "sm" })} />
                  {issue.route}
                </span>
                <span class={caption}>
                  {issue.id} · Updated {time(issue.updatedAt)}
                </span>
              </div>
              <div class={scrolling}>
                <For each={issue.annotations}>
                  {(annotation) => (
                    <article class={cx(stack, smallPanel)}>
                      <p class={ui({ margin: 0, textStyle: "body" })}>{annotation.comment}</p>
                      <span class={mono}>{annotation.selector}</span>
                      <span class={caption}>
                        {[
                          annotation.tag,
                          annotation.component,
                          annotation.route,
                          annotation.brand,
                          annotation.mode,
                          annotation.state,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                      <Show when={annotation.viewport}>
                        {(size) => (
                          <span class={caption}>
                            Viewport {size().width} × {size().height}
                          </span>
                        )}
                      </Show>
                      <span class={caption}>
                        Box {annotation.boundingBox.width} × {annotation.boundingBox.height} at (
                        {annotation.boundingBox.x}, {annotation.boundingBox.y})
                      </span>
                      <Show when={annotation.evidence}>
                        <img
                          alt="Annotation screenshot"
                          src={asset(`issue-image?id=${encodeURIComponent(issue.id)}`).href}
                          class={ui({
                            width: "full",
                            borderRadius: tokens.radius.md,
                            borderWidth: tokens.border.width,
                            borderStyle: "solid",
                            borderColor: tokens.color.neutral[300],
                          })}
                        />
                      </Show>
                    </article>
                  )}
                </For>
              </div>
              <div class={row}>
                <button
                  type="button"
                  class={cx(button({ tone: "secondary", size: "sm" }), row)}
                  disabled={busy()}
                  on:click={() => void act(issue.status === "open" ? "resolve" : "reopen", issue)}
                >
                  <Show
                    when={issue.status === "open"}
                    fallback={<span class={icon("undo-2", { size: "sm" })} />}
                  >
                    <span class={icon("check", { size: "sm" })} />
                  </Show>
                  {issue.status === "open" ? "Resolve" : "Reopen"}
                </button>
                <Show
                  when={confirming() === issue.id}
                  fallback={
                    <button
                      type="button"
                      class={cx(quiet, row)}
                      disabled={busy()}
                      on:click={() => setConfirming(issue.id)}
                    >
                      <span class={icon("trash", { size: "sm" })} />
                      Remove
                    </button>
                  }
                >
                  <span class={caption}>Remove this issue?</span>
                  <button
                    type="button"
                    class={cx(quiet, row, warning)}
                    disabled={busy()}
                    on:click={() => void act("remove", issue)}
                  >
                    Remove
                  </button>
                  <button
                    type="button"
                    class={quiet}
                    disabled={busy()}
                    on:click={() => setConfirming(undefined)}
                  >
                    Cancel
                  </button>
                </Show>
              </div>
            </div>
          )}
        </Show>
      </Show>
    </section>
  );
}
