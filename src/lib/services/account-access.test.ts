import assert from "node:assert/strict";
import { test } from "node:test";
import { isAccountActive } from "./account-access";

test("only admins and active employees keep access", () => {
  assert.equal(isAccountActive({ role: "admin", employeeProfile: null }), true);
  assert.equal(isAccountActive({ role: "employee", employeeProfile: { status: "active" } }), true);
  assert.equal(isAccountActive({ role: "employee", employeeProfile: { status: "inactive" } }), false);
  assert.equal(isAccountActive({ role: "employee", employeeProfile: null }), false);
});
