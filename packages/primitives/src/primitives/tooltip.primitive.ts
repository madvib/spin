// Migrated from the tooltip sheet (`tooltip { @apply invisible absolute
// z-dropdown type-caption bg-surface-raised border rounded-sm py-1 px-2
// overflow-hidden; color: var(--color-text); width: max-content;
// max-width: var(--tooltip-max-width) }`, `--tooltip-max-width` = rem(16),
// plus the `tooltip:popover-open` reveal): a hidden absolute chip at rest.
// Selections match by class; tags appear only in nested refinements, so a
// bare <tooltip> needs `tooltip()` on it like every other element primitive.
// Group reveal rides nested ancestor selectors: primitive `states` take
// suffix pseudos only, group states are utilities-only.