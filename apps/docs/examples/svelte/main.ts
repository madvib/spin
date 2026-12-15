import "playground-ui/components";
import { mount as mountComponent, unmount } from "svelte";
import App from "./subjects/Showcase.svelte";

export function mount(root: HTMLElement): () => void {
  root.replaceChildren();
  const app = mountComponent(App, { target: root });
  return () => {
    void unmount(app);
  };
}
