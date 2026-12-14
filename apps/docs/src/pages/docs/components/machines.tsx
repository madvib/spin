/**
 * State machines and runtime: build custom behavior when the browser does not own it.
 */
import { createSignal } from "solid-js";
import type { JSX } from "solid-js";
import { computed, effect, signal } from "@spinjs/runtime/runtime";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import machinesMd from "../../../content/machines.md?raw";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";

function SignalDemo(): JSX.Element {
  const count = signal(0);
  const doubled = computed(() => count() * 2);
  const [log, setLog] = createSignal<readonly string[]>([]);
  const [shown, setShown] = createSignal(0);
  effect(() => {
    setLog((previous) => [`count: ${count()}, doubled: ${doubled()}`, ...previous].slice(0, 4));
    setShown(count());
  });
  return (
    <div
      class={ui({
        display: "grid",
        gap: tokens.spacing[4],
        borderRadius: tokens.radius.lg,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        backgroundColor: tokens.color.surface_raised,
        padding: tokens.spacing[4],
        gridTemplateColumns: { md: 2 },
      })}
    >
      <div>
        <p class={ui({ textStyle: "body" })}>
          Count: <code class={ui({ textStyle: "code" })}>{shown()}</code> · Doubled: <code class={ui({ textStyle: "code" })}>{shown() * 2}</code>
        </p>
        <div
          class={ui({
            marginTop: tokens.spacing[3],
            display: "flex",
            flexWrap: "wrap",
            gap: tokens.spacing[2],
          })}
        >
          <button
            type="button"
            class={button({ tone: "secondary", size: "sm" })}
            onClick={() => count(count() + 1)}
          >
            count(count() + 1)
          </button>
          <button
            type="button"
            class={button({ tone: "secondary", size: "sm" })}
            onClick={() => count(0)}
          >
            count(0)
          </button>
        </div>
      </div>
      <div>
        <p class={ui({ textTransform: "uppercase", color: tokens.color.text_muted })}>
          Effect log (newest first)
        </p>
        <ul class={ui({ listStyleType: "none", margin: 0, padding: 0 })}>
          {log().map((entry) => (
            <li>
              <code class={ui({ textStyle: "code" })}>{entry}</code>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function AuthoringMachines(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="State machines & runtime"
        lede="Build custom behavior when the browser does not own the state."
      />
      <Markdown text={machinesMd} />
      <Section id="demo" title="Signals, live">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The counter runs on the runtime's own <code class={ui({ textStyle: "code" })}>signal</code>, <code class={ui({ textStyle: "code" })}>computed</code>, and{" "}
          <code class={ui({ textStyle: "code" })}>effect</code> primitives.
        </p>
        <div class={ui({ marginTop: tokens.spacing[3] })}>
          <SignalDemo />
        </div>
      </Section>
    </main>
  );
}
