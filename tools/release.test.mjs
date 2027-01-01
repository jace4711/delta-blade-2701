import assert from "node:assert/strict";
import test from "node:test";
import { nextVersion, releaseLabel } from "./release.mjs";

test("changed games use the highest bump since the last stable tag", () => {
  assert.equal(nextVersion("v0.0.9", ["fix: hit", "docs: note"]), "v0.0.10");
  assert.equal(nextVersion("v1.2.3", ["refactor: change gameplay"]), "v1.2.4");
  assert.equal(nextVersion("v0.0.2", ["feat(game): level", "fix: draw"]), "v0.1.0");
  assert.equal(nextVersion("v1.2.3", ["feat: map", "fix(net)!: protocol"]), "v2.0.0");
  assert.equal(nextVersion("v1.2.3", ["feat: map\n\nBREAKING CHANGE: saves"]), "v2.0.0");
  assert.throws(() => nextVersion("v0.1.2-beta", []));
});

test("only a stable tag on the checked-out commit labels a build", () => {
  assert.equal(releaseLabel(["preview", "v1.0.0-rc.1"]), undefined);
  assert.equal(releaseLabel(["preview", "v1.0.0"]), "v1.0.0");
  assert.equal(releaseLabel(["v1.0.1", "v1.0.0"], "v1.0.0"), "v1.0.0");
  assert.throws(() => releaseLabel(["v1.0.0"], "v1.0.1"));
  assert.throws(() => releaseLabel(["abcdef12"], "abcdef12"));
  assert.throws(() => releaseLabel(["v100000000000.2.3"]));
});
