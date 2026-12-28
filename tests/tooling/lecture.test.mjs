import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, test } from "node:test";

import { goToLecture, LectureError } from "../../scripts/lib/lecture.mjs";

const cleanups = [];

afterEach(async () => {
  while (cleanups.length) await cleanups.pop()();
});

// A small, real Git project with two lecture tags and a setup script that only
// records that it ran.
async function createProject({ setupExitCode = 0 } = {}) {
  const root = await mkdtemp(join(tmpdir(), "lecture-command-"));
  cleanups.push(() => rm(root, { recursive: true, force: true }));

  // The student's own Git settings, including files they ignore everywhere.
  const home = join(root, ".git-home");
  await mkdir(home);
  await writeFile(join(home, "ignore"), "personal/\n.git-home/\n");
  await writeFile(
    join(home, "config"),
    `[core]\n\texcludesFile = ${join(home, "ignore").replaceAll("\\", "/")}\n[user]\n\tname = Student\n\temail = student@example.invalid\n`,
  );
  const env = {
    ...process.env,
    GIT_CONFIG_GLOBAL: join(home, "config"),
    GIT_CONFIG_NOSYSTEM: "1",
  };
  const git = (...args) =>
    execFileSync("git", args, { cwd: root, env, encoding: "utf8" }).trim();
  const write = async (path, contents) => {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), contents);
  };

  git("init", "--quiet", "--initial-branch=main");
  await write(".gitignore", "node_modules/\ndist/\n.env\n.env.test\nprivate/\n");
  await write("shop.txt", "shop at a02\n");
  await write(
    "scripts/setup.mjs",
    `import { writeFileSync } from "node:fs";\nwriteFileSync(".env.setup-ran", "yes");\nprocess.exitCode = ${setupExitCode};\n`,
  );
  git("add", ".");
  git("commit", "--quiet", "--message=a02");
  git("tag", "a02-start");
  await write("shop.txt", "shop at a09\n");
  await write("apps/api/main.txt", "api\n");
  git("add", ".");
  git("commit", "--quiet", "--message=a09");
  git("tag", "a09-start");

  const messages = [];
  const go = (...args) =>
    goToLecture(args, {
      root,
      env,
      ports: [],
      log: (message) => messages.push(message),
    });
  const read = (path) => readFile(join(root, path), "utf8");
  const has = (path) => existsSync(join(root, path));

  return { git, go, has, messages, read, root, write };
}

test("moves to the lecture's starting point and runs setup", async () => {
  const project = await createProject();

  await project.go("a02");

  assert.equal(await project.read("shop.txt"), "shop at a02\n");
  assert.equal(
    project.git("rev-parse", "HEAD"),
    project.git("rev-parse", "a02-start^{commit}"),
  );
  assert.ok(project.has(".env.setup-ran"));
  assert.match(project.messages.join("\n"), /A02, "Get it running"/);
});

test("accepts a capital letter and a missing zero", async () => {
  const project = await createProject();

  await project.go("A2");

  assert.equal(await project.read("shop.txt"), "shop at a02\n");
});

test("saves edited and new files, and they can be brought back", async () => {
  const project = await createProject();
  await project.write("shop.txt", "my version\n");
  await project.write("notes.txt", "my notes\n");

  await project.go("a02");

  assert.equal(project.has("notes.txt"), false);
  assert.match(project.git("stash", "list"), /before a02/);
  assert.match(project.messages.join("\n"), /before a02/);

  project.git("switch", "--quiet", "--detach", "a09-start");
  await rm(join(project.root, ".env.setup-ran"), { force: true });
  project.git("stash", "pop");
  assert.equal(await project.read("shop.txt"), "my version\n");
  assert.equal(await project.read("notes.txt"), "my notes\n");
});

test("keeps commits the student made without a branch", async () => {
  const project = await createProject();
  project.git("switch", "--quiet", "--detach", "a09-start");
  await project.write("shop.txt", "committed work\n");
  project.git("commit", "--quiet", "--all", "--message=mine");
  const commit = project.git("rev-parse", "HEAD");

  await project.go("a02");
  project.git("switch", "--quiet", "--detach", commit);
  await project.write("shop.txt", "more work\n");
  project.git("commit", "--quiet", "--all", "--message=more");
  await project.go("a02");

  assert.equal(project.git("rev-parse", "my-work-before-a02"), commit);
  assert.equal(
    project.git("rev-parse", "my-work-before-a02-2^"),
    commit,
  );
  assert.match(project.messages.join("\n"), /my-work-before-a02/);
});

test("removes build files, and the folders they would leave behind", async () => {
  const project = await createProject();
  await project.write("node_modules/thing/index.js", "");
  await project.write("apps/api/dist/main.js", "");
  await project.write("apps/admin/node_modules/thing/index.js", "");

  await project.go("a02");

  assert.equal(project.has("node_modules"), false);
  assert.equal(project.has("apps"), false);
});

test("keeps environment files and anything else Git ignores", async () => {
  const project = await createProject();
  await project.write(".env", "POSTGRES_PORT=5433\n");
  await project.write(".env.test", "test\n");
  await project.write("private/ideas.txt", "ideas\n");
  await project.write("personal/dist/keep.txt", "keep\n");

  await project.go("a02");

  assert.equal(await project.read(".env"), "POSTGRES_PORT=5433\n");
  assert.equal(await project.read(".env.test"), "test\n");
  assert.equal(await project.read("private/ideas.txt"), "ideas\n");
  assert.equal(await project.read("personal/dist/keep.txt"), "keep\n");
});

test("changes nothing when the lecture isn't valid or its tag is missing", async () => {
  const project = await createProject();
  await project.write("shop.txt", "my version\n");
  await project.write("node_modules/thing/index.js", "");

  await assert.rejects(project.go("a99"), LectureError);
  await assert.rejects(project.go("--help"), LectureError);
  await assert.rejects(project.go("a02", "a09"), LectureError);
  await assert.rejects(project.go("a14"), /git fetch --tags/);
  await assert.rejects(project.go("a01"), /pnpm run lecture a02/);

  assert.equal(await project.read("shop.txt"), "my version\n");
  assert.ok(project.has("node_modules/thing/index.js"));
  assert.equal(project.git("stash", "list"), "");
});

test("stops before touching anything during an unfinished merge", async () => {
  const project = await createProject();
  await project.write("node_modules/thing/index.js", "");
  project.git("switch", "--quiet", "--create", "other", "a02-start");
  await project.write("shop.txt", "clash\n");
  project.git("commit", "--quiet", "--all", "--message=clash");
  assert.throws(() => project.git("merge", "main"));

  await assert.rejects(project.go("a02"), /Finish or cancel/);

  assert.ok(project.has("node_modules/thing/index.js"));
});

test("asks the student to stop the apps first", async () => {
  const project = await createProject();
  const server = createServer().listen(0, "127.0.0.1");
  cleanups.push(() => new Promise((done) => server.close(done)));
  await new Promise((ready) => server.once("listening", ready));

  await assert.rejects(
    goToLecture(["a02"], {
      root: project.root,
      ports: [server.address().port],
      log: () => {},
    }),
    /Ctrl\+C/,
  );
  assert.equal(await project.read("shop.txt"), "shop at a09\n");
});

test("says how to carry on when setup fails, and still reports saved work", async () => {
  const project = await createProject({ setupExitCode: 1 });
  await project.write("shop.txt", "my version\n");

  await assert.rejects(project.go("a02"), /pnpm run setup/);

  assert.match(project.messages.join("\n"), /before a02/);
});

test("lists the lectures when none is given", async () => {
  const project = await createProject();

  await project.go();

  const output = project.messages.join("\n");
  assert.match(output, /a02 {2}Get it running/);
  assert.match(output, /a24 {2}Where you are now/);
  assert.equal(await project.read("shop.txt"), "shop at a09\n");
});
