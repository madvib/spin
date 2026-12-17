import { createSignal, onCleanup, onMount, Show } from "solid-js";
import { render } from "solid-js/web";
import { Web } from "@spinjs/kit/web";
import { cx, sub, ui, vh, vw } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { icon } from "studio-ui/icons";
import "spin/components/inspect-tools.spin";
import "studio-ui/styles.css";
import { Inspector } from "./Inspector.tsx";
import { caption, quiet, row } from "./chrome.ts";
import { Library } from "./Library.tsx";
import { Feedback } from "./Feedback.tsx";

import { Inbox, countOpenIssues } from "./Inbox.tsx";
import { DesignSystem } from "./DesignSystem.tsx";
import { SetupPanel } from "./Setup.tsx";
import { BrandsPanel } from "./Brands.tsx";
import { asset, createPreview } from "./token-session.ts";
import { Isolation, type Subject } from "./Isolation.tsx";
import { Thread } from "./Thread.tsx";
import { picking } from "./pick.ts";
import type { Selection } from "./probe.ts";

const standalone = new URL(import.meta.url).searchParams.has("library");
const dock = cx(
  row,
  ui({
    animationName: "slide-up",
    animationDuration: tokens.motion.duration.base,
    animationTimingFunction: tokens.motion.easing.standard,
    states: { motionReduce: { animationName: "none" } },
    pointerEvents: "auto",
    backgroundColor: tokens.color.neutral[50],
    padding: tokens.spacing[2],
    boxShadow: tokens.shadow.lg,
    borderRadius: tokens.radius.lg,
    borderStyle: "solid",
    borderWidth: tokens.border.width,
    borderColor: tokens.color.neutral[300],
  }),
);
const rule = ui({
  backgroundColor: tokens.color.neutral[300],
  height: tokens.spacing[6],
  width: tokens.border.width,
});

function Workbench(props: { host: HTMLElement }) {
  const preview = createPreview();
  if (!standalone) onCleanup(preview.attach(document));
  const [selection, setSelection] = createSignal<Selection>();
  const [subject, setSubject] = createSignal<Subject>();
  const [hover, setHover] = createSignal<Element>();
  const [visible, setVisible] = createSignal(true);
  const [tool, setTool] = createSignal("interact");
  const armed = () => tool() !== "interact";
  const [annotation, setAnnotation] = createSignal<Selection>();
  const [capturing, setCapturing] = createSignal(false);
  const [system, setSystem] = createSignal(false);
  const [browse, setBrowse] = createSignal(false);
  const [left, setLeft] = createSignal(false);
  const cancel = () => {
    setTool("interact");
    setHover(undefined);
  };
  const capability = new URLSearchParams(location.search).get("cap");
  const [setup, setSetup] = createSignal(capability !== null && capability !== "");
  const [brands, setBrands] = createSignal(false);
  const [inbox, setInbox] = createSignal<{ selected?: string }>();
  const [inboxCount, setInboxCount] = createSignal<number>();
  let inboxButton!: HTMLButtonElement;
  const refreshInbox = () => {
    void countOpenIssues().then(setInboxCount, () => setInboxCount(undefined));
  };
  onMount(refreshInbox);
  const openInbox = (selected?: string) => {
    cancel();
    setSystem(false);
    setBrowse(false);
    setSetup(false);
    setBrands(false);
    setInbox(selected === undefined ? {} : { selected });
  };
  const showSetup = () => {
    cancel();
    setSystem(false);
    setBrowse(false);
    setInbox(undefined);
    setBrands(false);
    setSetup((v) => !v);
  };
  const showBrands = () => {
    cancel();
    setSystem(false);
    setBrowse(false);
    setInbox(undefined);
    setSetup(false);
    setBrands((v) => !v);
  };
  const closeInbox = () => {
    setInbox(undefined);
    queueMicrotask(() => inboxButton?.focus());
  };
  const select = (picked: Selection) => {
    setVisible(true);
    setBrowse(false);
    setSystem(false);
    setSetup(false);
    setBrands(false);
    setInbox(undefined);
    if (tool() === "annotate") setAnnotation(picked);
    else setSelection(picked);
    cancel();
  };
  const showSystem = () => {
    cancel();
    setBrowse(false);
    setInbox(undefined);
    setSystem((v) => !v);
  };
  const toggle = () => {
    if (subject() || annotation()) return;
    setSystem(false);
    cancel();
    setBrowse(false);
    setVisible((v) => !v);
  };
  const open = (item: Subject) => {
    cancel();
    setSystem(false);
    setBrowse(false);
    setInbox(undefined);
    setSubject(item);
  };
  if (!standalone)
    onMount(() => onCleanup(picking(props.host, armed, select, setHover, cancel, toggle)));
  return (
    <div
      data-theme="studio"
      data-mode="dark"
      class={cx(
        ui({
          position: "fixed",
          inset: 0,
          pointerEvents: "none",
          zIndex: tokens.z_index.toast,
          backgroundColor: "transparent",
          textStyle: "body",
          color: tokens.color.text,
        }),
        capturing() && ui({ visibility: "invisible" }),
      )}
    >
      <Show when={standalone && !subject()}>
        <div
          class={ui({
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            height: "full",
            backgroundColor: tokens.color.neutral[50],
          })}
        >
          <div
            class={ui({
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: tokens.spacing[3],
            })}
          >
            <Library open={open} standalone />
            <button
              type="button"
              class={cx(quiet, ui({ pointerEvents: "auto" }))}
              aria-expanded={system()}
              on:click={showSystem}
            >
              <span class={icon("swatch-book", { size: "md" })} />
              Design system
            </button>
            <button
              type="button"
              class={cx(quiet, ui({ pointerEvents: "auto" }))}
              aria-expanded={brands()}
              on:click={showBrands}
            >
              <span class={icon("layers", { size: "md" })} />
              Brands
            </button>
            <button
              type="button"
              class={cx(quiet, ui({ pointerEvents: "auto" }))}
              aria-expanded={setup()}
              on:click={showSetup}
            >
              <span class={icon("package", { size: "md" })} />
              Set up
            </button>
            <Show when={preview.latest()}>
              <button
                type="button"
                class={cx(quiet, ui({ pointerEvents: "auto" }))}
                on:click={preview.clear}
              >
                Discard local preview
              </button>
            </Show>
          </div>
        </div>
      </Show>
      <Show when={setup()}>
        <SetupPanel
          capability={capability ?? undefined}
          close={() => setSetup(false)}
          done={() => {
            const url = new URL(location.href);
            url.searchParams.delete("cap");
            location.assign(url.href);
          }}
        />
      </Show>
      <Show when={brands()}>
        <BrandsPanel close={() => setBrands(false)} />
      </Show>
      <Show when={!standalone && visible() && !subject()}>
        <Show when={!browse() && !system() && !annotation() && !armed() && selection()} keyed>
          {(picked) => {
            return (
              <>
                <Thread target={picked.element} lost={() => setSelection(undefined)} />
                <div
                  class={cx(
                    ui({
                      position: "fixed",
                      display: "flex",
                      maxWidth: sub(vw(100), tokens.spacing[8]),
                      top: tokens.spacing[16],
                      maxHeight: sub(vh(100), tokens.spacing[40]),
                    }),
                    left() ? ui({ left: tokens.spacing[4] }) : ui({ right: tokens.spacing[4] }),
                  )}
                >
                  <Inspector
                    selection={picked}
                    preview={preview}
                    left={left()}
                    move={() => setLeft((v) => !v)}
                    close={() => setSelection(undefined)}
                    isolate={
                      picked.source
                        ? () => open({ tag: picked.host.localName, file: picked.source! })
                        : undefined
                    }
                  />
                </div>
              </>
            );
          }}
        </Show>
        <Show when={hover()} keyed>
          {(target) => <Thread target={target} lost={() => setHover(undefined)} />}
        </Show>
        <div
          class={ui({
            position: "fixed",
            bottom: tokens.spacing[6],
            insetInline: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: tokens.spacing[3],
          })}
        >
          <Show when={inbox()}>
            {(state) => (
              <Inbox
                selected={state().selected}
                close={closeInbox}
                onChanged={refreshInbox}
              />
            )}
          </Show>
          <Show when={browse()}>
            <Library open={open} standalone={false} close={() => setBrowse(false)} />
          </Show>
          <Show when={armed()}>
            <div
              role="status"
              aria-label={tool() === "annotate" ? "Annotation mode" : "Inspect mode"}
              class={cx(
                row,
                caption,
                ui({
                  backgroundColor: tokens.color.neutral[100],
                  paddingInline: tokens.spacing[3],
                  paddingBlock: tokens.spacing[2],
                  borderRadius: tokens.radius.full,
                  boxShadow: tokens.shadow.md,
                  animationName: "fade-in",
                  animationDuration: tokens.motion.duration.fast,
                  states: { motionReduce: { animationName: "none" } },
                }),
              )}
            >
              <span
                class={cx(
                  tool() === "annotate"
                    ? icon("message-square", { size: "sm" })
                    : icon("square-mouse-pointer", { size: "sm" }),
                  ui({ color: tokens.color.primary }),
                )}
              />
              {tool() === "annotate"
                ? "Select a target for a note or screenshot"
                : "Select an element"}
              <kbd class={ui({ textStyle: "code", fontSize: tokens.font.size.xs })}>Esc</kbd>
              to cancel
            </div>
          </Show>
          <div
            class={cx(dock, annotation() && ui({ display: "none" }))}
            role="group"
            aria-label="Spin Studio"
          >
            <button
              type="button"
              class={cx(quiet, ui({ color: tokens.color.primary }))}
              aria-label="Project components"
              title="Project components"
              aria-expanded={browse()}
              on:click={() => {
                cancel();
                setSystem(false);
                setInbox(undefined);
                setBrowse((v) => !v);
              }}
            >
              <Web class={ui({ width: tokens.spacing[7], height: tokens.spacing[7] })} />
              <span class={icon("chevron-up", { size: "sm" })} />
            </button>
            <button
              type="button"
              class={cx(quiet, system() && ui({ backgroundColor: tokens.color.neutral[200] }))}
              aria-label="Design system"
              title="Design system · Colors, typography, scales and primitives"
              aria-expanded={system()}
              on:click={showSystem}
            >
              <span class={icon("swatch-book", { size: "md" })} />
            </button>
            <button
              type="button"
              class={cx(quiet, brands() && ui({ backgroundColor: tokens.color.neutral[200] }))}
              aria-label="Brands"
              title="Brands · Create and seat brands"
              aria-expanded={brands()}
              on:click={showBrands}
            >
              <span class={icon("layers", { size: "md" })} />
            </button>
            <button
              type="button"
              class={cx(quiet, setup() && ui({ backgroundColor: tokens.color.neutral[200] }))}
              aria-label="Set up"
              title="Set up · Create a design system"
              aria-expanded={setup()}
              on:click={showSetup}
            >
              <span class={icon("package", { size: "md" })} />
            </button>
            <button
              ref={inboxButton}
              type="button"
              class={cx(quiet, inbox() && ui({ backgroundColor: tokens.color.neutral[200] }))}
              aria-label={
                inboxCount() === undefined ? "Inbox" : `Inbox, ${inboxCount()} open`
              }
              title="Inbox · Annotated issues"
              aria-expanded={inbox() !== undefined}
              on:click={() => {
                if (inbox()) closeInbox();
                else openInbox();
              }}
            >
              <span class={icon("inbox", { size: "md" })} />
              <Show when={inboxCount() !== undefined}>
                <span
                  class={ui({
                    textStyle: "code",
                    fontSize: tokens.font.size.xs,
                    minWidth: tokens.spacing[4],
                    paddingInline: tokens.spacing[1],
                    textAlign: "center",
                    borderRadius: tokens.radius.full,
                    backgroundColor: tokens.color.neutral[200],
                    color: tokens.color.neutral[700],
                  })}
                >
                  {inboxCount()}
                </span>
              </Show>
            </button>
            <Show when={preview.latest()}>
              <button
                type="button"
                data-preserve-focus=""
                aria-label="Discard local preview"
                title="Discard all token edits"
                class={cx(quiet, ui({ backgroundColor: tokens.color.neutral[200] }))}
                on:click={preview.clear}
              >
                <span
                  class={cx(icon("palette", { size: "sm" }), ui({ color: tokens.color.primary }))}
                />
                <span class={icon("close", { size: "sm" })} />
              </button>
            </Show>
            <span class={rule} />
            <studio-inspect-tools
              data-preserve-focus=""
              prop:value={[tool()]}
              on:value-change={(event: CustomEvent<{ value: string[] }>) => {
                setBrowse(false);
                setSystem(false);
                setTool(event.detail.value[0] ?? "interact");
                setHover(undefined);
              }}
            />
            <span class={rule} />
            <a class={quiet} href={new URL("../editor/", import.meta.url).href}>
              Advanced editor
            </a>
            <button
              type="button"
              class={quiet}
              on:click={toggle}
              aria-label="Hide Studio"
              title="Hide or show Studio · Alt Shift S"
            >
              <span class={icon("eye-off", { size: "sm" })} />
            </button>
          </div>
        </div>
      </Show>
      <Show when={system()}>
        <DesignSystem preview={preview} document={document} close={() => setSystem(false)} />
      </Show>
      <Show when={annotation()} keyed>
        {(picked) => (
          <>
            <Thread target={picked.element} />
            <Feedback
              selection={picked}
              close={() => setAnnotation(undefined)}
              onCapture={setCapturing}
              onSent={refreshInbox}
              viewIssue={(id) => {
                setAnnotation(undefined);
                openInbox(id);
                refreshInbox();
              }}
            />
          </>
        )}
      </Show>
      <Show when={subject()}>
        {(item) => (
          <Isolation
            subject={item()}
            open={open}
            standalone={standalone}
            preview={preview}
            close={() => setSubject(undefined)}
          />
        )}
      </Show>
    </div>
  );
}

const host = document.createElement("aside");
host.setAttribute("aria-label", "Spin Studio tools");
const tree = host.attachShadow({ mode: "open" });
const sheet = document.createElement("link");
sheet.rel = "stylesheet";
sheet.href = asset("workbench.css").href;
sheet.onload = () => {
  const mount = document.createElement("div");
  tree.append(mount);
  const dispose = render(() => <Workbench host={host} />, mount);
  window.addEventListener("pagehide", (event) => {
    if (!event.persisted) dispose();
  });
};
tree.append(sheet);
document.body.append(host);
