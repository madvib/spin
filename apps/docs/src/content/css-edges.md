A shortcut is a project-owned name for a list of atomic utilities. It expands into the same theme-backed CSS; it does not create a second styling system.

## Declare static shortcuts in spin/shortcuts.json

```json
{
  "stack": "flex flex-col gap-4",
  "row": "flex items-center gap-4",
  "split": "flex items-center justify-between gap-4"
}
```

The build and lints read this file, so the shortcut name and every utility inside it are validated together. An undeclared composition is an unknown class.

The bundler `shortcuts` option is an overlay for function-based shortcuts that JSON cannot express. It wins on name collisions. Keep ordinary static class lists in `spin/shortcuts.json`.

Every utility inside a shortcut still spends the theme. If `stack` contains `gap-4`, changing `spacing.4` changes every use of `stack`.
