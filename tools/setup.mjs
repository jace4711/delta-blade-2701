// Downloads the exact tools this game is built with into `.tools/`, checks them, and unpacks them.
// Nothing is installed on the rest of the computer. Running it again does nothing if all is there.
import { createReadStream, createWriteStream, existsSync, mkdirSync, rmSync, writeFileSync, renameSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const tools = join(root, ".tools");
export const versions = { blood: "0.0.28", llvm: "23.1.7", binaryen: "129" };

if (process.platform !== "win32" || process.arch !== "x64") {
  console.error("This setup script is for 64-bit Windows. On Linux, use Playlet's tools/install.sh (see README).");
  process.exit(1);
}
if (!zlib.createZstdDecompress) {
  console.error("Please install a newer Node.js (version 24 or later) from https://nodejs.org");
  process.exit(1);
}

const GH = "https://github.com";
const PARTS = [
  {
    name: "blood", version: versions.blood, file: "blood.zip",
    url: `${GH}/anomalyco/blood/releases/download/v${versions.blood}/blood-${versions.blood}-windows-x86_64.zip`,
    sha256: "096ab95093b94792736121437f43f5eed7a240d14030196c126db79dd1f6aa0b",
    async unpack(file, to) { execFileSync(join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe"), ["-xf", file, "-C", to]); },
  },
  {
    name: "llvm", version: versions.llvm, file: "llvm.tar.zst",
    url: `${GH}/llvm/llvm-project/releases/download/llvmorg-${versions.llvm}/clang%2Bllvm-${versions.llvm}-x86_64-pc-windows-msvc.tar.zst`,
    sha256: "525654af41500b4ead89a02f1657d23fc1351ffb3950a936155fd19bf77c5322",
    // Only the C compiler and the linker: all of LLVM is several gigabytes.
    async unpack(file, to) {
      const zstd = zlib.createZstdDecompress({ params: { [zlib.constants.ZSTD_d_windowLogMax]: 31 } });
      await untar(createReadStream(file).pipe(zstd), to, (n) => /^bin\/(clang|wasm-ld|lld-link)\.exe$/.test(n) || /^LICENSE/.test(n) || /^lib\/clang\/\d+\/include\/[^/]+\.h$/.test(n));
    },
  },
  {
    name: "binaryen", version: versions.binaryen, file: "binaryen.tar.gz",
    url: `${GH}/WebAssembly/binaryen/releases/download/version_${versions.binaryen}/binaryen-version_${versions.binaryen}-node.tar.gz`,
    sha256: "06e2dd4a29505f11bd174b9783ce022e6429eff213962331f823d99f628ecf59",
    async unpack(file, to) { await untar(createReadStream(file).pipe(zlib.createGunzip()), to, () => true); },
  },
];

/// Unpacks the wanted files of a tar stream, without its outermost folder. Links become copies.
async function untar(stream, to, want) {
  let buffer = Buffer.alloc(0), left = 0, pad = 0, out = null, special = null, next = {}, links = [];
  const text = (b, at, n) => { const s = b.subarray(at, at + n); const z = s.indexOf(0); return s.subarray(0, z < 0 ? n : z).toString("utf8"); };
  const size = (b, at) => b[at] & 0x80 ? Number(b.readBigUInt64BE(at + 4)) : parseInt(text(b, at, 12).trim() || "0", 8);
  const strip = (n) => n.replace(/^\.\//, "").split("/").slice(1).join("/");
  for await (const chunk of stream) {
    buffer = buffer.length ? Buffer.concat([buffer, chunk]) : chunk;
    for (;;) {
      if (left > 0) {
        const part = buffer.subarray(0, left);
        if (!part.length) break;
        if (special) special.data.push(Buffer.from(part));
        else if (out && !out.write(Buffer.from(part))) await new Promise((r) => out.once("drain", r));
        buffer = buffer.subarray(part.length);
        left -= part.length;
        if (left > 0) break;
        if (out) { const o = out; out = null; await new Promise((r) => o.end(r)); }
        if (special) {
          const data = Buffer.concat(special.data).toString("utf8");
          if (special.kind === "x") for (const m of data.matchAll(/\d+ (path|linkpath)=(.*)\n/g)) next[m[1]] = m[2];
          else if (special.kind === "L") next.path = data.replace(/\0.*$/s, "");
          else if (special.kind === "K") next.linkpath = data.replace(/\0.*$/s, "");
          special = null;
        }
      }
      if (pad > 0) { const n = Math.min(pad, buffer.length); buffer = buffer.subarray(n); pad -= n; if (pad > 0) break; }
      if (buffer.length < 512) break;
      const h = buffer.subarray(0, 512);
      buffer = buffer.subarray(512);
      if (h[0] === 0) continue;
      const kind = String.fromCharCode(h[156]), prefix = text(h, 257, 5) === "ustar" ? text(h, 345, 155) : "";
      left = size(h, 124);
      pad = (512 - left % 512) % 512;
      if ("xgLK".includes(kind)) { special = { kind, data: [] }; continue; }
      const name = strip(next.path ?? (prefix ? `${prefix}/` : "") + text(h, 0, 100)), link = next.linkpath ?? text(h, 157, 100);
      next = {};
      if (!name || name.includes("..") || !want(name)) continue;
      const path = join(to, name);
      mkdirSync(dirname(path), { recursive: true });
      if (kind === "0" || kind === "\0") { out = createWriteStream(path); if (left === 0) { out.end(); out = null; } }
      else if (kind === "1") links.push([path, join(to, strip(link))]);
      else if (kind === "2") links.push([path, join(dirname(path), link)]);
    }
  }
  for (const [path, from] of links) {
    if (!existsSync(from)) throw new Error(`${path} is a link to ${from}, which was not unpacked`);
    writeFileSync(path, readFileSync(from));
  }
}

async function get(part) {
  const home = join(tools, part.name), mark = join(home, ".version");
  if (existsSync(mark) && readFileSync(mark, "utf8") === part.version) return;
  const file = join(tools, "dl", part.file);
  mkdirSync(dirname(file), { recursive: true });
  const digest = async () => { const h = createHash("sha256"); await pipeline(createReadStream(file), h); return h.digest("hex"); };
  if (!existsSync(file) || await digest() !== part.sha256) {
    console.log(`Downloading ${part.name} ${part.version} ...`);
    const answer = await fetch(part.url);
    if (!answer.ok) throw new Error(`${part.url}: ${answer.status}`);
    await pipeline(Readable.fromWeb(answer.body), createWriteStream(file + ".part"));
    renameSync(file + ".part", file);
    if (await digest() !== part.sha256) { rmSync(file); throw new Error(`${part.name}: the download is not the file that was expected`); }
  }
  console.log(`Unpacking ${part.name} ...`);
  rmSync(home, { recursive: true, force: true });
  mkdirSync(home, { recursive: true });
  await part.unpack(file, home);
  // The scripts of these tools are older than the kind of script that this project uses.
  writeFileSync(join(home, "package.json"), `{ "type": "commonjs" }\n`);
  writeFileSync(mark, part.version);
  rmSync(file);
}

for (const part of PARTS) await get(part);
rmSync(join(tools, "dl"), { recursive: true, force: true });
console.log("The tools are ready.");
