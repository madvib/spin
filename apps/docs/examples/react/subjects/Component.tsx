import { createElement } from "react";
import { ui } from "@spinjs/runtime";
import { tokens } from "playground-ui/tokens";

export default function App() {
  return (
    <section
      className={ui({
        display: "flex",
        flexDirection: "column",
        gap: tokens.spacing[4],
        padding: tokens.spacing[6],
        backgroundColor: tokens.color.surface_raised,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        borderRadius: tokens.radius.lg,
        boxShadow: tokens.shadow.sm,
      })}
    >
      <span className={ui({ textStyle: "overline", color: tokens.color.text_muted })}>
        Machine-backed component
      </span>
      <h2 className={ui({ textStyle: "heading", margin: 0 })}>The dialog is a .spin component</h2>
      <p className={ui({ textStyle: "body", color: tokens.color.text_muted, margin: 0 })}>
        playground-ui vendors dialog.spin: a dialog machine with declared props, registered as
        the playground-dialog element. The host renders the element and sets props — focus
        trapping, Escape and scroll-locking live in the machine, not in React.
      </p>
      {createElement("playground-dialog", {
        title: "Delete this workspace?",
        description: "Deployments and settings are removed permanently.",
        trigger: "Delete workspace",
        confirm: "Delete workspace",
      })}
    </section>
  );
}
