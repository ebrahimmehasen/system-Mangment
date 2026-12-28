import assert from "node:assert/strict";
import { test } from "node:test";
import { generateTempPassword } from "./temp-password";

test("temporary passwords are readable, long enough and not repeated", () => {
  const all = Array.from({ length: 500 }, generateTempPassword);
  for (const p of all) assert.match(p, /^([A-HJ-NP-Z][a-kmnp-z][2-9][a-kmnp-z](-|$)){3}$/);
  assert.equal(new Set(all).size, all.length);
});
