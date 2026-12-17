export const motionGuide = [
  {
    id: "model",
    title: "Timing comes from the theme",
    text: `Motion is part of the theme, not a number chosen per component. A **duration** sets how long a change takes; an **easing** curve sets its pace. Spin names four durations (\`fast\`, \`base\`, \`slow\`, \`loop\`) and four curves (\`standard\`, \`decelerate\`, \`accelerate\`, \`linear\`), so a button, a panel and a loader share one feel. Change the [theme](/docs/theme/overview) and they move together; [light and dark modes](/docs/theme/modes) do not change them.

For an interactive state change, set \`transitionProperty\`, \`transitionDuration\` and \`transitionTimingFunction\` together. \`transitionProperty: "colors"\` covers color changes; \`"default"\` covers colors, opacity, shadow and transforms. Use motion tokens for the duration and curve:

\`\`\`ts title="src/toggle-button.ts"
import { cx, ui } from "@spinjs/spin";
import { button } from "@<your-design-system>/primitives";
import { tokens } from "@<your-design-system>/tokens";

export function toggleButton(active: boolean) {
  return cx(
    button({ tone: "bare" }),
    ui({
      borderRadius: tokens.radius.md,
      borderWidth: tokens.border.width,
      borderStyle: "solid",
      borderColor: active
        ? tokens.color.primary
        : tokens.color.border_control,
      backgroundColor: active
        ? tokens.color.primary
        : tokens.color.surface_raised,
      color: active
        ? tokens.color.on_primary
        : tokens.color.text,
      paddingInline: tokens.spacing[4],
      paddingBlock: tokens.spacing[2],
      transitionProperty: "colors",
      transitionDuration: tokens.motion.duration.fast,
      transitionTimingFunction: tokens.motion.easing.standard,
    }),
  );
}
\`\`\`

Replace \`@<your-design-system>\` with your design system’s import name. The preview below switches between both states.`,
  },
  {
    id: "animations",
    title: "Animate with named keyframes",
    text: `Use \`animate()\` from \`@spinjs/spin\` when an element enters or loops. It fills in the \`animation\` shorthand from a named keyframe and motion tokens:

\`\`\`ts title="src/entrance.ts"
import { animate, ui } from "@spinjs/spin";
import { tokens } from "@<your-design-system>/tokens";

export const entrance = ui({
  animation: animate(
    "slide-up",
    tokens.motion.duration.base,
    tokens.motion.easing.decelerate,
    1,
  ),
});
\`\`\`

The fourth argument is the iteration count. It defaults to \`"infinite"\` for loaders and pulses; pass \`1\` for an entrance that runs once. Use \`motion.duration.loop\` for repeating motion and \`fast\`, \`base\` or \`slow\` for one-shot changes.

The animation names available to app styles are \`fade-in\`, \`slide-up\`, \`ping\`, \`pulse\` and \`spin\`. A keyframe block is emitted only when a style uses its name. The preview below replays each name on selection. [Token Reference](/docs/theme/reference) lists every motion token.`,
  },
  {
    id: "reduced-motion",
    title: "Respect reduced motion preferences",
    text: `When the reader’s system asks for reduced motion, the generated stylesheet’s motion floor shortens transition and animation durations to 0.01ms, limits animations to one iteration and turns off smooth scrolling. The floor applies to the document rather than to each component, so component styles do not need a second media query. The preview above follows this rule.

If shortening an animation is not enough, the \`motionReduce\` state changes a style only under \`prefers-reduced-motion: reduce\`. This removes an attention pulse entirely while leaving ordinary transitions alone:

\`\`\`ts title="src/attention.ts"
import { animate, ui } from "@spinjs/spin";
import { tokens } from "@<your-design-system>/tokens";

export const attention = ui({
  animation: animate(
    "pulse",
    tokens.motion.duration.loop,
    tokens.motion.easing.standard,
  ),
  states: {
    motionReduce: { animationName: "none" },
  },
});
\`\`\`

[Theme validation](/docs/theme/validation) keeps \`motion.duration.loop\` at 250ms or slower—or the slowest transition when a theme declares no loop step—so repeating motion does not strobe. One-shot transitions are not held to that floor.

Tune durations and easing in [your project’s Studio](/docs/getting-started/design-systems#open-your-project-in-studio) or in \`spin/<brand>/tokens.json\`. The [Utility Catalog](/docs/utilities/catalog) lists the motion properties.`,
  },
];
