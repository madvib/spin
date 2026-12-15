import { createApp, h } from "vue";
import type { Subject } from "../subjects.ts";
import DialogSubject from "./subjects/DialogSubject.vue";
import FieldsetSubject from "./subjects/FieldsetSubject.vue";
import StatsSubject from "./subjects/StatsSubject.vue";
import TokensSubject from "./subjects/TokensSubject.vue";

const COMPONENTS = {
  fieldset: FieldsetSubject,
  tokens: TokensSubject,
  dialog: DialogSubject,
  stats: StatsSubject,
} as const;

export function mount(root: HTMLElement, subject: Subject = "fieldset"): () => void {
  const SubjectComponent = COMPONENTS[subject];
  const app = createApp({
    render: () => h(SubjectComponent),
  });
  app.mount(root);
  return () => app.unmount();
}
