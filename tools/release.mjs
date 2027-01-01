import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";

const stable = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export function releaseLabel(tags, requested) {
  const label = requested ?? tags.find(tag => stable.test(tag));
  if (label !== undefined && (!stable.test(label) || !tags.includes(label) || label.length > 16)) {
    throw new Error("Expected a vX.Y.Z release tag on HEAD that fits the game label");
  }
  return label;
}

export function nextVersion(previous, messages) {
  const [, major, minor, patch] = stable.exec(previous);
  if (messages.some(m => /^\w+(?:\([^)]+\))?!: /.test(m) || /^BREAKING[ -]CHANGE: /m.test(m))) {
    return `v${BigInt(major) + 1n}.0.0`;
  }
  if (messages.some(m => /^feat(?:\([^)]+\))?: /.test(m))) return `v${major}.${BigInt(minor) + 1n}.0`;
  return `v${major}.${minor}.${BigInt(patch) + 1n}`;
}

if (import.meta.main) {
  const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
  const previous = git("tag", "--sort=-version:refname", "--list", "v*").split(/\r?\n/).find(tag => stable.test(tag));
  if (!previous) throw new Error("Expected a stable vX.Y.Z tag");
  git("merge-base", "--is-ancestor", previous, "HEAD");
  const messages = git("log", "-z", "--format=%B", `${previous}..HEAD`).split("\0");
  const version = nextVersion(previous, messages);
  console.log(`${previous} → ${version}`);
  appendFileSync(process.env.GITHUB_OUTPUT, `previous=${previous}\nversion=${version}\n`);
}
