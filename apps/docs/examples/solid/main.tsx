import { render } from "solid-js/web";
import type { Subject } from "../subjects.ts";
import DialogApp from "./subjects/DialogSubject.tsx";
import FieldsetApp from "./subjects/FieldsetSubject.tsx";
import StatsApp from "./subjects/StatsSubject.tsx";
import TokensApp from "./subjects/TokensSubject.tsx";

const COMPONENTS = {
  fieldset: FieldsetApp,
  tokens: TokensApp,
  dialog: DialogApp,
  stats: StatsApp,
} as const;

export function mount(root: HTMLElement, subject: Subject = "fieldset"): () => void {
  const SubjectComponent = COMPONENTS[subject];
  return render(() => <SubjectComponent />, root);
}
