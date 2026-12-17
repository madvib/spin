import { createSignal, onCleanup, onMount, Show } from "solid-js";
import { ui } from "@spinjs/spin";
import { tokens } from "studio-ui/tokens";

interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function Thread(props: { target: Element; lost?: () => void }) {
  const [box, setBox] = createSignal<Bounds>();
  onMount(() => {
    const node = props.target;
    let frame = 0;
    const update = () => {
      frame = 0;
      if (!node.isConnected) {
        setBox(undefined);
        return props.lost?.();
      }
      setBox(node.getBoundingClientRect());
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(node);
    const changes = new MutationObserver(schedule);
    changes.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("scroll", schedule, true);
    window.addEventListener("resize", schedule);
    schedule();
    onCleanup(() => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      changes.disconnect();
      window.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
    });
  });
  return (
    <svg
      aria-hidden="true"
      class={ui({
        position: "fixed",
        inset: 0,
        width: "full",
        height: "full",
        color: tokens.color.primary,
        pointerEvents: "none",
      })}
    >
      <Show when={box()}>
        {(bounds) => (
          <rect
            x={bounds().x}
            y={bounds().y}
            width={bounds().width}
            height={bounds().height}
            rx="7"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          />
        )}
      </Show>
    </svg>
  );
}
