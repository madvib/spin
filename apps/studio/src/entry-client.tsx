// @refresh reload
import { render } from "solid-js/web";
import "studio-ui/components";
import "../spin/styles.css";

const mount = document.getElementById("app")!;
const capability = new URLSearchParams(window.location.search).get("cap");
const isSetupPath = /\/studio\/init\/?$/.test(window.location.pathname);

if (capability !== null && capability !== "" && isSetupPath) {
  const { default: SetupPage } = await import("./routes/setup.tsx");
  render(() => <SetupPage capability={capability} />, mount);
} else {
  const { default: App } = await import("./app.tsx");
  render(() => <App />, mount);
}
