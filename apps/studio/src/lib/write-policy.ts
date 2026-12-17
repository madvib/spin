import type { StudioTheme } from "./themes.ts";

export function canEditTheme(
  projectWritable: boolean,
  theme: Pick<StudioTheme, "origin"> | undefined,
): boolean {
  return projectWritable || theme?.origin === "local";
}

export function themeOwnerOnlyMessage(designSystemName?: string): string {
  return `This app consumes the design system from ${designSystemName ?? "its owning package"}; edit or fork themes there instead.`;
}
