import "playground-ui/components";
import { render } from "solid-js/web";
import App from "./subjects/Showcase.tsx";

export function mount(root: HTMLElement): () => void {
  root.replaceChildren();
  return render(() => <App />, root);
}
