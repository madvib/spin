// Layout and type are ui() objects over spacing/type tokens; stat and card are generated primitives.
// The same markup restyles with every design language, palette, and mode.
import { ui } from "@spinjs/runtime";
import { tokens } from "minimal-ui/tokens";
import { badge, card, stat } from "minimal-ui/primitives";

export function StatsSubject() {
  return (
    <section className={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[6] })}>
      <div
        className={ui({
          display: "flex",
          flexWrap: "wrap",
          alignItems: "start",
          gap: tokens.spacing[6],
        })}
      >
        <div className={stat().root}>
          <div className={stat().title}>Active users</div>
          <div className={stat().value}>12,480</div>
          <div className={stat({ tone: "success" }).delta}>+8.2%</div>
          <div className={stat().desc}>vs last week</div>
        </div>
        <div className={stat().root}>
          <div className={stat().title}>p95 latency</div>
          <div className={stat().value}>214 ms</div>
          <div className={stat({ tone: "success" }).delta}>-18 ms</div>
          <div className={stat().desc}>vs previous 7 days</div>
        </div>
      </div>
      <article className={card({ width: "narrow" }).root}>
        <div className={card().header}>
          <div>
            <h3 className={card().title}>Release health</h3>
            <p className={card().description}>Rolling 24 hours</p>
          </div>
          <div className={card().action}>
            <badge className={badge({ tone: "success" })}>Healthy</badge>
          </div>
        </div>
        <div className={card().content}>
          <div className={stat().root}>
            <div className={stat().title}>Error rate</div>
            <div className={stat().value}>0.42%</div>
            <div className={stat({ tone: "success" }).delta}>-0.11%</div>
            <div className={stat().desc}>vs previous 24 hours</div>
          </div>
        </div>
      </article>
    </section>
  );
}
