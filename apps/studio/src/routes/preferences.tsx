import { createMemo, For } from "solid-js";
import AgentSkillsSection from "../components/AgentSkillsSection.tsx";
import { ConcernPage, Frame, Section } from "../components/Concern.tsx";
import { FabCornerPicker } from "../components/Settings.tsx";
import { fabCorner } from "../lib/overlay-sync.ts";
import { project, registry } from "../lib/store.ts";
import { paletteChips } from "../lib/overview.ts";
import studioTheme from "../../theme.json" with { type: "json" };
import { ui, v } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";

const FIELD_CLASS = ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] });
const LABEL_CLASS = ui({ textStyle: "caption", color: tokens.color.text_muted });
const ELLIPSIS_CLASS = ui({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" });
const CHIP_FIGURE_CLASS = ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[2],
  width: tokens.spacing[20],
});
const CHIP_SWATCH_CLASS = ui({
  display: "block",
  height: tokens.spacing[10],
  width: "full",
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: v("--chip-background", "transparent"),
});
export default function PreferencesPage() {
  const studioChips = createMemo(() => paletteChips(JSON.stringify(studioTheme), "light"));
  const themeCounts = createMemo(() => {
    const themes = registry() ?? [];
    return {
      project: themes.filter((t) => t.file !== null).length,
      builtIns: themes.filter((t) => t.file === null).length,
    };
  });

  return (
    <ConcernPage title="Preferences" note="Project configuration and studio behavior settings.">
      <Section
        title="Project"
        fact={project()?.wired ? "wired" : "unwired"}
        note="The project directory and build configuration the studio is connected to."
      >
        <Frame>
          <div
            class={ui({ display: "grid", gap: tokens.spacing[3], gridTemplateColumns: { sm: 2 } })}
          >
            <div class={FIELD_CLASS}>
              <span class={LABEL_CLASS}>Root</span>
              <code
                class={ELLIPSIS_CLASS}
              >
                {project()?.root ?? "—"}
              </code>
            </div>
            <div class={FIELD_CLASS}>
              <span class={LABEL_CLASS}>Preset status</span>
              <code
                class={ELLIPSIS_CLASS}
              >
                {project()?.wired ? "spin wired" : "not wired"}
              </code>
            </div>
            <div class={FIELD_CLASS}>
              <span class={LABEL_CLASS}>Themes</span>
              <span class={ui({ textStyle: "body" })}>
                {themeCounts().project} project
                {" · "}
                {themeCounts().builtIns} built-ins
              </span>
            </div>
            <div class={FIELD_CLASS}>
              <span class={LABEL_CLASS}>Themes directory</span>
              <code
                class={ELLIPSIS_CLASS}
              >
                {project()?.spin ? "spin/" : "not initialized"}
              </code>
            </div>
          </div>
        </Frame>
      </Section>

      <Section
        title="Studio launcher position"
        fact={fabCorner()}
        note="Corner where the floating Studio pill sits on your app. You can also drag the pill directly to any corner."
      >
        <Frame>
          <FabCornerPicker />
        </Frame>
      </Section>

      <AgentSkillsSection />

      <Section
        title="The studio's own theme"
        fact={`${studioChips().length} roles`}
        note="The top bar and studio chrome wear this theme and never the project's, so editing a theme cannot restyle the tool you are editing it with."
      >
        <Frame>
          <div class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[3] })}>
            <For each={studioChips()}>
              {(chip) => (
                <figure class={CHIP_FIGURE_CLASS}>
                  <span
                    class={CHIP_SWATCH_CLASS}
                    style={{ "--chip-background": chip.value }}
                    aria-hidden="true"
                  />
                  <figcaption
                    class={ui({
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    })}
                  >
                    {chip.label}
                  </figcaption>
                  <code
                    class={ui({
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    })}
                  >
                    {chip.value}
                  </code>
                </figure>
              )}
            </For>
          </div>
        </Frame>
      </Section>
    </ConcernPage>
  );
}
