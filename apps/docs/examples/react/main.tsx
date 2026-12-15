import "playground-ui/components";
import { createRoot } from "react-dom/client";
import App from "./subjects/Showcase.tsx";

export function mount(root: HTMLElement): () => void {
  const app = createRoot(root);
  app.render(<App />);
  return () => app.unmount();
}
