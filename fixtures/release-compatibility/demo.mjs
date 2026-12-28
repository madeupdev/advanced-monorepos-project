import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import "dotenv/config";
import pg from "pg";

import { startApi } from "./api.mjs";

const versions = ["old", "new"];
const changes = ["rename", "expand", "contract"];
const [command, change] = process.argv.slice(2);

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is missing. Run pnpm run setup first.");
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

// Everything lives in its own schema, so the shop's tables are never touched.
async function reset() {
  await pool.query(`
    DROP SCHEMA IF EXISTS release_demo CASCADE;
    CREATE SCHEMA release_demo;
    CREATE TABLE release_demo.titles (id integer PRIMARY KEY, name text NOT NULL);
    INSERT INTO release_demo.titles VALUES (1, 'The Last Reel');
  `);
}

async function apply(name) {
  if (!changes.includes(name)) {
    throw new Error(`Choose a change: ${changes.join(", ")}.`);
  }
  await pool.query(await readFile(new URL(`changes/${name}.sql`, import.meta.url), "utf8"));
}

// Runs every step and stops with an error if either API answers unexpectedly.
async function check() {
  const servers = await Promise.all(
    versions.map((version) => startApi({ version, port: 0, pool })),
  );
  const statuses = () =>
    Promise.all(
      servers.map(async (server) => {
        const response = await fetch(`http://127.0.0.1:${server.address().port}`);
        await response.text();
        return response.status;
      }),
    );
  const expect = async (step, expected) => {
    const actual = await statuses();
    console.log(`${step.padEnd(28)} old API ${actual[0]}   new API ${actual[1]}`);
    assert.deepEqual(actual, expected, step);
  };

  try {
    await reset();
    await expect("before any change", [200, 500]);
    await apply("rename");
    await expect("renamed in one step", [500, 200]);
    await reset();
    await apply("expand");
    await expect("expanded", [200, 200]);
    await apply("contract");
    await expect("contracted", [500, 200]);
  } finally {
    await pool.query("DROP SCHEMA IF EXISTS release_demo CASCADE");
    for (const server of servers) server.close();
  }
}

try {
  if (command === "start") {
    await reset();
    await startApi({ version: "old", port: 4001, pool });
    await startApi({ version: "new", port: 4002, pool });
    console.log("Old API: http://127.0.0.1:4001\nNew API: http://127.0.0.1:4002");
  } else {
    if (command === "change") {
      await apply(change);
      console.log(`Applied ${change}.`);
    } else if (command === "reset") {
      await reset();
      console.log("Back to the starting table.");
    } else if (command === "check") {
      await check();
    } else {
      throw new Error("Choose a command: start, change <name>, reset, check.");
    }
    await pool.end();
  }
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
