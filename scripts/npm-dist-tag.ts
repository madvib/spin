/**
 * The npm dist-tag an exact release tag publishes under.
 */

const KNOWN_TAGS: Record<string, true> = { alpha: true, beta: true, preview: true, rc: true };

export function distTagForReleaseTag(tag: string): string {
  const match = /^v\d+\.\d+\.\d+(?<prerelease>-[0-9A-Za-z.-]+)?$/.exec(tag);
  if (match === null) {
    throw new Error(
      `release tag '${tag}' is not an exact semver tag; refusing to choose an npm dist-tag`,
    );
  }
  const prerelease = match.groups?.prerelease;
  if (prerelease === undefined) return "latest";
  const label = prerelease.slice(1).split(".")[0]?.toLowerCase() ?? "";
  if (KNOWN_TAGS[label] !== true) {
    const base = tag.slice(0, tag.indexOf("-"));
    throw new Error(
      `release tag '${tag}' carries an unknown prerelease '${prerelease}'; refusing to publish it as latest. ` +
        `Use -alpha, -beta, -preview, or -rc (for example ${base}-rc.1), or a stable version for latest.`,
    );
  }
  return label;
}

if (import.meta.main) {
  const tag = process.argv[2] ?? "";
  try {
    process.stdout.write(`${distTagForReleaseTag(tag)}\n`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`::error::${message}\n`);
    process.exit(1);
  }
}
