import assert from "node:assert/strict";
import { test } from "node:test";
import { parseTargetClientForm, targetClientListWhere, toWhatsappNumber } from "./target-clients";

test("toWhatsappNumber turns Egyptian mobiles into wa.me digits", () => {
  for (const raw of ["01012345678", "+20 101 234 5678", "00201012345678", "https://wa.me/201012345678"]) {
    assert.equal(toWhatsappNumber(raw), "201012345678");
  }
  assert.equal(toWhatsappNumber("+966501234567"), "966501234567");
});

test("toWhatsappNumber rejects landlines, short numbers and blanks", () => {
  for (const raw of ["0554410094", "0226822222", "20554410094", "15839", "0101234567", "", null, undefined]) {
    assert.equal(toWhatsappNumber(raw), null);
  }
});

test("targetClientListWhere combines filters and ignores unknown URL values", () => {
  assert.deepEqual(targetClientListWhere({ q: "", size: "4", area: "A1", branches: "none_found" }), {
    sizeLevel: 4,
    area: "A1",
    branches: "none_found",
  });
  assert.deepEqual(targetClientListWhere({ q: "", size: "9", status: "x", branches: "x", source: "x" }), {});
  assert.deepEqual(targetClientListWhere({ q: "", source: "estimate" }), {
    employeeCount: null,
    sizeLevel: { not: null },
  });
  assert.deepEqual(targetClientListWhere({ q: "", source: "estimate", size: "2" }), { employeeCount: null, sizeLevel: 2 });
});

test("parseTargetClientForm lets a known headcount decide the size level", () => {
  const parse = (o: Record<string, string>) => {
    const f = new FormData();
    for (const [k, v] of Object.entries({ companyName: "x", ...o })) f.set(k, v);
    return parseTargetClientForm(f);
  };
  for (const [n, level] of [["19", 1], ["20", 2], ["50", 3], ["200", 4], ["500", 5]] as const) {
    assert.equal(parse({ employeeCount: n, sizeLevel: "3" }).parsed.sizeLevel, level);
  }
  assert.equal(parse({ sizeLevel: "3" }).parsed.sizeLevel, 3);
  assert.equal(parse({}).parsed.sizeLevel, null);
  for (const n of ["0", "-5", "2.5", "abc"]) assert.ok(parse({ employeeCount: n }).errors.employeeCount);
  assert.ok(parse({ sizeLevel: "9" }).errors.sizeLevel);
});
