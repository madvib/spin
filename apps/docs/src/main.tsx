import { render } from "solid-js/web";
import "../spin/styles.css";
import "minimal-ui/components";
import { App } from "./app.tsx";

render(() => <App />, document.getElementById("app")!);
