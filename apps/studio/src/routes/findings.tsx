/**
 * Findings — what the lints say about the project's own source.
 *
 * The studio is pointed at a project, and this page is the project's
 * SOURCE: the files the lints read, and the findings they have about them.
 *
 * The findings are grouped by the rule that said them, because a rule is
 * what groups them: the same rule firing in five files is one problem with
 * five instances, and one kind of edit to apply. A file says where the
 * mess is; a rule says what is wrong, and that is the first question.
 *
 * A fix is applied on demand, and it is applied to the FILE: the daemon
 * owns the project's files, it reads the file again before it writes, and
 * the page reads the lints again afterwards. So a finding that is gone is
 * gone because the code changed — the class was dropped from the file, and
 * the file no longer says what it said.
 */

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
import { tokens } from "@spinjs/theme/tokens";

export default function FindingsPage() {
  const [report, { refetch: refetchReport }] = createResource(loadFindings);
  /** What the page last did about a file. */
  const [notice, setNotice] = createSignal<string | null>(null);
  /** Whether something is being written. */
  const [busy, setBusy] = createSignal(false);

  /**
   * Applies one finding's edit.
   *
   * The fix lands in the file; the page then reads the lints again, so
   * what the reader sees is the code as it now stands and not a list with
   * one row taken out of it.
   */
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
        <div
          role="status"
          class={ui({
            borderRadius: tokens.radius.md,
            borderWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            backgroundColor: tokens.color.surface_raised,
            paddingInline: tokens.spacing[3],
            paddingBlock: tokens.spacing[2],
            textStyle: "body",
          })}
        >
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
        <Frame
          class={ui({
            display: "flex",
            flexDirection: "column",
            gap: tokens.spacing[1],
            padding: tokens.spacing[3],
          })}
        >
          <div
            class={ui({
              display: "flex",
              alignItems: "center",
              justifyContent: "between",
              gap: tokens.spacing[4],
            })}
          >
            <span class={ui({ textStyle: "caption-emphasized", color: tokens.color.text_muted })}>
              Theme checks
            </span>
            <Badge tone={themeChecks().length === 0 ? "primary" : "warning"}>
              {themeChecks().length === 0 ? "ok" : `${themeChecks().length} issues`}
            </Badge>
          </div>
          <p class={ui({ textStyle: "body" })}>{activeName()}</p>
        </Frame>
        <Frame
          class={ui({
            display: "flex",
            flexDirection: "column",
            gap: tokens.spacing[1],
            padding: tokens.spacing[3],
          })}
        >
          <div
            class={ui({
              display: "flex",
              alignItems: "center",
              justifyContent: "between",
              gap: tokens.spacing[4],
            })}
          >
            <span class={ui({ textStyle: "caption-emphasized", color: tokens.color.text_muted })}>
              Source lints
            </span>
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
              <div class={ui({ color: tokens.color.text_muted })}>reading the source…</div>
            </Match>
            <Match when={report.error !== undefined}>
              <div class={ui({ color: tokens.color.text_muted })}>
                The findings could not be read. Is the API running?
              </div>
            </Match>
            <Match when={findings().length === 0}>
              <div class={ui({ color: tokens.color.text_muted })}>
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
            <div class={ui({ color: tokens.color.text_muted })}>
              {report()?.unreadable.join(", ")} could not be read.
            </div>
          </Show>
        </Frame>
      </Section>

    </ConcernPage>
  );
}
