import type { StudioTheme } from "./themes.ts";

export function canEditTheme(
  projectWritable: boolean,
  theme: Pick<StudioTheme, "origin"> | undefined,
): boolean {
  return projectWritable || theme?.origin === "local";
}
