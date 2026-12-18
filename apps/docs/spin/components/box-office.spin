<script lang="ts">
import { cx, ui } from "@spinjs/spin";
import { tabs } from "@spinjs/spin/machines";
import { button } from "minimal-ui/primitives";
import { tokens } from "minimal-ui/tokens";

const tabList = tabs({
  items: [
    {
      value: "will-call",
      label: "Will call",
      content: "7 tickets waiting.",
    },
    {
      value: "door",
      label: "Door list",
      content: "12 tickets collected.",
    },
  ],
  defaultValue: "will-call",
});
</script>

<div
  {...tabList.Root({
    base: ui({
      marginInline: "auto",
      display: "flex",
      width: "full",
      maxWidth: tokens.breakpoint.md,
      flexDirection: "column",
      alignItems: "center",
    }),
  })}
>
  <div
    {...tabList.List({
      base: ui({
        marginBottom: tokens.spacing[4],
        display: "flex",
        gap: tokens.spacing[1],
        borderRadius: tokens.radius.lg,
        backgroundColor: tokens.color.surface_raised,
        padding: tokens.spacing[1],
      }),
    })}
  >
    <template for={tabList.items} as={row} key={row.value}>
      <button
        {...tabList.Trigger(row, {
          base: ui({
            borderRadius: tokens.radius.md,
            paddingInline: tokens.spacing[4],
            paddingBlock: tokens.spacing[2],
            textStyle: "label",
            transitionProperty: "colors",
            transitionDuration: tokens.motion.duration.fast,
            transitionTimingFunction: tokens.motion.easing.standard,
          }),
          selected: ui({
            backgroundColor: tokens.color.surface,
            boxShadow: tokens.shadow.sm,
          }),
          notSelected: ui({ color: tokens.color.text_muted }),
        })}
      >{row.label}</button>
    </template>
  </div>
  <template for={tabList.items} as={row} key={row.value}>
    <p
      {...tabList.Content(row, {
        base: ui({ textAlign: "center", color: tokens.color.text_muted }),
      })}
    >
      {row.content}
    </p>
  </template>
  <button
    class={cx(
      button({ tone: "secondary" }),
      ui({ marginTop: tokens.spacing[4] }),
    )}
    on:click={() => tabList.select("door")}
  >
    Show door list
  </button>
</div>
