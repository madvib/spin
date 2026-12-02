import assert from "node:assert/strict";
import { test } from "bun:test";
import { distTagForReleaseTag } from "./npm-dist-tag.ts";

test("stable releases publish as latest", () => {
  assert.equal(distTagForReleaseTag("v0.3.0"), "latest");
  assert.equal(distTagForReleaseTag("v1.0.0"), "latest");
});

test("known prereleases publish under their own tag", () => {
  assert.equal(distTagForReleaseTag("v0.3.0-alpha.1"), "alpha");
  assert.equal(distTagForReleaseTag("v0.3.0-beta.2"), "beta");
  assert.equal(distTagForReleaseTag("v0.3.0-preview.1"), "preview");
  assert.equal(distTagForReleaseTag("v0.3.0-rc.1"), "rc");
});

test("unknown prereleases never fall through to latest", () => {
  for (const tag of [
    "v0.3.0-qc4",
    "v0.3.0-nightly.1",
    "v0.3.0-canary.0",
    "v0.3.0-next",
    "v0.3.0-rc1",
  ]) {
    assert.throws(() => distTagForReleaseTag(tag), /unknown prerelease/);
  }
});

test("malformed tags are refused", () => {
  for (const tag of ["0.3.0", "v0.3", "latest", ""]) {
    assert.throws(() => distTagForReleaseTag(tag), /not an exact semver tag/);
  }
});
