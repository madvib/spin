import { render } from "solid-js/web";
import "../spin/styles.css";
import App from "./app.tsx";

const host = document.getElementById("app");
if (host === null) throw new Error("[spin] #app host element is missing");
render(() => <App />, host);
