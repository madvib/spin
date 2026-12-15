import { createRoot } from "react-dom/client";
import type { Subject } from "../subjects.ts";
import { DialogSubject, FieldsetSubject, StatsSubject, TokensSubject } from "./subjects.tsx";

const COMPONENTS = {
  fieldset: FieldsetSubject,
  tokens: TokensSubject,
  dialog: DialogSubject,
  stats: StatsSubject,
} as const;

export function mount(root: HTMLElement, subject: Subject = "fieldset"): () => void {
  const app = createRoot(root);
  const SubjectComponent = COMPONENTS[subject];
  app.render(<SubjectComponent />);
  return () => app.unmount();
}
