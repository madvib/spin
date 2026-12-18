/**
 * Workspace-wide coverage floor. Runs the same suite as `test` with a text
 * coverage report, then parses the `All files` row. A missing or malformed
 * row is a failure: a coverage gate that silently passes on no data is worse
 * than no gate at all.
 *
 *   bun run test:coverage
 */

const ROOT = new URL("../..", import.meta.url).pathname;
const FLOORS = { functions: 80, lines: 85 } as const;

const proc = Bun.spawn(
  [
    process.execPath,
    "test",
    "--coverage",
    "--coverage-reporter=text",
    "--timeout=30000",
    "--path-ignore-patterns=**/e2e/**",
    "--path-ignore-patterns=**/e2e.test.ts",
    "packages/",
    "apps/",
    "internal/",
  ],
  { cwd: ROOT, stdout: "pipe", stderr: "pipe" },
);

const [out, err] = await Promise.all([
  new Response(proc.stdout).text(),
  new Response(proc.stderr).text(),
]);
const exitCode = await proc.exited;

process.stdout.write(out);
process.stderr.write(err);

const row = /(?:^|\n)\s*All files\s*\|\s*(\d+(?:\.\d+)?)\s*\|\s*(\d+(?:\.\d+)?)\s*\|/.exec(
  `${out}\n${err}`.replace(/\x1b\[[0-9;]*m/g, ""),
);
const parsed = row === null ? null : { functions: Number(row[1]), lines: Number(row[2]) };
const measured =
  parsed === null
    ? "no parseable coverage summary"
    : `measured functions=${parsed.functions.toFixed(2)}%, lines=${parsed.lines.toFixed(2)}%`;

if (exitCode !== 0) {
  console.error(`coverage gate: test suite exited with code ${exitCode} (${measured})`);
  process.exitCode = 1;
} else if (parsed === null) {
  console.error("coverage gate: could not parse the `All files` coverage row");
  process.exitCode = 1;
} else {
  const { functions, lines } = parsed;
  const failures: string[] = [];
  if (functions < FLOORS.functions) {
    failures.push(`functions=${functions.toFixed(2)}% below ${FLOORS.functions}% floor`);
  }
  if (lines < FLOORS.lines) {
    failures.push(`lines=${lines.toFixed(2)}% below ${FLOORS.lines}% floor`);
  }
  if (failures.length > 0) {
    console.error(
      `coverage gate failed: ${failures.join("; ")} (measured functions=${functions.toFixed(2)}%, lines=${lines.toFixed(2)}%)`,
    );
    process.exitCode = 1;
  } else {
    console.log(
      `coverage gate: functions=${functions.toFixed(2)}% (floor ${FLOORS.functions}%), lines=${lines.toFixed(2)}% (floor ${FLOORS.lines}%)`,
    );
  }
}
