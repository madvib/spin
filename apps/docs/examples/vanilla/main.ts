import type { Subject } from "../subjects.ts";
import { dialogSubject, fieldsetSubject, statsSubject, tokensSubject } from "./subjects.ts";

const BUILDERS = {
  fieldset: fieldsetSubject,
  tokens: tokensSubject,
  dialog: dialogSubject,
  stats: statsSubject,
} as const;

export function mount(root: HTMLElement, subject: Subject = "fieldset"): () => void {
  root.replaceChildren(BUILDERS[subject]());
  return () => {
    root.replaceChildren();
  };
}
