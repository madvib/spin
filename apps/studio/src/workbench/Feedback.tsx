import { createSignal, onCleanup, Show } from "solid-js";
import { cx, rem, sub, ui, vh, vw } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { icon } from "studio-ui/icons";
import { button, field } from "studio-ui/primitives";
import { caption, mono, quiet, row, spread, stack, surface } from "./chrome.ts";
import { asset } from "./token-session.ts";
import type { Selection } from "./probe.ts";

const ENDPOINT = asset("issue");
const MAX_SOURCE_BYTES = 20 * 1024 * 1024;
const MAX_EDGE = 1280;

interface Shot {
  data: string;
  mediaType: "image/png";
  width: number;
  height: number;
  bytes: number;
}

type Status =
  | { tone: "info"; text: string }
  | { tone: "error"; text: string }
  | { tone: "sent"; text: string };

interface CaptureOptions extends DisplayMediaStreamOptions {
  preferCurrentTab?: boolean;
  selfBrowserSurface?: "include" | "exclude";
  surfaceSwitching?: "include" | "exclude";
}

function selectorFor(element: Element): string {
  const parts: string[] = [];
  let node: Element | null = element;
  const root = element.ownerDocument.documentElement;
  for (let depth = 0; node && node !== root && depth < 8; depth++) {
    if (node.id) {
      parts.unshift(`#${CSS.escape(node.id)}`);
      break;
    }
    const current: Element = node;
    let part = CSS.escape(current.localName);
    for (const name of ["data-scope", "data-part", "role"]) {
      const value = current.getAttribute(name);
      if (value !== null)
        part += `[${name}="${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"]`;
    }
    let index = 1;
    for (
      let sibling = current.previousElementSibling;
      sibling;
      sibling = sibling.previousElementSibling
    ) {
      if (sibling.localName === current.localName) index++;
    }
    parts.unshift(`${part}:nth-of-type(${index})`);
    node = current.parentElement;
  }
  return parts.join(" > ") || element.localName;
}

function imageOf(source: CanvasImageSource, width: number, height: number): Shot {
  if (!width || !height) throw new Error("The capture had no picture.");
  const scale = Math.min(
    1,
    MAX_EDGE / Math.max(width, height),
    Math.sqrt(1_000_000 / (width * height)),
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot prepare an image.");
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  const data = canvas.toDataURL("image/png").split(",")[1];
  if (!data) throw new Error("The image could not be encoded.");
  return {
    data,
    mediaType: "image/png",
    width: canvas.width,
    height: canvas.height,
    bytes: Math.floor((data.length * 3) / 4),
  };
}

async function frameOf(stream: MediaStream) {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  let timeout: ReturnType<typeof setTimeout>;
  const track = stream.getVideoTracks()[0]!;
  try {
    await new Promise<void>((resolve, reject) => {
      const failed = () =>
        reject(new Error("The screen could not be read. Try a screenshot file instead."));
      timeout = setTimeout(failed, 8000);
      track.onended = failed;
      video.onerror = failed;
      // A still tab may send only the first frame, before play() resolves.
      video.onloadeddata = () => resolve();
      video.srcObject = stream;
      video.play().catch(failed);
    });
    return imageOf(video, video.videoWidth, video.videoHeight);
  } finally {
    clearTimeout(timeout!);
    track.onended = null;
    video.srcObject = null;
  }
}

export function Feedback(props: {
  selection: Selection;
  close: () => void;
  onCapture: (active: boolean) => void;
  onSent?: (id: string) => void;
  viewIssue?: (id: string) => void;
}) {
  const selection = props.selection;
  const targetDocument = selection.element.ownerDocument;
  const targetWindow = targetDocument.defaultView;
  const element = selection.element;
  const box = element.getBoundingClientRect();
  const isolated = targetDocument !== document;
  const route = isolated
    ? `${targetDocument.location.pathname}?tag=${selection.host.localName}`
    : targetDocument.location.pathname;
  const target = {
    selector: selectorFor(element),
    boundingBox: {
      x: Math.round(box.x),
      y: Math.round(box.y),
      width: Math.round(box.width),
      height: Math.round(box.height),
    },
    route,
    tag: element.localName,
    component: selection.source && [selection.source, selection.part].filter(Boolean).join(" · "),
    state: selection.binding?.state(),
    viewport: {
      width: targetWindow?.innerWidth ?? innerWidth,
      height: targetWindow?.innerHeight ?? innerHeight,
    },
    brand: element.closest("[data-theme]")?.getAttribute("data-theme") ?? undefined,
    mode: element.closest("[data-mode]")?.getAttribute("data-mode") ?? undefined,
  };
  const label =
    element.getAttribute("aria-label") ||
    (element.matches("a,button,h1,h2,h3,h4,label") && element.textContent?.trim().slice(0, 80)) ||
    selection.binding?.name ||
    element.localName;
  const [note, setNote] = createSignal("");
  const [shot, setShot] = createSignal<Shot>();
  const [status, setStatus] = createSignal<Status>();
  const [sending, setSending] = createSignal(false);
  const [sent, setSent] = createSignal(false);
  const [saved, setSaved] = createSignal<string>();
  const [capturing, setCapturing] = createSignal(false);
  const [preparing, setPreparing] = createSignal(false);
  let fileInput!: HTMLInputElement;
  let disposed = false;
  let stream: MediaStream | undefined;
  const release = () => {
    if (stream) {
      for (const track of stream.getTracks()) track.stop();
      stream = undefined;
    }
    if (capturing()) props.onCapture(false);
    setCapturing(false);
  };
  onCleanup(() => {
    disposed = true;
    release();
  });

  function changed() {
    setSent(false);
    setSaved(undefined);
    if (status()?.tone === "sent") setStatus(undefined);
  }

  async function attach(file: File | null | undefined) {
    if (fileInput) fileInput.value = "";
    if (!file || sending() || preparing()) return;
    if (!file.type.startsWith("image/")) {
      setStatus({ tone: "error", text: "Choose an image file." });
      return;
    }
    if (file.size > MAX_SOURCE_BYTES) {
      setStatus({ tone: "error", text: "That image is too large to read." });
      return;
    }
    setPreparing(true);
    try {
      const bitmap = await createImageBitmap(file);
      try {
        setShot(imageOf(bitmap, bitmap.width, bitmap.height));
      } finally {
        bitmap.close();
      }
      changed();
      setStatus({ tone: "info", text: "Screenshot attached. Review it before sending." });
    } catch (error) {
      setStatus({
        tone: "error",
        text: error instanceof Error ? error.message : "That image could not be read.",
      });
    } finally {
      setPreparing(false);
    }
  }

  async function paste(event: ClipboardEvent) {
    const items = event.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (!item.type.startsWith("image/")) continue;
      const file = item.getAsFile();
      if (!file) continue;
      event.preventDefault();
      await attach(file);
      return;
    }
  }

  async function takeScreenshot() {
    const media = navigator.mediaDevices;
    if (!media || typeof media.getDisplayMedia !== "function") {
      setStatus({
        tone: "error",
        text: "This browser cannot capture a screen. Paste or attach an image instead.",
      });
      return;
    }
    const options: CaptureOptions = {
      video: true,
      audio: false,
      preferCurrentTab: true,
      selfBrowserSurface: "include",
      surfaceSwitching: "exclude",
    };
    setPreparing(true);
    try {
      // The chooser can cache the first frame, so paint without the note before requesting it.
      setCapturing(true);
      props.onCapture(true);
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
      if (disposed) return;
      stream = await media.getDisplayMedia(options);
      if (disposed) return;
      setShot(await frameOf(stream));
      changed();
      setStatus({ tone: "info", text: "Review this screenshot before sending." });
    } catch (error) {
      setStatus({
        tone: "error",
        text:
          error instanceof DOMException && error.name === "NotAllowedError"
            ? "Capture cancelled. Paste or attach an image instead."
            : "Could not capture the screen. Paste or attach an image instead.",
      });
    } finally {
      setPreparing(false);
      release();
    }
  }

  async function send() {
    const comment = note().trim();
    if (comment === "") {
      setStatus({ tone: "error", text: "Add a note before sending." });
      return;
    }
    setSending(true);
    try {
      const response = await fetch(ENDPOINT, {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          route,
          annotation: { ...target, comment },
          screenshot: shot(),
        }),
      });
      const body = (await response.json()) as { error?: string; issue?: { id: string } };
      if (response.status !== 201 || !body.issue?.id) {
        setStatus({
          tone: "error",
          text: `${body.error ?? "The issue could not be saved."} Your note is still here.`,
        });
        return;
      }
      setSent(true);
      setSaved(body.issue.id);
      setStatus({ tone: "sent", text: `Saved to inbox as ${body.issue.id}.` });
      props.onSent?.(body.issue.id);
    } catch {
      setStatus({ tone: "error", text: "The issue could not be saved. Your note is still here." });
    } finally {
      setSending(false);
    }
  }

  const hidden = ui({
    position: "absolute",
    width: tokens.spacing[1],
    height: tokens.spacing[1],
    opacity: 0,
    overflow: "hidden",
    pointerEvents: "none",
  });

  return (
    <section
      aria-label="Annotation"
      aria-busy={sending() || preparing()}
      on:paste={(event) => void paste(event)}
      class={cx(
        surface,
        ui({
          position: "fixed",
          top: tokens.spacing[16],
          right: tokens.spacing[4],
          width: rem(22),
          maxWidth: sub(vw(100), tokens.spacing[8]),
          boxSizing: "border-box",
          maxHeight: sub(vh(100), tokens.spacing[24]),
          overflowY: "auto",
          overscrollBehavior: "contain",
          zIndex: tokens.z_index.toast,
          pointerEvents: "auto",
          animationName: "fade-in",
          animationDuration: tokens.motion.duration.fast,
          states: { motionReduce: { animationName: "none" } },
        }),
        capturing() && ui({ visibility: "invisible" }),
      )}
    >
      <div class={spread}>
        <div class={row}>
          <span
            class={cx(icon("message-square", { size: "md" }), ui({ color: tokens.color.primary }))}
          />
          <span class={ui({ textStyle: "heading" })}>Annotate</span>
        </div>
        <button
          type="button"
          class={quiet}
          aria-label="Close annotation"
          title="Close annotation"
          on:click={props.close}
        >
          <span class={icon("close", { size: "sm" })} />
        </button>
      </div>

      <div class={stack}>
        <div class={cx(row, mono)}>
          <span class={icon("square-mouse-pointer", { size: "sm" })} />
          {label}
          <Show when={selection.part}>{(part) => <span>· {part()}</span>}</Show>
        </div>
        <Show when={selection.source}>{(source) => <span class={mono}>{source()}</span>}</Show>
        <span class={caption}>
          {[
            isolated ? "Isolated" : route,
            target.brand,
            target.mode,
            target.state,
            `${target.viewport.width} × ${target.viewport.height}`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </div>

      <label class={stack}>
        <span class={caption}>Note</span>
        <textarea
          aria-label="Note"
          disabled={sending()}
          maxLength={4096}
          ref={(node) => queueMicrotask(() => node.focus({ preventScroll: true }))}
          placeholder="What did you see, and what should change?"
          class={cx(
            field(),
            ui({
              width: "full",
              minHeight: tokens.spacing[20],
              boxSizing: "border-box",
              resize: "vertical",
              textStyle: "body",
            }),
          )}
          value={note()}
          on:input={(event) => {
            setNote(event.currentTarget.value);
            changed();
          }}
        />
      </label>

      <div class={stack}>
        <div class={stack}>
          <span class={caption}>Screenshot</span>
          <div class={row}>
            <button
              type="button"
              class={quiet}
              disabled={
                preparing() ||
                sending() ||
                typeof navigator.mediaDevices?.getDisplayMedia !== "function"
              }
              on:click={() => void takeScreenshot()}
            >
              <span class={icon("monitor", { size: "sm" })} />
              Take screenshot
            </button>
            <button
              type="button"
              class={quiet}
              disabled={preparing() || sending()}
              on:click={() => fileInput.click()}
            >
              <span class={icon("image-plus", { size: "sm" })} />
              Attach
            </button>
          </div>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-label="Attach screenshot file"
          tabIndex={-1}
          class={hidden}
          on:change={(event) => void attach(event.currentTarget.files?.[0])}
        />
        <Show when={shot()} keyed>
          {(image) => (
            <figure
              class={ui({
                margin: 0,
                display: "flex",
                flexDirection: "column",
                gap: tokens.spacing[1],
              })}
            >
              <img
                alt="Attached screenshot preview"
                src={`data:${image.mediaType};base64,${image.data}`}
                class={ui({
                  width: "full",
                  borderRadius: tokens.radius.md,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.neutral[300],
                })}
              />
              <figcaption class={cx(spread, caption)}>
                <span>
                  {image.width} × {image.height} · {Math.max(1, Math.ceil(image.bytes / 1024))} KB
                </span>
                <button
                  type="button"
                  class={quiet}
                  aria-label="Remove screenshot"
                  disabled={sending() || preparing()}
                  title="Remove screenshot"
                  on:click={() => {
                    setShot(undefined);
                    changed();
                    setStatus({ tone: "info", text: "Screenshot removed." });
                  }}
                >
                  <span class={icon("trash", { size: "sm" })} />
                </button>
              </figcaption>
            </figure>
          )}
        </Show>
        <Show when={!shot()}>
          <span class={caption}>You can also paste an image. Review it before sending.</span>
        </Show>
      </div>

      <Show when={status()} keyed>
        {(message) => (
          <p
            role={message.tone === "error" ? "alert" : "status"}
            class={cx(
              caption,
              ui({
                margin: 0,
              }),
              message.tone === "error"
                ? ui({ color: tokens.color.semantic.error })
                : message.tone === "sent" && ui({ color: tokens.color.semantic.success }),
            )}
          >
            {message.text}
          </p>
        )}
      </Show>

      <Show when={saved()}>
        {(id) => (
          <button
            type="button"
            class={cx(button({ tone: "secondary", size: "sm" }), row)}
            on:click={() => props.viewIssue?.(id())}
          >
            <span class={icon("inbox", { size: "sm" })} />
            View issue
          </button>
        )}
      </Show>

      <div class={spread}>
        <span class={caption}>
          {sending() ? "Saving…" : preparing() ? "Preparing…" : "Project inbox"}
        </span>
        <button
          type="button"
          class={cx(button({ tone: "primary", size: "sm" }), row)}
          disabled={sending() || preparing() || sent() || note().trim() === ""}
          on:click={() => void send()}
        >
          <span class={icon("send", { size: "sm" })} />
          Send issue
        </button>
      </div>
    </section>
  );
}
