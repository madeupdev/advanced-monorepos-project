import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readdir, rm, rmdir } from "node:fs/promises";
import { connect } from "node:net";
import { dirname, join, relative, resolve } from "node:path";

const LECTURES = {
  a01: "The proof of concept",
  a02: "Get it running",
  a03: "Add Nx and change nothing else",
  a04: "Check what Nx worked out for you",
  a05: "When does code deserve a library?",
  a06: "Give each library a front door",
  a07: "Turn decisions into rules",
  a08: "Move the folder before the code",
  a09: "Move one endpoint",
  a10: "Move the rest and remove the old path",
  a11: "Yesterday's browser, today's API",
  a12: "Generate an app and keep what fits",
  a13: "Share the contract and the logo",
  a14: "Someone takes a shortcut",
  a15: "Start only what you need",
  a16: "Keep server settings out of the browser",
  a17: "Predict what a change affects",
  a18: "The cache hit that lied",
  a19: "The wrong base skips the right tests",
  a20: "A CI workflow that runs what's needed",
  a21: "What do we need to ship?",
  a22: "One commit isn't one release",
  a23: "Who owns this, and do we need another library?",
  a24: "Where you are now",
};

// Files the tools create, and can create again. Nothing else is ever deleted.
const GENERATED_NAMES = new Set([
  "node_modules",
  "dist",
  ".next",
  ".nx",
  "coverage",
  "playwright-report",
  "test-results",
  "next-env.d.ts",
]);
const GENERATED_PATHS = new Set(["generated/prisma"]);

const UNFINISHED_GIT_WORK = [
  "MERGE_HEAD",
  "CHERRY_PICK_HEAD",
  "REVERT_HEAD",
  "rebase-merge",
  "rebase-apply",
];

export class LectureError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = "LectureError";
  }
}

function readLecture(args) {
  const match = args.length === 1 && /^a(\d{1,2})$/iu.exec(args[0]);
  const id = match ? `a${match[1].padStart(2, "0")}` : undefined;

  if (!id || !Object.hasOwn(LECTURES, id)) {
    throw new LectureError(
      `There's no lecture called "${args.join(" ")}". Use a number from a02 to a24, such as "pnpm run lecture a09". Run "pnpm run lecture" to see the list.`,
    );
  }

  if (id === "a01") {
    throw new LectureError(
      'There\'s nothing to run in A01. For the first one you set up yourself, use "pnpm run lecture a02".',
    );
  }

  return id;
}

function isPortInUse(port) {
  return new Promise((done) => {
    const socket = connect({ host: "localhost", port });
    const finish = (inUse) => {
      socket.destroy();
      done(inUse);
    };
    socket.setTimeout(1_000, () => finish(false));
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
  });
}

export async function goToLecture(args, options = {}) {
  const root = resolve(options.root ?? process.cwd());
  const env = options.env ?? process.env;
  const log = options.log ?? console.log;
  const ports = options.ports ?? [3000, 3200, 3333];

  const tryGit = (...gitArgs) =>
    spawnSync("git", gitArgs, { cwd: root, env, encoding: "utf8" });
  const git = (...gitArgs) => {
    const result = tryGit(...gitArgs);

    if (result.status !== 0) {
      throw new LectureError(
        `"git ${gitArgs.join(" ")}" failed.\n${result.stderr || result.error?.message || ""}`.trim(),
        { cause: result.error },
      );
    }

    return result.stdout.trim();
  };

  if (args.length === 0) {
    log("Move this project to the start of a lecture:\n");
    for (const [id, title] of Object.entries(LECTURES)) log(`  ${id}  ${title}`);
    log('\nFor example: "pnpm run lecture a09". Your own changes are saved first.');
    return;
  }

  // Check everything before changing anything.
  const id = readLecture(args);
  const tag = `${id}-start`;
  const name = `${id.toUpperCase()}, "${LECTURES[id]}"`;

  if (tryGit("rev-parse", "--verify", "--quiet", `refs/tags/${tag}^{commit}`).status !== 0) {
    throw new LectureError(
      `This copy of the project doesn't have the "${tag}" tag. Run "git fetch --tags" and try again.`,
    );
  }

  const unfinished =
    git("diff", "--name-only", "--diff-filter=U") !== "" ||
    UNFINISHED_GIT_WORK.some((file) =>
      existsSync(resolve(root, git("rev-parse", "--git-path", file))),
    );

  if (unfinished) {
    throw new LectureError(
      "Git is in the middle of a merge or a rebase. Finish or cancel it, then try again.",
    );
  }

  for (const port of ports) {
    if (await isPortInUse(port)) {
      throw new LectureError(
        `Something is using port ${port}, probably "pnpm dev". Stop it with Ctrl+C in its terminal, then try again.`,
      );
    }
  }

  await removeGeneratedFiles(root, { env, tryGit });

  const saved = [];

  // Commits made without a branch would be hard to find again.
  const onBranch = tryGit("symbolic-ref", "--quiet", "HEAD").status === 0;

  if (!onBranch && git("for-each-ref", "--count=1", "--contains=HEAD") === "") {
    let branch = `my-work-before-${id}`;

    for (let number = 2; tryGit("rev-parse", "--verify", "--quiet", `refs/heads/${branch}`).status === 0; number += 1) {
      branch = `my-work-before-${id}-${number}`;
    }

    git("branch", branch);
    saved.push(`Your commits are on the branch "${branch}".`);
  }

  if (git("status", "--porcelain") !== "") {
    git("stash", "push", "--include-untracked", "--message", `before ${id}`);
    saved.push(
      `Your changes are saved in Git as "before ${id}". To see them, run "git stash show --include-untracked -p". To bring them back, run "git stash pop".`,
    );
  }

  for (const message of saved) log(message);

  git("switch", "--detach", tag);
  log(`The code is now at the start of ${name}. Running setup.\n`);

  // Run the file directly, because pnpm scripts differ between lectures.
  const setup = spawnSync(process.execPath, [join("scripts", "setup.mjs")], {
    cwd: root,
    env,
    stdio: "inherit",
  });

  if (setup.status !== 0) {
    throw new LectureError(
      `The code is at the start of ${id.toUpperCase()}, but setup didn't finish. Fix the problem above, then run "pnpm run setup".`,
      { cause: setup.error },
    );
  }

  log(`\nReady for ${name}.`);
  for (const message of saved) log(message);
}

async function removeGeneratedFiles(root, { env, tryGit }) {
  // Nx keeps a background process with its files open.
  const nx = join(root, "node_modules", "nx", "bin", "nx.js");

  if (existsSync(nx)) {
    spawnSync(process.execPath, [nx, "daemon", "--stop"], {
      cwd: root,
      env,
      stdio: "ignore",
      timeout: 15_000,
    });
  }

  // An ignored folder that isn't on the list may be the student's own.
  const isIgnored = (path) =>
    tryGit("check-ignore", "--quiet", "--", path).status === 0;

  async function visit(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const absolute = join(directory, entry.name);
      const path = relative(root, absolute).replaceAll("\\", "/");

      if (entry.name === ".git") continue;

      const generated =
        GENERATED_NAMES.has(entry.name) ||
        GENERATED_PATHS.has(path) ||
        entry.name.endsWith(".tsbuildinfo");

      if (generated) {
        if (tryGit("ls-files", "--", path).stdout.trim() !== "") continue;
        await rm(absolute, { recursive: true, force: true, maxRetries: 3 });
        await removeEmptyParents(dirname(absolute));
      } else if (entry.isDirectory() && !isIgnored(path)) {
        await visit(absolute);
      }
    }
  }

  async function removeEmptyParents(directory) {
    while (directory !== root && (await readdir(directory)).length === 0) {
      await rmdir(directory);
      directory = dirname(directory);
    }
  }

  await visit(root);
}
