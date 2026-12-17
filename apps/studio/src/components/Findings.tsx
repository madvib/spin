/**
 * The findings, as the studio draws them: grouped by rule, each finding
 * with its remedy or the lack of one. This file only draws what the
 * lints and the service say.
 */

import { For, Show } from "solid-js";
import { Marker } from "./Concern.tsx";
import { SpinFile } from "./SpinFile.tsx";
import type { Finding, RuleGroup } from "../lib/findings.ts";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { button } from "studio-ui/primitives";

/** The findings, grouped by the rule that said them. */
export function FindingGroups(props: {
  groups: readonly RuleGroup[];
  /** Applies one finding's edit. */
  onFix: (finding: Finding) => void;
  /** Whether a fix is in flight. */
  busy: boolean;
}) {
  return (
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[8] })}>
      <For each={props.groups}>
        {(group) => (
          <section
            class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}
            aria-label={group.ruleId}
          >
            <div
              class={ui({
                display: "flex",
                alignItems: "center",
                justifyContent: "between",
                gap: tokens.spacing[4],
              })}
            >
              <h2 class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
                <Marker />
                <span class={ui({ minWidth: 0 })}>{group.title}</span>
              </h2>
              <span
                class={ui({
                  display: "flex",
                  alignItems: "center",
                  gap: tokens.spacing[2],
                  flexShrink: 0,
                  textStyle: "caption",
                  color: tokens.color.text_muted,
                })}
              >
                <code class={ui({ textStyle: "code" })}>{group.ruleId}</code>
                <span>·</span>
                <span>{group.findings.length}</span>
              </span>
            </div>
            <ul class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
              <For each={group.findings}>
                {(finding) => (
                  <FindingRow
                    finding={finding}
                    busy={props.busy}
                    onFix={() => props.onFix(finding)}
                  />
                )}
              </For>
            </ul>
          </section>
        )}
      </For>
    </div>
  );
}

/** One finding: its place, the rule's sentence, and the way out under it. */
export function FindingRow(props: { finding: Finding; busy: boolean; onFix: () => void }) {
  return (
    <li
      class={ui({
        display: "flex",
        flexDirection: "column",
        gap: tokens.spacing[2],
        borderBottomWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        paddingBlock: tokens.spacing[3],
        states: {
          last: { borderBottomWidth: 0 },
        },
      })}
    >
      <div
        class={ui({
          display: "flex",
          alignItems: "center",
          gap: tokens.spacing[2],
          flexWrap: "wrap",
          columnGap: tokens.spacing[3],
          rowGap: tokens.spacing[1],
        })}
      >
        <code
          class={ui({
            minWidth: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          })}
        >
          <SpinFile path={props.finding.file} />:{props.finding.line}:{props.finding.column}
        </code>
        <span
          class={ui({
            flexShrink: 0,
            textStyle: "caption",
            textTransform: "uppercase",
            color: tokens.color.text_muted,
          })}
        >
          {props.finding.severity}
        </span>
      </div>
      <p class={ui({ textStyle: "body" })}>{props.finding.message}</p>
      <Show
        when={props.finding.remedy}
        fallback={
          <p class={ui({ color: tokens.color.text_muted })}>
            Nothing to apply — the rule offers no edit for this one.
          </p>
        }
      >
        {(remedy) => (
          <Show
            when={props.finding.fixable}
            fallback={
              <p class={ui({ color: tokens.color.text_muted })}>No automatic fix — {remedy()}</p>
            }
          >
            <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
              <button
                type="button"
                class={cx(
                  button({ tone: "bare", size: "sm" }),
                  ui({
                    display: "flex",
                    minHeight: 0,
                    flexShrink: 0,
                    alignItems: "center",
                    justifyContent: "start",
                    gap: tokens.spacing[2],
                    textAlign: "left",
                    states: { hover: { backgroundColor: tokens.color.surface_sunken } },
                  }),
                )}
                title={remedy()}
                disabled={props.busy}
                onClick={() => props.onFix()}
              >
                {remedy()}
              </button>
            </div>
          </Show>
        )}
      </Show>
    </li>
  );
}
