/**
 * The bar's overflow: the chrome verbs, in one menu.
 *
 * Preferences, the drawer/modal edge, and close — the verbs that belong to
 * the tool rather than the document. Checks has its own bar button with a
 * live count and needs no second entry here; findings is a page, reached
 * through the title menu.
 */
import { useNavigate } from "@solidjs/router";
import { closeStudio, embedded, inDrawer, toggleHostMode } from "../lib/host.ts";
import { hostPath } from "../lib/client.ts";

export default function StudioOverflow() {
  const navigate = useNavigate();
  return (
    <studio-overflow
      prop:items={[
        { value: "preferences", label: "Preferences" },
        ...(embedded()
          ? [
            {
              value: "edge",
              label: inDrawer() ? "Show as window" : "Show as drawer",
            },
            { value: "close", label: "Close studio" },
          ]
          : []),
      ]}
      on:select={(event: CustomEvent<{ value: string }>) => {
        const value = event.detail.value;
        if (value === "preferences") navigate(hostPath("/preferences"));
        else if (value === "edge") toggleHostMode();
        else if (value === "close") closeStudio();
      }}
    />
  );
}
