/**
 * What is Spin: the overview and entry point into `/docs/*`.
 */
import { A } from "@solidjs/router";
import { For } from "solid-js";
import type { JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { PlaygroundEmbed } from "@docs/ui/playground-embed.tsx";
import startMd from "../../../content/start.md?raw";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";

const NEXT: readonly {
  readonly title: string;
  readonly href: string;
  readonly blurb: string;
}[] = [
  {
    title: "Quickstart",
    href: "/docs/getting-started/quickstart",
    blurb: "Add Spin to any app and build a form.",
  },
  {
    title: "Design systems",
    href: "/docs/getting-started/design-systems",
    blurb: "Create a theme and share it between projects.",
  },
  {
    title: "How Spin Works",
    href: "/docs/getting-started/architecture",
    blurb: "Learn how themes, styles, and components fit together.",
  },
  {
    title: "Studio",
    href: "/studio",
    blurb: "Change colors, fonts, and spacing in the visual editor.",
  },
  {
    title: "Adopting Spin",
    href: "/docs/getting-started/paths",
    blurb: "Add Spin gradually to an existing app.",
  },
  {
    title: "Bundler Setup",
    href: "/docs/getting-started/install",
    blurb: "Configure Vite, webpack, Rollup, or another bundler.",
  },
];

export default function GettingStartedOverview(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="What is Spin?"
        lede="Design systems and component libraries for any framework — with a visual editor and agent tooling built in."
        playgroundExample="elements-form"
      />
      <Markdown text={startMd} />

      <Section id="live-preview" title="Interactive preview">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Switch themes and light or dark mode in the top bar to see how semantic HTML and Spin
          elements adapt live, or open the example in the full Playground.
        </p>
        <div class={ui({ marginTop: tokens.spacing[3] })}>
          <PlaygroundEmbed exampleId="elements-form" compact />
        </div>
      </Section>

      <Section id="next-steps" title="Explore Getting Started">
        <div
          class={ui({
            marginTop: tokens.spacing[2],
            display: "grid",
            gap: tokens.spacing[3],
            gridTemplateColumns: { sm: 2 },
          })}
        >
          <For each={NEXT}>
            {(item) => (
              <A
                href={item.href}
                class={ui({
                  display: "flex",
                  flexDirection: "column",
                  gap: tokens.spacing[1],
                  borderRadius: tokens.radius.lg,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface,
                  padding: tokens.spacing[4],
                  textDecorationLine: "none",
                  transitionProperty: "colors",
                  transitionDuration: tokens.motion.duration.fast,
                  states: {
                    hover: {
                      borderColor: tokens.color.border_strong,
                      backgroundColor: tokens.color.surface_raised,
                    },
                  },
                })}
              >
                <div class={ui({ textStyle: "body-emphasized" })}>{item.title}</div>
                <small class={ui({ textStyle: "caption" })}>{item.blurb}</small>
              </A>
            )}
          </For>
        </div>
      </Section>
    </main>
  );
}
