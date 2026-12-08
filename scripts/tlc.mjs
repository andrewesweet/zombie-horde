import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const url =
  "https://github.com/tlaplus/tlaplus/releases/download/v1.7.4/tla2tools.jar";
const sha256 =
  "936a262061c914694dfd669a543be24573c45d5aa0ff20a8b96b23d01e050e88";
const jar = path.resolve("node_modules/.cache/tlc/tla2tools-1.7.4.jar");

async function download() {
  const response = await fetch(url);
  mkdirSync(path.dirname(jar), { recursive: true });
  writeFileSync(jar, Buffer.from(await response.arrayBuffer()));
}

function verify() {
  const digest = createHash("sha256").update(readFileSync(jar)).digest("hex");
  if (digest !== sha256) throw new Error(`Unexpected TLC jar: delete ${jar}`);
}

async function ensureJar() {
  if (!existsSync(jar)) await download();
  verify();
}

const java = path.join(process.env.JAVA_HOME ?? "/usr", "bin", "java");

export async function tlc(directory, options) {
  await ensureJar();
  const arguments_ = ["-XX:+UseParallelGC", "-cp", jar, "tlc2.TLC"];
  execFileSync(java, [...arguments_, "-workers", "1", ...options], {
    cwd: directory,
    stdio: "inherit",
  });
}
