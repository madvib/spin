/**
 * The shipped skill's location and its checklist renderer: `renderSkill`
 * rebuilds the checklist section from the theme's group list, reusing each
 * group's own guidance from the template; a template without that section
 * passes through unchanged.
 */

import { fileURLToPath } from "node:url";
import { designLanguageGroups } from "@spinjs/theme";

/** Where the shipped skill lives: `SKILL.md` beside `references/`. */
export function skillDir(): string {
  return fileURLToPath(new URL("../../skill/", import.meta.url));
}

/** The heading the checklist lives under. */
const CHECKLIST = "## The checklist";

/* Fallback for a contract group the template does not describe. */
const UNDESCRIBED = "**For.** The contract knows this group; nothing here says what it is for yet.";

/** The template with its checklist rebuilt in contract order; text outside the checklist is untouched. */
export function renderSkill(template: string): string {
  const lines = template.split("\n");
  const start = lines.findIndex((line) => line.trim() === CHECKLIST);
  if (start === -1) return template;
  const end = sectionEnd(lines, start);
  const section = lines.slice(start, end);
  const firstGroup = section.findIndex((line) => line.startsWith("### "));
  const intro = trimBlanks(firstGroup === -1 ? section : section.slice(0, firstGroup));
  const guidance = guidanceOf(firstGroup === -1 ? [] : section.slice(firstGroup));
  const checklist: string[] = [...intro, ""];
  for (const group of designLanguageGroups()) {
    checklist.push(`### ${group}`, "");
    checklist.push(...trimBlanks(guidance.get(group) ?? [UNDESCRIBED]));
    checklist.push("");
  }
  return [...lines.slice(0, start), ...checklist, ...lines.slice(end)].join("\n");
}

/** The line the section after the checklist starts on. */
function sectionEnd(lines: readonly string[], start: number): number {
  for (let at = start + 1; at < lines.length; at++) {
    if (lines[at]?.startsWith("## ")) return at;
  }
  return lines.length;
}

/** The guidance each group carries, read from the checklist's own sections. */
function guidanceOf(lines: readonly string[]): Map<string, readonly string[]> {
  const guidance = new Map<string, string[]>();
  let name = "";
  let body: string[] = [];
  for (const line of lines) {
    if (line.startsWith("### ")) {
      if (name !== "") guidance.set(name, body);
      name = line.slice(4).trim();
      body = [];
      continue;
    }
    body.push(line);
  }
  if (name !== "") guidance.set(name, body);
  return guidance;
}

/** The lines without the blank ones at either end. */
function trimBlanks(lines: readonly string[]): readonly string[] {
  let first = 0;
  let last = lines.length;
  while (first < last && (lines[first] ?? "").trim() === "") first++;
  while (last > first && (lines[last - 1] ?? "").trim() === "") last--;
  return lines.slice(first, last);
}
