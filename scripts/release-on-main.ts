const tag = process.argv[2] ?? "";
const result = Bun.spawnSync(
  ["git", "merge-base", "--is-ancestor", `refs/tags/${tag}^{commit}`, "refs/remotes/origin/main"],
  { stdout: "ignore", stderr: "pipe" },
);

if (result.exitCode !== 0) {
  console.error(`::error::${tag} is not reachable from origin/main; merge the release before publishing.`);
  process.exit(1);
}
console.log(`${tag} is reachable from origin/main`);
