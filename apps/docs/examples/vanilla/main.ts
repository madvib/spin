import "playground-ui/components";
import { showcaseSubject } from "./subjects/showcase.ts";

export function mount(root: HTMLElement): () => void {
  root.replaceChildren(showcaseSubject());
  return () => {
    root.replaceChildren();
  };
}
