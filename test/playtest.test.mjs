import { once } from "node:events";
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { playtestServer } from "../scripts/playtest-server.mjs";

const fixture = {};

beforeEach(async () => {
  fixture.temporary = await mkdtemp(path.join(tmpdir(), "zombie-playtest-"));
  fixture.builds = path.join(fixture.temporary, "builds");
  fixture.results = path.join(fixture.temporary, "results");
  await mkdir(fixture.builds);
});

afterEach(async () => {
  if (fixture.server) {
    await new Promise((resolve, reject) => {
      fixture.server.close((error) => (error ? reject(error) : resolve()));
    });
    fixture.server = undefined;
  }
  await rm(fixture.temporary, { recursive: true, force: true });
});

async function addBuild(name) {
  const folder = path.join(fixture.builds, name);
  await mkdir(folder);
  await writeFile(path.join(folder, "index.html"), name);
  await symlink(
    path.join(fixture.temporary, "private.txt"),
    path.join(folder, "secret"),
  );
}

async function start() {
  fixture.server = await playtestServer(fixture.builds, fixture.results);
  fixture.server.listen(0, "127.0.0.1");
  await once(fixture.server, "listening");
  fixture.address = `http://127.0.0.1:${fixture.server.address().port}`;
}

async function newSession() {
  const response = await fetch(`${fixture.address}/session`, {
    method: "POST",
  });
  expect(response.status).toBe(201);
  return response.json();
}

function feedback(seed) {
  const replay = {
    version: 1,
    build: "build-id",
    settings: {},
    options: { traceable: true },
    seeds: [seed],
    initial: "hash",
    events: [{ kind: "frame", now: 1000, tick: 0, digest: "hash" }],
    log: [{ action: "Init", phase: "title", section: 0, squad: 3, score: 0 }],
  };
  return {
    raw: JSON.stringify(replay, undefined, 2),
    ratings: { tension: 1, loss: 2, choices: 4, again: 5 },
    comment: "Tough",
  };
}

async function getText(url) {
  const response = await fetch(url);
  return response.text();
}

async function fetchStatus(url, options) {
  const response = await fetch(url, options);
  return response.status;
}

async function postStatus(url, value) {
  const response = await post(url, value);
  return response.status;
}

function post(url, value) {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(value),
  });
}

test("serves only the assigned build and rejects traversal, including symlinks", async () => {
  await addBuild("Alpha");
  await writeFile(path.join(fixture.temporary, "private.txt"), "private");
  await start();
  const { id, runs } = await newSession();
  expect(runs).toBe(1);
  expect(await getText(fixture.address)).toContain("Start playtest");
  const route = `${fixture.address}/game/${id}/1/`;
  expect(await getText(route)).toBe("Alpha");
  for (const asset of [
    "%2e%2e%2fprivate.txt",
    "%5cprivate.txt",
    "%00",
    "%zz",
  ]) {
    expect(await fetchStatus(route + asset)).toBe(400);
  }
  for (const url of [
    route + "secret",
    route + "missing",
    `${fixture.address}/game/${id}/2/`,
  ]) {
    expect(await fetchStatus(url)).toBe(404);
  }
  expect(await fetchStatus(`${fixture.address}/builds/Alpha/`)).toBe(404);
});

test("validates the body and preserves the first complete upload", async () => {
  await addBuild("Alpha");
  await start();
  const { id, seed } = await newSession();
  const url = `${fixture.address}/result/${id}/1`;
  const result = feedback(seed);
  for (const value of [
    false,
    { ...result, raw: "broken" },
    { ...result, raw: "{}" },
    { ...result, ratings: { ...result.ratings, again: 1.5 } },
    feedback(-1),
    { ...result, comment: "x".repeat(2001) },
  ]) {
    expect(await postStatus(url, value)).toBe(400);
  }
  expect(
    await postStatus(url, { ...result, raw: " ".repeat(16 * 1024 * 1024) }),
  ).toBe(413);
  expect(await fetchStatus(url, { method: "POST", body: "bad" })).toBe(415);
  expect(await readdir(path.join(fixture.results, id))).toEqual([
    "session.json",
  ]);
  const repeats = await Promise.all([post(url, result), post(url, result)]);
  expect(repeats.map(({ status }) => status)).toEqual([204, 204]);
  const folder = path.join(fixture.results, id, "1");
  const metadata = await readFile(path.join(folder, "rating.json"), "utf8");
  expect(await postStatus(url, { ...result, comment: "Overwrite" })).toBe(409);
  expect(await readFile(path.join(folder, "rating.json"), "utf8")).toBe(
    metadata,
  );
  expect(await readFile(path.join(folder, "run.json"), "utf8")).toBe(
    result.raw,
  );
  expect(await readdir(path.join(fixture.results, id))).toEqual([
    "1",
    "session.json",
  ]);
});

test("records blind order and preference against the same seed", async () => {
  await addBuild("Alpha");
  await addBuild("Beta");
  await start();
  const session = await newSession();
  const { id, seed, runs } = session;
  expect(runs).toBe(2);
  expect(Object.keys(session)).toEqual(["id", "seed", "runs"]);
  const folder = path.join(fixture.results, id);
  const assignment = JSON.parse(
    await readFile(path.join(folder, "session.json"), "utf8"),
  );
  expect(assignment.seed).toBe(seed);
  expect(new Set(assignment.order)).toEqual(new Set(["Alpha", "Beta"]));
  const result = feedback(seed);
  const compared = {
    ...result,
    preference: "second",
    pairComment: "More tense",
  };
  const endpoint = `${fixture.address}/result/${id}`;
  expect(await postStatus(`${endpoint}/2`, compared)).toBe(404);
  expect(await postStatus(`${endpoint}/1`, result)).toBe(204);
  expect(await postStatus(`${endpoint}/2`, result)).toBe(400);
  expect(await postStatus(`${endpoint}/2`, compared)).toBe(204);
  for (const [index, build] of assignment.order.entries()) {
    const position = index + 1;
    const response = await fetch(
      `${fixture.address}/game/${id}/${position}/?trace&seed=${seed}`,
    );
    expect(await response.text()).toBe(build);
    const file = path.join(folder, String(position), "rating.json");
    const metadata = JSON.parse(await readFile(file, "utf8"));
    expect(metadata).toMatchObject({
      sessionId: id,
      seed,
      position,
      build,
      buildId: "build-id",
      ratings: result.ratings,
    });
    if (position === 2)
      expect(metadata).toMatchObject({
        preference: "second",
        pairComment: "More tense",
      });
  }
});

test("requires one or two build folders and a separate results folder", async () => {
  await expect(playtestServer(fixture.builds, fixture.results)).rejects.toThrow(
    "Put one or two builds",
  );
  await expect(
    playtestServer(fixture.builds, path.join(fixture.builds, "nested")),
  ).rejects.toThrow("Keep the results folder outside");
});
