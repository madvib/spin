import { ui } from "@spinjs/runtime";
import { tokens } from "playground-ui/tokens";

const METRICS = [
  ["Deploys this week", "18"],
  ["Median roll-out", "4m 12s"],
  ["Failed releases", "0"],
] as const;

const SWATCHES = [
  ["primary", tokens.color.primary],
  ["accent", tokens.color.accent],
  ["success", tokens.color.success],
  ["warning", tokens.color.warning],
  ["danger", tokens.color.danger],
] as const;

export default function App() {
  return (
    <section
      class={ui({
        display: "flex",
        flexDirection: "column",
        gap: tokens.spacing[4],
        padding: tokens.spacing[6],
        backgroundColor: tokens.color.surface_raised,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        borderRadius: tokens.radius.lg,
        boxShadow: tokens.shadow.sm,
        states: { hover: { borderColor: tokens.color.border_strong } },
      })}
    >
      <span class={ui({ textStyle: "overline", color: tokens.color.text_muted })}>
        Tokens, not classes
      </span>
      <h2 class={ui({ textStyle: "heading", margin: 0 })}>One card, styled entirely from the theme</h2>
      <p class={ui({ textStyle: "body", color: tokens.color.text_muted, margin: 0 })}>
        Everything below — type ramp, spacing scale, radii, shadows, ink — is spent from tokens
        through ui(). Switch the theme above and the same code re-skins.
      </p>
      <div class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[8] })}>
        {METRICS.map(([label, value]) => (
          <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
            <span class={ui({ textStyle: "display" })}>{value}</span>
            <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>{label}</span>
          </div>
        ))}
      </div>
      <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
        <div
          class={ui({
            height: tokens.spacing[2],
            backgroundColor: tokens.color.surface,
            borderRadius: tokens.radius.full,
            overflow: "hidden",
          })}
        >
          <div
            class={ui({
              height: "100%",
              width: "68%",
              backgroundColor: tokens.color.primary,
              borderRadius: tokens.radius.full,
            })}
          />
        </div>
        <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
          Roll-out progress
        </span>
      </div>
      <div class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[4] })}>
        {SWATCHES.map(([name, token]) => (
          <div
            class={ui({
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: tokens.spacing[1],
            })}
          >
            <span
              class={ui({
                width: tokens.spacing[8],
                height: tokens.spacing[8],
                borderRadius: tokens.radius.md,
                backgroundColor: token,
              })}
            />
            <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>{name}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
