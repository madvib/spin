import { mount as mountComponent, unmount } from "svelte";
import type { Subject } from "../subjects.ts";
import Card from "./Card.svelte";

export function mount(root: HTMLElement, subject: Subject = "fieldset"): () => void {
  const app = mountComponent(Card, { target: root, props: { subject } });
  return () => {
    void unmount(app);
  };
}
