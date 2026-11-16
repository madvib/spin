<div data-part="card-header"><slot name="header"></slot><div data-part="card-title"><slot name="title"></slot></div><div data-part="card-description"><slot name="description"></slot></div><div data-part="card-action"><slot name="action"></slot></div></div>
<div data-part="card-figure"><slot name="figure"></slot></div>
<div data-part="card-content"><slot></slot></div>
<div data-part="card-footer"><slot name="footer"></slot></div>

<style>
:host {
  @apply flex flex-col gap-4 rounded-surface shadow-surface bg-surface-raised border;
  backdrop-filter: blur(var(--surface-blur));
  -webkit-backdrop-filter: blur(var(--surface-blur));
}

[data-part="card-header"]:empty,
[data-part="card-title"]:empty,
[data-part="card-description"]:empty,
[data-part="card-action"]:empty,
[data-part="card-figure"]:empty,
[data-part="card-content"]:empty,
[data-part="card-footer"]:empty {
  display: none;
}

[data-part="card-header"] {
  @apply grid items-start gap-4 gap-y-1;
  padding-inline: var(--card-padding, var(--spacing-4));
  padding-block-start: var(--card-padding, var(--spacing-4));
  grid-template-columns: minmax(0, 1fr) auto;
}

[data-part="card-header"]:not(:has(~ [data-part]:not(:empty))) {
  padding-block-end: var(--card-padding, var(--spacing-4));
}

[data-part="card-header"] > :not([data-part]) {
  grid-column: 1 / -1;
}

[data-part="card-title"] {
  @apply type-title min-w-0;
  color: var(--color-text);
  grid-column: 1;
}

[data-part="card-description"] {
  @apply type-label text-muted min-w-0;
  grid-column: 1;
}

[data-part="card-action"] {
  @apply flex flex-wrap items-center gap-4;
  grid-column: 2;
  grid-row: 1;
}

[data-part="card-content"] {
  padding-inline: var(--card-padding, var(--spacing-4));
  padding-block-start: var(--card-padding, var(--spacing-4));
  padding-block-end: var(--card-padding, var(--spacing-4));
}

[data-part="card-header"]:not(:empty) ~ [data-part="card-content"],
[data-part="card-figure"]:not(:empty) ~ [data-part="card-content"] {
  @apply pt-0;
}

[data-part="card-content"]:has(~ [data-part="card-footer"]:not(:empty)) {
  @apply pb-0;
}

[data-part="card-footer"] {
  @apply flex flex-wrap items-center gap-4;
  padding-inline: var(--card-padding, var(--spacing-4));
  padding-block-end: var(--card-padding, var(--spacing-4));
}

:host(.card-ghost) {
  @apply shadow-none bg-transparent;
  border: none;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
}

[data-part="card-figure"] {
  @apply overflow-hidden rounded-ss-md rounded-es-md;
}

:host(.card-narrow) {
  width: 100%;
  max-width: var(--card-width-narrow);
}

:host(.card-default) {
  width: 100%;
  max-width: var(--card-width);
}

:host(.card-wide) {
  width: 100%;
  max-width: var(--card-width-wide);
}
</style>
