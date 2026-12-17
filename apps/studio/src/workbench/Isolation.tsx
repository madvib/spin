import {
  createEffect,
  createMemo,
  createSignal,
  onCleanup,
  onMount,
  Show,
  untrack,
} from "solid-js";
import { Web } from "@spinjs/kit/web";
import { cx, pct, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { icon } from "studio-ui/icons";
import { Inspector } from "./Inspector.tsx";
import { Library } from "./Library.tsx";
import { DesignSystem } from "./DesignSystem.tsx";
import { Feedback } from "./Feedback.tsx";
import { caption, quiet, row, stack } from "./chrome.ts";
import { scopeOf, type Preview } from "./token-session.ts";
import { inspect, type Selection } from "./probe.ts";

export interface Subject {
  tag: string;
  file: string;
}

const reveal = ui({
  animationName: "fade-in",
  animationDuration: tokens.motion.duration.fast,
  animationTimingFunction: tokens.motion.easing.standard,
  states: { motionReduce: { animationName: "none" } },
});
const hidden = ui({ visibility: "invisible" });
const detail = ui({
  width: { base: "full", md: rem(22) },
  maxWidth: "full",
  flexShrink: 0,
  maxHeight: pct(100),
  display: "flex",
});

export function Isolation(props: {
  subject: Subject;
  standalone: boolean;
  preview: Preview;
  open: (subject: Subject) => void;
  close: () => void;
}) {
  let dialog!: HTMLDialogElement;
  let side!: HTMLElement;
  let toggle!: HTMLButtonElement;
  let frame!: HTMLIFrameElement;
  const [navigation, setNavigation] = createSignal(true);
  const [mounted, setMounted] = createSignal<Selection>();
  const [stage, setStage] = createSignal<HTMLElement>();
  const [failure, setFailure] = createSignal(false);
  const [panel, setPanel] = createSignal<"system" | "note">();
  const [capturing, setCapturing] = createSignal(false);
  const url = createMemo(() => {
    const url = new URL("/__spin/preview/", location.origin);
    url.search = scopeOf(document);
    url.searchParams.set("tag", props.subject.tag);
    return url;
  });
  const initialUrl = untrack(url).href;
  let compact = false;
  function select(item: Subject) {
    if (item.tag !== props.subject.tag) props.open(item);
    if (compact) {
      setNavigation(false);
      toggle.focus();
    }
  }
  let detach: (() => void) | undefined;
  onCleanup(() => detach?.());
  function ready() {
    detach?.();
    const target = frame.contentDocument?.getElementById("stage");
    if (!target) {
      setStage(undefined);
      setMounted(undefined);
      setFailure(true);
      return;
    }
    detach = props.preview.attach(target.ownerDocument);
    setStage(target);
  }
  function mount(target: HTMLElement, address: URL, reset = false) {
    const doc = target.ownerDocument;
    const project = doc.defaultView!;
    const tag = address.searchParams.get("tag")!;
    setPanel(undefined);
    if (!project.customElements.get(tag)) {
      setFailure(true);
      setMounted(undefined);
      return;
    }
    if (reset || target.firstElementChild?.localName !== tag) {
      project.history.replaceState(null, "", address.href);
      target.replaceChildren(doc.createElement(tag));
      project.scrollTo(0, 0);
    }
    setFailure(false);
    setMounted(inspect(target.firstElementChild!));
  }
  createEffect(() => {
    const target = stage();
    if (target) mount(target, url());
  });
  function reset() {
    const target = stage();
    if (target && !failure()) mount(target, url(), true);
    else {
      setFailure(false);
      frame.src = url().href;
    }
  }
  onMount(() => {
    dialog.showModal();
    const arrange = () => {
      const overlay = getComputedStyle(side).position === "absolute";
      if (overlay !== compact) setNavigation(!overlay);
      compact = overlay;
    };
    arrange();
    const size = new ResizeObserver(arrange);
    size.observe(dialog);
    onCleanup(() => {
      size.disconnect();
      dialog.close();
    });
  });
  return (
    <dialog
      ref={dialog}
      aria-label="Component isolation"
      on:cancel={(event) => {
        if (panel()) {
          event.preventDefault();
          setPanel(undefined);
        } else props.close();
      }}
      class={ui({
        backgroundColor: tokens.color.neutral[50],
        color: tokens.color.text,
        borderWidth: 0,
        padding: tokens.spacing[4],
        width: "full",
        height: "full",
        maxWidth: "full",
        maxHeight: pct(100),
        boxSizing: "border-box",
        pointerEvents: "auto",
      })}
    >
      <div class={cx(stack, ui({ gap: tokens.spacing[4], height: "full" }))}>
        <header class={cx(row, ui({ flexWrap: "wrap" }), capturing() && hidden)}>
          <button
            type="button"
            class={quiet}
            aria-label={props.standalone ? "Back to library" : "Back to app"}
            on:click={props.close}
          >
            <span class={icon("arrow-left", { size: "sm" })} />
            <span class={ui({ display: { base: "none", sm: "inline" } })}>
              {props.standalone ? "Back to library" : "Back to app"}
            </span>
          </button>
          <button
            ref={toggle}
            type="button"
            class={cx(quiet, navigation() && ui({ backgroundColor: tokens.color.neutral[200] }))}
            aria-label="Project components"
            aria-expanded={navigation()}
            title="Project components"
            on:click={() => setNavigation((v) => !v)}
          >
            <span class={icon("panel-left", { size: "md" })} />
          </button>
          <span
            class={ui({
              textStyle: "heading",
              overflowWrap: "anywhere",
              flex: { base: 1, md: "initial" },
            })}
          >
            {props.subject.tag}
          </span>
          <span class={cx(caption, ui({ flex: 1, display: { base: "none", md: "block" } }))}>
            Isolated
          </span>
          <button
            type="button"
            class={quiet}
            aria-label="Design system"
            title="Colors, type, scales and primitives"
            aria-expanded={panel() === "system"}
            disabled={!mounted()}
            on:click={() => setPanel(panel() === "system" ? undefined : "system")}
          >
            <span class={icon("swatch-book", { size: "md" })} />
            <span class={ui({ display: { base: "none", lg: "inline" } })}>Design system</span>
          </button>
          <button
            type="button"
            class={quiet}
            aria-label="Annotate"
            title="Note or screenshot of this component"
            on:pointerdown={(event) => event.preventDefault()}
            aria-expanded={panel() === "note"}
            disabled={!mounted()}
            on:click={() => setPanel(panel() === "note" ? undefined : "note")}
          >
            <span class={icon("message-square", { size: "md" })} />
            <span class={ui({ display: { base: "none", lg: "inline" } })}>Annotate</span>
          </button>
          <button
            type="button"
            class={quiet}
            aria-label="Reset component"
            title="Reset component"
            on:click={reset}
          >
            <span class={icon("refresh-cw", { size: "sm" })} />{" "}
            <span class={ui({ display: { base: "none", sm: "inline" } })}>Reset</span>
          </button>
          <a
            class={quiet}
            href={url().href}
            target="_blank"
            rel="noopener"
            aria-label="Open isolated component in a tab"
            title="Open project defaults in a tab"
          >
            <span class={icon("arrow-up-right", { size: "sm" })} />
          </a>
        </header>
        <div
          class={ui({
            position: "relative",
            display: "flex",
            alignItems: "start",
            gap: tokens.spacing[4],
            flex: 1,
            minHeight: 0,
          })}
        >
          <aside
            ref={side}
            class={cx(
              ui({
                position: { base: "absolute", lg: "relative" },
                width: rem(16),
                maxWidth: "full",
                height: "full",
                zIndex: tokens.z_index.dropdown,
                flexShrink: 0,
              }),
              !navigation() && ui({ display: "none" }),
              capturing() && hidden,
            )}
          >
            <Library
              open={select}
              standalone={props.standalone}
              active={props.subject.tag}
              close={() => {
                setNavigation(false);
                toggle.focus();
              }}
            />
          </aside>
          <div
            class={ui({
              display: "flex",
              flexDirection: { base: "column", md: "row" },
              height: "full",
              alignItems: "start",
              gap: tokens.spacing[4],
              flex: 1,
              minWidth: 0,
              minHeight: 0,
              overflowY: "auto",
              overscrollBehavior: "contain",
            })}
          >
            <div
              class={ui({
                position: "relative",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flex: 1,
                minWidth: 0,
                minHeight: { base: tokens.spacing[64], md: tokens.spacing[40] },
                height: "full",
                width: "full",
                backgroundColor: tokens.color.neutral[100],
                borderRadius: tokens.radius.lg,
                overflow: "hidden",
              })}
              aria-busy={!mounted() && !failure()}
            >
              <iframe
                ref={frame}
                title="Isolated component"
                on:load={ready}
                src={initialUrl}
                class={cx(
                  ui({
                    position: "absolute",
                    inset: 0,
                    width: "full",
                    height: "full",
                    borderWidth: 0,
                  }),
                  mounted() ? reveal : hidden,
                )}
              />
              <Show when={!mounted()}>
                <div
                  class={cx(
                    stack,
                    ui({ alignItems: "center", padding: tokens.spacing[4], textAlign: "center" }),
                  )}
                >
                  <Web
                    class={cx(
                      reveal,
                      ui({
                        width: tokens.spacing[10],
                        height: tokens.spacing[10],
                        color: tokens.color.primary,
                        marginBottom: tokens.spacing[2],
                      }),
                    )}
                  />
                  <Show
                    when={!failure()}
                    fallback={
                      <span role="alert">
                        Could not mount {props.subject.tag}. Check its registration and inputs, then
                        reset.
                      </span>
                    }
                  >
                    <span role="status" aria-label="Loading component" class={caption}>
                      Loading {props.subject.tag}…
                    </span>
                  </Show>
                </div>
              </Show>
            </div>
            <div class={cx(detail, panel() && hidden)}>
              <Show when={mounted()} keyed>
                {(selection) => (
                  <Inspector
                    selection={selection}
                    standalone={props.standalone}
                    preview={props.preview}
                  />
                )}
              </Show>
            </div>
          </div>
        </div>
      </div>
      <Show when={mounted()}>
        {(picked) => (
          <>
            <Show when={panel() === "system"}>
              <DesignSystem
                preview={props.preview}
                document={picked().host.ownerDocument}
                close={() => setPanel(undefined)}
              />
            </Show>
            <Show when={panel() === "note"}>
              <Feedback
                selection={picked()}
                close={() => setPanel(undefined)}
                onCapture={setCapturing}
              />
            </Show>
          </>
        )}
      </Show>
    </dialog>
  );
}
