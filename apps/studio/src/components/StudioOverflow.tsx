/** The bar's overflow menu: tool verbs (preferences, close when embedded). */
import { useNavigate } from "@solidjs/router";
import { closeStudio, embedded } from "../lib/host.ts";
import { hostPath } from "../lib/client.ts";

export default function StudioOverflow() {
  const navigate = useNavigate();
  return (
    <studio-overflow
      prop:items={[
        { value: "preferences", label: "Preferences" },
        ...(embedded() ? [{ value: "close", label: "Close studio" }] : []),
      ]}
      on:select={(event: CustomEvent<{ value: string }>) => {
        const value = event.detail.value;
        if (value === "preferences") navigate(hostPath("/preferences"));
        else if (value === "close") closeStudio();
      }}
    />
  );
}
