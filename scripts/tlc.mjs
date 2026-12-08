import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

const url =
  "https://github.com/tlaplus/tlaplus/releases/download/v1.7.4/tla2tools.jar";
const sha256 =
  "936a262061c914694dfd669a543be24573c45d5aa0ff20a8b96b23d01e050e88";
const jar = path.resolve("node_modules/.cache/tlc/tla2tools-1.7.4.jar");

function verify(bytes, source) {
  const digest = createHash("sha256").update(bytes).digest("hex");
  if (digest !== sha256) throw new Error(`Unexpected TLC jar from ${source}`);
}

// Only verified bytes reach the cache, and the rename leaves no partial jar.
async function download() {
  const response = await fetch(url);
  const bytes = Buffer.from(await response.arrayBuffer());
  verify(bytes, url);
  mkdirSync(path.dirname(jar), { recursive: true });
  const partial = `${jar}.${String(process.pid)}`;
  writeFileSync(partial, bytes);
  renameSync(partial, jar);
}

async function ensureJar() {
  if (!existsSync(jar)) await download();
  verify(readFileSync(jar), `${jar}: delete it`);
}

const { JAVA_HOME } = process.env;
const java = JAVA_HOME ? path.join(JAVA_HOME, "bin", "java") : "java";

export async function tlc(directory, options, stdio = "inherit") {
  await ensureJar();
  const arguments_ = ["-XX:+UseParallelGC", "-cp", jar, "tlc2.TLC"];
  execFileSync(java, [...arguments_, "-workers", "1", ...options], {
    cwd: directory,
    stdio,
  });
}
