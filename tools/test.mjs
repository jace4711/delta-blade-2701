// Runs the tests that are written in Blood, next to the code they check.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { blood, root } from "./common.mjs";

// The rules have to run on a server one day, so they may not depend on anything: no engine, no host.
const manifest = readFileSync(join(root, "sim", "package.blood"), "utf8");
if (!/deps: \[\]/.test(manifest) || !/caps: \[\]/.test(manifest)) { console.error("sim/package.blood has to keep `deps: []` and `caps: []`."); process.exit(1); }
for (const file of readdirSync(join(root, "sim")).filter((f) => f.endsWith(".blood"))) {
  const code = readFileSync(join(root, "sim", file), "utf8").replace(/\/\/.*$/gm, "");
  if (/\bplaylet\b|delta_blade_2701\.(game|bots|web)\b|std\.sys\b/.test(code)) { console.error(`sim/${file} uses something from outside of the rules.`); process.exit(1); }
}
console.log("The rules stand alone.");

blood(["test", "--engine", "vm", ...process.argv.slice(2)]);
