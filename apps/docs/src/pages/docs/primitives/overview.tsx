import { For, Show, type JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { ui } from "@spinjs/spinnaret/runtime";
import { button, card, field } from "minimal-ui/primitives";
import { primitiveGuide } from "./primitive-guide.ts";
import { TYPED_PRIMITIVE_COUNT } from "../../../shell/nav.ts";

function Showtime(): JSX.Element {
  const frame = card({ padding: "compact" });

  return (
    <form class={frame.root}>
      <label>
        <span class={frame.title}>Showtime</span>
        <select name="showtime" class={field()}>
          <option>6:00 pm</option>
          <option>8:00 pm</option>
          <option>10:00 pm</option>
        </select>
      </label>
      <div class={frame.footer}>
        <button type="reset" class={button({ tone: "secondary" })}>
          Reset
        </button>
      </div>
    </form>
  );
}

export default function PrimitivesOverview(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Primitives"
        lede={`How ${TYPED_PRIMITIVE_COUNT} typed primitives style native HTML elements.`}
      />
      <For each={primitiveGuide}>
        {(step) => (
          <Section id={step.id} title={step.title}>
            <Markdown text={step.text} />
            <Show when={step.id === "model"}>
              <Showtime />
            </Show>
          </Section>
        )}
      </For>
    </main>
  );
}
