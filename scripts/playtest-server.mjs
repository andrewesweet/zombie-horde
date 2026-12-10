import { createHash, randomInt, randomUUID } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  realpath,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

// A full 60 Hz run measured 4.54 MB with upload encoding.
const limit = 16 * 1024 * 1024;
const scales = ["tension", "loss", "choices", "again"];
const mime = new Map([
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".json", "application/json"],
]);
const gameRoute = /^\/game\/([\da-f-]{36})\/([12])\/(.+)?$/u;
const resultRoute = /^\/result\/([\da-f-]{36})\/([12])$/u;

class RequestError extends Error {
  constructor(status) {
    super(`HTTP ${status}`);
    this.status = status;
  }
}

function requireRequest(condition, status = 400) {
  if (!condition) throw new RequestError(status);
}

function send(response, status, type, body) {
  response.writeHead(status, {
    "Content-Type": type,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  response.end(body);
}

async function read(file, encoding) {
  try {
    return await readFile(file, encoding);
  } catch (error) {
    if (["ENOENT", "ENOTDIR", "EISDIR"].includes(error.code))
      throw new RequestError(404);
    throw error;
  }
}

function json(text) {
  try {
    return JSON.parse(text);
  } catch {
    throw new RequestError(400);
  }
}

function pathname(request) {
  let decoded;
  try {
    decoded = decodeURIComponent(request.url.split("?", 1)[0]);
  } catch {
    throw new RequestError(400);
  }
  requireRequest(!/[\\\0]/u.test(decoded));
  requireRequest(
    decoded.split("/").every((part) => ![".", ".."].includes(part)),
  );
  return decoded;
}

async function body(request) {
  requireRequest(request.headers["content-type"] === "application/json", 415);
  requireRequest(Number(request.headers["content-length"] ?? 0) <= limit, 413);
  const chunks = [];
  let bytes = 0;
  const incoming = request.iterator({ destroyOnReturn: false });
  for await (const chunk of incoming) {
    bytes += chunk.length;
    requireRequest(bytes <= limit, 413);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function isObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isRating(value) {
  return Number.isSafeInteger(value) && value >= 1 && value <= 5;
}

function isComment(value) {
  return typeof value === "string" && value.length <= 2000;
}

function feedback(value, compare) {
  requireRequest(isObject(value));
  requireRequest(
    isObject(value.ratings) &&
      scales.every((key) => isRating(value.ratings[key])),
  );
  requireRequest(isComment(value.comment));
  if (compare) {
    requireRequest(
      ["first", "second", "no difference"].includes(value.preference),
    );
    requireRequest(isComment(value.pairComment));
  }
  return {
    ratings: Object.fromEntries(scales.map((key) => [key, value.ratings[key]])),
    comment: value.comment,
    ...(compare && {
      preference: value.preference,
      pairComment: value.pairComment,
    }),
  };
}

function hasReplayEntries(entries, validate) {
  return (
    Array.isArray(entries) &&
    entries.length > 0 &&
    entries.every((entry) => isObject(entry) && validate(entry))
  );
}

function isEvent({ kind, tick, digest }) {
  return (
    ["frame", "input", "scheduled", "stress"].includes(kind) &&
    Number.isSafeInteger(tick) &&
    typeof digest === "string"
  );
}

function isLogEntry({ action, phase, section, squad, score }) {
  return (
    typeof action === "string" &&
    typeof phase === "string" &&
    [section, squad, score].every((value) => Number.isSafeInteger(value))
  );
}

function replayBuild(raw, seed) {
  requireRequest(typeof raw === "string");
  const replay = json(raw);
  requireRequest(isObject(replay) && replay.version === 1);
  requireRequest(
    typeof replay.build === "string" &&
      replay.build.length > 0 &&
      replay.build.length <= 128,
  );
  requireRequest(
    isObject(replay.settings) && replay.options?.traceable === true,
  );
  requireRequest(
    typeof replay.initial === "string" && Array.isArray(replay.seeds),
  );
  requireRequest(replay.seeds[0] === seed);
  requireRequest(hasReplayEntries(replay.events, isEvent));
  requireRequest(hasReplayEntries(replay.log, isLogEntry));
  return replay.build;
}

function inside(directory, file) {
  return file.startsWith(directory + path.sep);
}

async function buildFile(file) {
  try {
    return await realpath(file);
  } catch (error) {
    if (["ENOENT", "ENOTDIR"].includes(error.code)) throw new RequestError(404);
    throw error;
  }
}

async function serveGame(response, root, asset = "index.html") {
  requireRequest(root, 404);
  const file = path.resolve(root, asset);
  requireRequest(inside(root, file), 404);
  const target = await buildFile(file);
  requireRequest(inside(root, target), 404);
  const type = mime.get(path.extname(file)) ?? "application/octet-stream";
  send(response, 200, type, await read(target));
}

async function openSession(results, builds) {
  const id = randomUUID();
  const order = [...builds];
  if (randomInt(2)) order.reverse();
  const seed = randomInt(2 ** 32);
  const directory = path.join(results, id);
  await mkdir(directory);
  await writeFile(
    path.join(directory, "session.json"),
    JSON.stringify({ seed, order }),
    { flag: "wx" },
  );
  return { id, seed, runs: order.length };
}

async function assignedRun(results, [sessionId, ordinal]) {
  const directory = path.join(results, sessionId);
  const { seed, order } = json(
    await read(path.join(directory, "session.json"), "utf8"),
  );
  const position = Number(ordinal);
  const build = order[position - 1];
  requireRequest(build, 404);
  return {
    directory,
    sessionId,
    position,
    build,
    seed,
    compare: order.length === 2 && position === 2,
  };
}

async function storeRun(directory, position, raw, metadata) {
  const destination = path.join(directory, String(position));
  const pending = await mkdtemp(path.join(directory, ".pending-"));
  try {
    await writeFile(path.join(pending, "run.json"), raw);
    await writeFile(
      path.join(pending, "rating.json"),
      JSON.stringify(metadata, undefined, 2),
    );
    // A completed directory is non-empty, so rename cannot replace it.
    await rename(pending, destination);
  } catch (error) {
    if (!["EEXIST", "ENOTEMPTY"].includes(error.code)) throw error;
    const saved = json(
      await read(path.join(destination, "rating.json"), "utf8"),
    );
    requireRequest(saved.uploadHash === metadata.uploadHash, 409);
  } finally {
    await rm(pending, { recursive: true, force: true });
  }
}

async function submit(request, response, run) {
  const text = await body(request);
  const value = json(text);
  const answers = feedback(value, run.compare);
  const buildId = replayBuild(value.raw, run.seed);
  const { directory, position, sessionId, seed, build } = run;
  if (run.compare) await read(path.join(directory, "1", "rating.json"));
  const uploadHash = createHash("sha256").update(text).digest("hex");
  await storeRun(directory, position, value.raw, {
    sessionId,
    position,
    seed,
    build,
    buildId,
    ...answers,
    time: new Date().toISOString(),
    uploadHash,
  });
  send(response, 204, "text/plain");
}

async function route(request, response, { builds, results, wrapper }) {
  const url = pathname(request);
  const isGet = request.method === "GET";
  if (isGet && url === "/") {
    send(response, 200, mime.get(".html"), wrapper);
    return;
  }
  if (url === "/session" && request.method === "POST") {
    const session = await openSession(results, builds.keys().toArray());
    send(response, 201, mime.get(".json"), JSON.stringify(session));
    return;
  }
  const pattern = isGet ? gameRoute : resultRoute;
  const match = pattern.exec(url);
  requireRequest(match, 404);
  const run = await assignedRun(results, match.slice(1));
  if (isGet) await serveGame(response, builds.get(run.build), match[3]);
  else {
    requireRequest(request.method === "POST", 405);
    await submit(request, response, run);
  }
}

export async function playtestServer(buildsFolder, resultsFolder) {
  const root = await realpath(buildsFolder);
  await mkdir(resultsFolder, { recursive: true });
  const results = await realpath(resultsFolder);
  if (results === root || inside(root, results))
    throw new Error("Keep the results folder outside the builds folder.");
  const builds = new Map();
  const entries = await readdir(root, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
    const folder = path.join(root, entry.name);
    await read(path.join(folder, "index.html"));
    builds.set(entry.name, folder);
  }
  if (![1, 2].includes(builds.size))
    throw new Error("Put one or two builds in the builds folder.");
  const wrapper = await readFile(new URL("playtest.html", import.meta.url));
  return createServer(async (request, response) => {
    try {
      await route(request, response, { builds, results, wrapper });
    } catch (error) {
      const status = error instanceof RequestError ? error.status : 500;
      if (status === 500) console.error(error);
      request.resume();
      send(response, status, "text/plain", `HTTP ${status}`);
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const {
    PLAYTEST_HOST = "127.0.0.1",
    PLAYTEST_PORT = "8080",
    PLAYTEST_BUILDS = "builds",
    PLAYTEST_RESULTS = "results",
  } = process.env;
  const server = await playtestServer(PLAYTEST_BUILDS, PLAYTEST_RESULTS);
  server.listen(Number(PLAYTEST_PORT), PLAYTEST_HOST, () => {
    console.log(
      `Playtest listening on ${PLAYTEST_HOST}:${server.address().port}`,
    );
  });
}
