// The World in One Day — Friday 4 December 2026.
// make.fun news-image-20261204 entry program (Node 22, standard library only).
// The broadsheet image lives beside this file as entry.png; this program copies
// it to /output/entry.png (or $MAKEFUN_OUTPUT_DIR outside the grader).
// Deterministic by construction: a plain file copy, no network, no clock, no
// randomness — two runs write the same bytes.

import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const LIMIT_BYTES = 1048576; // 1 MiB
const LIMIT_SIDE = 1024; // max width / height in pixels

const source = new URL("./entry.png", import.meta.url);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const target = join(outDir, "entry.png");

if (!existsSync(source)) {
  throw new Error(`entry.png missing next to main.ts: ${source.pathname}`);
}

const bytes = statSync(source).size;
if (bytes > LIMIT_BYTES) {
  throw new Error(`entry.png is ${bytes} bytes, over the ${LIMIT_BYTES}-byte cap`);
}

const size = pngSize(readFileSync(source));
if (size === null) {
  throw new Error("entry.png is not a PNG I can read (bad signature or IHDR)");
}
if (size.width > LIMIT_SIDE || size.height > LIMIT_SIDE) {
  throw new Error(`entry.png is ${size.width}x${size.height}, over the ${LIMIT_SIDE}x${LIMIT_SIDE} cap`);
}

mkdirSync(outDir, { recursive: true });
copyFileSync(source, target);

// Verify the copy landed whole: the file in /output must be exactly the
// bytes this program just read, or the run fails loudly instead of
// submitting a truncated image.
const copied = statSync(target).size;
if (copied !== bytes) {
  throw new Error(`copy failed: ${target} is ${copied} bytes, expected ${bytes}`);
}
console.log(`copied entry.png (${bytes} bytes, ${size.width}x${size.height}) -> ${target}`);

// Width and height from a PNG's IHDR chunk (bytes 16..23), or null when the
// file is not a PNG. Reads only the header, never the pixel data.
function pngSize(buf: Buffer): { width: number; height: number } | null {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (buf.length < 24 || !sig.every((v, i) => buf[i] === v)) return null;
  if (buf.toString("ascii", 12, 16) !== "IHDR") return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}
