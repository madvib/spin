/**
 * The findings, as the studio draws them.
 *
 * The page is about what the lints say about the project's own source, so
 * the drawings are about reading a finding and acting on it:
 *
 *   - a group is one RULE's findings. The rule says what it is for, and
 *     the findings under it are its instances — the same problem, in five
 *     files, is one thing to read and one kind of edit to apply.
 *   - a finding reads as the rule's own sentence, then as what to do about
 *     it. A finding the rule can fix offers the fix; a finding it cannot
 *     says so, and says what to do instead, because a complaint with no
 *     way out is not an offer.
 * Nothing here decides anything. The rules own the findings, the service
 * owns the files, and this file draws what they say.
 */

import { createSignal, For, Show } from "solid-js";
import { Marker } from "./Concern.tsx";
import type { Finding, RuleGroup } from "../lib/findings.ts";

/**
 * The findings, grouped by the rule that said them.
 */
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { button } from "@spinjs/primitives";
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

/**
 * One finding.
 *
 * The file and the place in it are a fact, and they are written as one
 * thing — `src/app.tsx:12:4` — because that is how a reader names a place
 * in a file. The message is the rule's own sentence, and the way out is
 * under it.
 */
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
          last: { borderBottomWidth: 0, borderStyle: "solid", borderColor: tokens.color.border },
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
          {props.finding.file}:{props.finding.line}:{props.finding.column}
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
