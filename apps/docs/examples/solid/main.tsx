import "playground-ui/components";
import { render } from "solid-js/web";
import App from "./subjects/Styles.tsx";

export function mount(root: HTMLElement): () => void {
  root.replaceChildren();
  return render(() => <App />, root);
}
