import "playground-ui/components";
import { createApp } from "vue";
import App from "./subjects/Styles.vue";

export function mount(root: HTMLElement): () => void {
  const app = createApp(App);
  app.mount(root);
  return () => app.unmount();
}
