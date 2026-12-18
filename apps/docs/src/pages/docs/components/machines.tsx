import { createSignal, onCleanup, type JSX } from "solid-js";
import { computed, effect } from "@spinjs/spin";
import { interpret } from "@spinjs/spin/machines";
import { selectMachine } from "@spinjs/spin/machines";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import machinesMd from "../../../content/machines.md?raw";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button, card } from "minimal-ui/primitives";

function SelectDemo(): JSX.Element {
  const picker = interpret(selectMachine({
    items: [
      { value: "18:00", label: "6:00 pm" },
      { value: "20:00", label: "8:00 pm" },
    ],
    value: ["18:00"],
    loopFocus: true,
  }));
  const snapshot = computed(() => {
    const { value, context } = picker.state;
    return {
      phase: value,
      highlighted: context.highlightedValue === null ? "None" : context.labels[context.highlightedValue],
      selected: context.labels[context.value[0]!],
    };
  });
  const [view, setView] = createSignal(snapshot());
  const stopWatching = effect(() => { setView(snapshot()); });
  onCleanup(() => {
    stopWatching();
    picker.stop();
  });
  const open = () => view().phase === "open";
  const choose = () => {
    const value = picker.state.context.highlightedValue;
    if (value !== null) picker.send({ type: "ITEM.CLICK", value });
  };
  const frame = card({ width: "wide" });
  const row = ui({ display: "flex", justifyContent: "between", gap: tokens.spacing[3] });
  const control = button({ tone: "secondary", size: "sm" });
  return (
    <div class={frame.root} role="group" aria-label="Select machine">
      <div class={row}>State <output aria-label="State">{view().phase}</output></div>
      <div class={row}>Highlighted <output aria-label="Highlighted">{view().highlighted}</output></div>
      <div class={row}>Selected <output aria-label="Selected">{view().selected}</output></div>
      <div class={frame.footer}>
        <button type="button" class={control} disabled={open()} onClick={() => picker.send({ type: "OPEN" })}>
          Open
        </button>
        <button type="button" class={control} disabled={!open()} onClick={() => picker.send({ type: "CONTENT.ARROW_DOWN" })}>
          Next option
        </button>
        <button type="button" class={control} disabled={!open()} onClick={() => picker.send({ type: "LAYER.ESCAPE" })}>
          Escape
        </button>
        <button type="button" class={control} disabled={!open()} onClick={choose}>
          Enter
        </button>
      </div>
    </div>
  );
}

export default function AuthoringMachines(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="State machines & runtime"
        lede="How a component turns input into state changes, DOM updates and events your app can use."
      />
      <Markdown text={machinesMd} />
      <Section id="demo" title="Inspect the running machine">
        <p class={ui({ maxWidth: tokens.prose.measure, marginBottom: tokens.spacing[4] })}>
          These buttons send events directly to Select’s machine. Choose Open, Next option and Escape.
          Repeat with Enter instead of Escape and compare the selected time. Next option wraps around
          because this instance enables <code>loopFocus</code>.
        </p>
        <SelectDemo />
      </Section>
    </main>
  );
}
