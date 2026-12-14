/** Shared studio select: `value: ""` means no selection; the pick reported is the new value. */

export interface StudioSelectItem {
  readonly value: string;
  readonly label: string;
}

export default function StudioSelect(props: {
  items: readonly StudioSelectItem[];
  value: string;
  onPick: (value: string) => void;
  label: string;
}) {
  return (
    <studio-select
      aria-label={props.label}
      prop:items={props.items}
      prop:value={props.value === "" ? [] : [props.value]}
      on:value-change={(event: CustomEvent<{ value: readonly string[] }>) => {
        const picked = event.detail.value[0];
        if (picked === undefined) return;
        props.onPick(picked);
      }}
    />
  );
}
