import { goToLecture } from "./lib/lecture.mjs";

try {
  await goToLecture(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
