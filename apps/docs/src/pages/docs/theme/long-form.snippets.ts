/**
 * Shared long-form example: the same `<prose>` markup the Long-form content
 * page specimen shows and the agent Markdown teaches.
 */
export const LONGFORM_SNIPPETS = {
  document: `<prose class={prose()}>
  <h2>Rolling back</h2>
  <p>A rollback sends every instance back to the previous release and keeps the failed one in the history.</p>
  <blockquote>The canary looked clean for ten minutes.<footer>Release manager</footer></blockquote>
</prose>`,
} as const;
