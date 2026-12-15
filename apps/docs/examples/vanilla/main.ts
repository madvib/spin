import type { Subject } from "../subjects.ts";
import { dialogSubject } from "./subjects/dialog.ts";
import { fieldsetSubject } from "./subjects/fieldset.ts";
import { statsSubject } from "./subjects/stats.ts";
import { tokensSubject } from "./subjects/tokens.ts";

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
