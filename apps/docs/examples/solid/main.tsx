import { render } from "solid-js/web";
import type { Subject } from "../subjects.ts";
import { DialogSubject, FieldsetSubject, StatsSubject, TokensSubject } from "./subjects.tsx";

const COMPONENTS = {
  fieldset: FieldsetSubject,
  tokens: TokensSubject,
  dialog: DialogSubject,
  stats: StatsSubject,
} as const;

export function mount(root: HTMLElement, subject: Subject = "fieldset"): () => void {
  const SubjectComponent = COMPONENTS[subject];
  return render(() => <SubjectComponent />, root);
}
