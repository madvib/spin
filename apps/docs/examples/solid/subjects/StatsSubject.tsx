// Layout and type are ui() objects over spacing/type tokens; stat and card are generated primitives.
// The same markup restyles with every design language, palette, and mode.
import { ui } from "@spinjs/runtime";
import { tokens } from "minimal-ui/tokens";
import { badge, card, stat } from "minimal-ui/primitives";

export function StatsSubject() {
  return (
    <section class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[6] })}>
      <div
        class={ui({
          display: "flex",
          flexWrap: "wrap",
          alignItems: "start",
          gap: tokens.spacing[6],
        })}
      >
        <div class={stat().root}>
          <div class={stat().title}>Active users</div>
          <div class={stat().value}>12,480</div>
          <div class={stat({ tone: "success" }).delta}>+8.2%</div>
          <div class={stat().desc}>vs last week</div>
        </div>
        <div class={stat().root}>
          <div class={stat().title}>p95 latency</div>
          <div class={stat().value}>214 ms</div>
          <div class={stat({ tone: "success" }).delta}>-18 ms</div>
          <div class={stat().desc}>vs previous 7 days</div>
        </div>
      </div>
      <article class={card({ width: "narrow" }).root}>
        <div class={card().header}>
          <div>
            <h3 class={card().title}>Release health</h3>
            <p class={card().description}>Rolling 24 hours</p>
          </div>
          <div class={card().action}>
            <badge class={badge({ tone: "success" })}>Healthy</badge>
          </div>
        </div>
        <div class={card().content}>
          <div class={stat().root}>
            <div class={stat().title}>Error rate</div>
            <div class={stat().value}>0.42%</div>
            <div class={stat({ tone: "success" }).delta}>-0.11%</div>
            <div class={stat().desc}>vs previous 24 hours</div>
          </div>
        </div>
      </article>
    </section>
  );
}
