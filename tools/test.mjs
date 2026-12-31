// Runs the tests that are written in Blood, next to the code they check.
import { blood } from "./common.mjs";

blood(["test", "--engine", "vm", ...process.argv.slice(2)]);
