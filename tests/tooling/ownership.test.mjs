import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");

async function projectDirectories() {
  const nested = await Promise.all(
    ["apps", "libs"].map(async (group) =>
      (await readdir(new URL(`${group}/`, root))).map((name) => `${group}/${name}`),
    ),
  );

  return [...nested.flat(), "prisma", "tests/tooling"].filter((directory) =>
    existsSync(new URL(`${directory}/project.json`, root)),
  );
}

test("every project names an owner, a reviewer and a responsibility", async () => {
  const [codeowners, documentation, directories] = await Promise.all([
    read(".github/CODEOWNERS"),
    read("docs/architecture/ownership.md"),
    projectDirectories(),
  ]);
  const reviewers = codeowners.split("\n");

  assert.equal(directories.length, 12);

  for (const directory of directories) {
    const project = JSON.parse(await read(`${directory}/project.json`));
    const [owner] = project.metadata?.owners ?? [];

    assert.ok(owner, `${project.name} needs an owner in its metadata`);
    assert.ok(reviewers.includes(`/${directory}/ @${owner}`), `CODEOWNERS must cover ${directory}`);
    assert.ok(documentation.includes(`| ${project.name} |`), `Document ${project.name}`);
  }
});
