
import { createMemo, createResource, createSignal, Match, Show, Switch } from "solid-js";
import { Badge, ConcernPage, Frame, Section } from "../components/Concern.tsx";
import { PolicyCard } from "../components/PolicyCard.tsx";
import { FindingGroups } from "../components/Findings.tsx";
import { checks } from "../lib/floors.ts";
import { activeName, themeText } from "../lib/store.ts";
import {
  type Finding,
  fixFinding,
  loadFindings,
} from "../lib/findings.ts";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";

const NOTICE_CLASS = ui({
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
  paddingInline: tokens.spacing[3],
  paddingBlock: tokens.spacing[2],
  textStyle: "body",
});
const SUMMARY_FRAME_CLASS = ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[1],
  padding: tokens.spacing[3],
});
const SUMMARY_HEAD_CLASS = ui({
  display: "flex",
  alignItems: "center",
  justifyContent: "between",
  gap: tokens.spacing[4],
});
const SUMMARY_LABEL_CLASS = ui({ textStyle: "caption-emphasized", color: tokens.color.text_muted });
const MUTED_CLASS = ui({ color: tokens.color.text_muted });

export default function FindingsPage() {
  const [report, { refetch: refetchReport }] = createResource(loadFindings);
  const [notice, setNotice] = createSignal<string | null>(null);
  const [busy, setBusy] = createSignal(false);

  async function fix(finding: Finding): Promise<void> {
    setBusy(true);
    try {
      const outcome = await fixFinding(finding);
      if (!outcome.applied) {
        setNotice(outcome.error ?? "The fix did not land.");
        return;
      }
      setNotice(`${finding.remedy ?? "Fixed"} — ${finding.file}`);
      refetchReport();
    } finally {
      setBusy(false);
    }
  }

  const findings = () => report()?.groups ?? [];
  const themeChecks = createMemo(() => checks(themeText()));

  return (
    <ConcernPage
      title="Diagnostics"
      note="Theme contract checks and static source-code lints for this project."
    >
      <Show when={notice() !== null}>
        <div role="status" class={NOTICE_CLASS}>
          {notice()}
        </div>
      </Show>

      <div
        class={ui({
          display: "grid",
          gap: tokens.spacing[3],
          gridTemplateColumns: { sm: 2 },
        })}
      >
        <Frame class={SUMMARY_FRAME_CLASS}>
          <div class={SUMMARY_HEAD_CLASS}>
            <span class={SUMMARY_LABEL_CLASS}>Theme checks</span>
            <Badge tone={themeChecks().length === 0 ? "primary" : "warning"}>
              {themeChecks().length === 0 ? "ok" : `${themeChecks().length} issues`}
            </Badge>
          </div>
          <p class={ui({ textStyle: "body" })}>{activeName()}</p>
        </Frame>
        <Frame class={SUMMARY_FRAME_CLASS}>
          <div class={SUMMARY_HEAD_CLASS}>
            <span class={SUMMARY_LABEL_CLASS}>Source lints</span>
            <Badge tone={findings().length === 0 ? "primary" : "warning"}>
              {findings().length === 0
                ? "clean"
                : `${findings().length} ${findings().length === 1 ? "rule" : "rules"}`}
            </Badge>
          </div>
          <p class={ui({ textStyle: "body" })}>{report()?.files ?? 0} files scanned</p>
        </Frame>
      </div>

      <PolicyCard compact />

      <Section
        title="The lints"
        fact={`${report()?.files ?? 0} files`}
        note="Invalid or conflicting utility classes detected across project source files."
      >
        <Frame class={ui({ padding: tokens.spacing[4] })}>
          <Switch>
            <Match when={report() === undefined}>
              <div class={MUTED_CLASS}>reading the source…</div>
            </Match>
            <Match when={report.error !== undefined}>
              <div class={MUTED_CLASS}>The findings could not be read. Is the API running?</div>
            </Match>
            <Match when={findings().length === 0}>
              <div class={MUTED_CLASS}>
                Nothing to report: every class in the project's source is one the theme can produce,
                and no class fights a decision the theme has already made.
              </div>
            </Match>
            <Match when={findings().length > 0}>
              <FindingGroups
                groups={findings()}
                busy={busy()}
                onFix={(finding) => void fix(finding)}
              />
            </Match>
          </Switch>
          <Show when={(report()?.unreadable.length ?? 0) > 0}>
            <div class={MUTED_CLASS}>{report()?.unreadable.join(", ")} could not be read.</div>
          </Show>
        </Frame>
      </Section>

    </ConcernPage>
  );
}
