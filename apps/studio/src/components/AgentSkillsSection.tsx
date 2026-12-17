import { createResource, createSignal, For, Show } from "solid-js";
import { Badge, Frame, Section } from "./Concern.tsx";
import StudioSelect, { type StudioSelectItem } from "./StudioSelect.tsx";
import { spinClient } from "../lib/client.ts";
import { project } from "../lib/store.ts";
import { rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { button } from "studio-ui/primitives";

const CUSTOM_DIR = "__custom__";
const SKILL_DIR_ITEMS: readonly StudioSelectItem[] = [
  { value: ".agents/skills", label: ".agents/skills" },
  { value: ".claude/skills", label: ".claude/skills" },
  { value: ".cursor/skills", label: ".cursor/skills" },
  { value: CUSTOM_DIR, label: "Custom path…" },
];
const fieldClass = ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[1],
  minWidth: rem(14),
});
const captionClass = ui({ textStyle: "caption", color: tokens.color.text_muted });

export default function AgentSkillsSection() {
  const [skillDirChoice, setSkillDirChoice] = createSignal<string>(".agents/skills");
  const [customSkillDir, setCustomSkillDir] = createSignal<string>("");
  const [includeBrandSkill, setIncludeBrandSkill] = createSignal<boolean>(true);
  const [skillMessage, setSkillMessage] = createSignal<string | null>(null);
  const [skillError, setSkillError] = createSignal(false);
  const [installingSkills, setInstallingSkills] = createSignal<boolean>(false);

  const effectiveSkillDir = () =>
    skillDirChoice() === CUSTOM_DIR ? customSkillDir().trim() : skillDirChoice();

  const [skillStatus, { refetch: refetchSkillStatus }] = createResource(
    () => project()?.root,
    async (root) => {
      if (!root) return null;
      const client = await spinClient();
      return await client.project.skills.status({ root });
    },
  );

  async function handleInstallSkills() {
    const root = project()?.root;
    const dir = effectiveSkillDir();
    if (!root || !dir) return;
    setInstallingSkills(true);
    setSkillMessage(null);
    setSkillError(false);
    try {
      const client = await spinClient();
      const res = await client.project.skills.install({
        root,
        skillDir: dir,
        general: true,
        brandSkill: includeBrandSkill(),
      });
      if (res.error !== null) {
        setSkillError(true);
        setSkillMessage(res.error);
      } else if (res.written.length === 0) {
        setSkillMessage("Spin skill is current.");
        try {
          await refetchSkillStatus();
        } catch {
          // Status refresh is advisory; the install result above stands.
        }
      } else {
        setSkillMessage(`Installed: ${res.written.join(", ")}`);
        try {
          await refetchSkillStatus();
        } catch {
          setSkillMessage(
            `Installed: ${res.written.join(", ")}. Could not refresh the skill status.`,
          );
        }
      }
    } catch {
      setSkillError(true);
      setSkillMessage("Could not install skills. Check the connection and try again.");
    } finally {
      setInstallingSkills(false);
    }
  }

  return (
    <Section
      title="Agent Skills"
      fact={
        skillStatus()?.dirs.some((d) => d.state === "current")
          ? "current"
          : skillStatus()?.dirs.some((d) => d.state !== "missing")
            ? "check status"
            : "not installed"
      }
      note="Generate or refresh the Spin authoring skill and optionally a project-specific <brand>-brand skill in your chosen agent folder."
    >
      <Frame>
        <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
          <div
            class={ui({
              display: "flex",
              flexWrap: "wrap",
              alignItems: "end",
              gap: tokens.spacing[4],
            })}
          >
            <div class={fieldClass}>
              <span class={captionClass}>Target directory</span>
              <StudioSelect
                items={SKILL_DIR_ITEMS}
                value={skillDirChoice()}
                onPick={setSkillDirChoice}
                label="Target skill directory"
              />
            </div>

            <Show when={skillDirChoice() === CUSTOM_DIR}>
              <label class={fieldClass}>
                <span class={captionClass}>Custom relative path</span>
                <input
                  type="text"
                  placeholder=".windsurf/skills"
                  value={customSkillDir()}
                  onInput={(e) => setCustomSkillDir(e.currentTarget.value)}
                />
              </label>
            </Show>

            <button
              type="button"
              class={button({ tone: "primary" })}
              disabled={installingSkills() || !effectiveSkillDir()}
              onClick={() => void handleInstallSkills()}
            >
              {installingSkills() ? "Installing…" : "Install / Regenerate"}
            </button>
          </div>

          <label class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
            <input
              type="checkbox"
              class={ui({ height: tokens.spacing[4], width: tokens.spacing[4], flexShrink: 0 })}
              checked={includeBrandSkill()}
              onChange={(e) => setIncludeBrandSkill(e.currentTarget.checked)}
            />
            <span>
              Generate project &lt;brand&gt;-brand skill from brand.json, shortcuts, and components
            </span>
          </label>

          <Show when={skillMessage() !== null}>
            <p
              role={skillError() ? "alert" : "status"}
              class={ui({ color: tokens.color.text_muted })}
            >
              {skillMessage()}
            </p>
          </Show>

          <Show when={skillStatus()}>
            {(status) => (
              <div class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[2] })}>
                <For each={status().dirs}>
                  {(entry) => (
                    <Badge
                      tone={
                        entry.state === "current"
                          ? "primary"
                          : entry.state === "missing"
                            ? "info"
                            : entry.state === "update-available"
                              ? "warning"
                              : "error"
                      }
                    >
                      {entry.dir}
                      {entry.state === "missing"
                        ? " · not installed"
                        : ` · ${entry.state.replaceAll("-", " ")} · ${entry.availableVersion}`}
                      {entry.brandSkill ? ` · ${entry.brandSkill}` : ""}
                    </Badge>
                  )}
                </For>
              </div>
            )}
          </Show>
        </div>
      </Frame>
    </Section>
  );
}
