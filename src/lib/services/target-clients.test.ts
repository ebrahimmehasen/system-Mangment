import assert from "node:assert/strict";
import { test } from "node:test";
import { toWhatsappNumber } from "./target-clients";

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
