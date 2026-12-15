import { render } from "solid-js/web";
import type { Subject } from "../subjects.ts";
import { DialogSubject } from "./subjects/DialogSubject.tsx";
import { FieldsetSubject } from "./subjects/FieldsetSubject.tsx";
import { StatsSubject } from "./subjects/StatsSubject.tsx";
import { TokensSubject } from "./subjects/TokensSubject.tsx";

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
