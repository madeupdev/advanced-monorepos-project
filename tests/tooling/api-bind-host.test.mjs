import assert from "node:assert/strict";
import test from "node:test";
import { readApiBindHost } from "../../apps/api/src/app/config.ts";

test("the API listens only on this computer unless told otherwise", () => {
  assert.equal(readApiBindHost({}), "127.0.0.1");
});

test("a container can make the API listen on every address", () => {
  assert.equal(readApiBindHost({ API_HOST: "0.0.0.0" }), "0.0.0.0");
});

test("any other address is rejected", () => {
  assert.throws(() => readApiBindHost({ API_HOST: "example.com" }), /API_HOST/);
});
