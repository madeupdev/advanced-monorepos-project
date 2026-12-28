import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { watch } from "node:fs";
import test from "node:test";
import { promisify } from "node:util";
import { inspectAffectedSelection } from "./affected-selection-fixtures.mjs";

const exec = promisify(execFile);

const leafProjects = [
  "@madeup-video/api",
  "@madeup-video/api-e2e",
  "@madeup-video/database",
  "@madeup-video/rental-domain",
  "@madeup-video/repository-tooling",
  "@madeup-video/storefront",
  "@madeup-video/admin-e2e",
].sort();

const sharedContractProjects = [
  "@madeup-video/admin",
  "@madeup-video/admin-e2e",
  "@madeup-video/api",
  "@madeup-video/api-e2e",
  "@madeup-video/contracts",
  "@madeup-video/database",
  "@madeup-video/repository-tooling",
  "@madeup-video/storefront",
].sort();

const allProjects = [
  "@madeup-video/admin",
  "@madeup-video/admin-e2e",
  "@madeup-video/api",
  "@madeup-video/api-e2e",
  "@madeup-video/contracts",
  "@madeup-video/database",
  "@madeup-video/migrations",
  "@madeup-video/rental-domain",
  "@madeup-video/repository-tooling",
  "@madeup-video/storefront",
  "@madeup-video/testing",
  "@madeup-video/ui",
].sort();

test("selects the narrow rental-domain consumer closure and its unit validation", async () => {
  const selection = await inspectAffectedSelection("libs/rental-domain/src/index.ts");

  assert.deepEqual(selection.projects, leafProjects);
  assert.deepEqual(selection.tasks, ["@madeup-video/storefront:test:unit"]);
});

test("expands a contracts change to every consumer closure and its unit validation", async () => {
  const selection = await inspectAffectedSelection("libs/contracts/src/index.ts");

  assert.deepEqual(selection.projects, sharedContractProjects);
  assert.deepEqual(selection.tasks, ["@madeup-video/storefront:test:unit"]);
});

test("treats a root Nx configuration change as repository-wide", async () => {
  const selection = await inspectAffectedSelection("nx.json");

  assert.deepEqual(selection.projects, allProjects);
  assert.deepEqual(selection.tasks, ["@madeup-video/storefront:test:unit"]);
});

test("lists what each change has to ship", async () => {
  const cases = [
    ["prisma/schema.prisma", ["api", "migrations", "storefront"]],
    ["prisma.config.ts", ["api", "migrations", "storefront"]],
    ["libs/contracts/src/index.ts", ["admin", "api", "storefront"]],
    ["apps/admin/src/main.tsx", ["admin"]],
    ["README.md", []],
  ];

  for (const [file, expected] of cases) {
    const { stdout } = await exec(
      "pnpm",
      ["exec", "nx", "show", "projects", "--affected", `--files=${file}`, "--withTarget=docker:build", "--json"],
      {
        cwd: new URL("../../", import.meta.url),
        encoding: "utf8",
        env: { ...process.env, NX_DAEMON: "false", NX_NO_CLOUD: "true" },
      },
    );
    const shipped = JSON.parse(stdout).map((name) => name.replace("@madeup-video/", ""));

    assert.deepEqual(shipped.sort(), expected, file);
  }
});

test("inspects affected selection without writing the tracked input", async () => {
  const events = [];
  const watcher = watch(new URL("../../libs/rental-domain/src/index.ts", import.meta.url));
  watcher.on("change", (event) => events.push(event));
  try {
    await inspectAffectedSelection("libs/rental-domain/src/index.ts");
    assert.deepEqual(events, []);
  } finally {
    watcher.close();
  }
});
