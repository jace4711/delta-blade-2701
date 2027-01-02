// What the other scripts share: where things are, and how to call Blood.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const tools = join(root, ".tools");
const exe = process.platform === "win32" ? ".exe" : "";

/// Runs a program and stops everything if it fails.
export function run(program, args, options = {}) {
  const done = spawnSync(program, args, { cwd: root, stdio: "inherit", ...options });
  if (done.error) throw done.error;
  if (done.status !== 0 && !options.mayFail) process.exit(done.status ?? 1);
  return done;
}

/// Blood with the compiler and linker from `.tools`, or whatever is on the PATH where there is no such folder.
export function blood(args, options = {}) {
  const own = join(tools, "blood", "bin", `blood${exe}`), llvm = join(tools, "llvm", "bin");
  const env = { ...process.env };
  if (existsSync(join(llvm, `clang${exe}`))) { env.BLOOD_CC = join(llvm, `clang${exe}`); env.BLOOD_WASM_LD = join(llvm, `wasm-ld${exe}`); }
  return run(existsSync(own) ? own : "blood", args, { env, ...options });
}

/// Compiles a package to WebAssembly and makes it smaller and faster.
export function wasm(entry, out) {
  // The check takes the newest source into the store. The build then only reads it: writing its results there can take minutes.
  blood(["check"]);
  blood(["build", entry, "--read-only-store", "--emit", "cdylib", "--target", "wasm32-unknown-unknown", "--opt", "3", "-o", out]);
  const opt = join(tools, "binaryen", "wasm-opt.js");
  const args = ["--all-features", "-O4", out, "-o", out];
  if (existsSync(opt)) run(process.execPath, [opt, ...args]); else run("wasm-opt", args);
}

/// The name of the game, from the one place where it is written.
export function title() {
  const found = readFileSync(join(root, "game", "title.blood"), "utf8").match(/TITLE: str = "([^"]+)"/);
  if (!found) throw new Error("game/title.blood has no TITLE");
  return found[1];
}
