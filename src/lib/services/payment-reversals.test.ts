import assert from "node:assert/strict";
import { test } from "node:test";
import { Prisma } from "@prisma/client";
import { isPastDay } from "@/lib/datetime";
import { computeReversal } from "./payment-reversals";

const D = (v: string) => new Prisma.Decimal(v);
const payment = { amountOriginal: D("100"), exchangeRateToEgp: D("49.333333"), amountEgp: D("4933.33") };
const show = (r: ReturnType<typeof computeReversal>) =>
  "error" in r ? "error" : `${r.amountOriginal.toFixed(2)} ${r.amountEgp.toFixed(2)}`;

test("a void takes out the whole payment", () => {
  assert.equal(show(computeReversal(payment, [])), "100.00 4933.33");
});

test("partial refunds add up to exactly the original EGP amount", () => {
  const first = computeReversal(payment, [], D("33.33"));
  assert.equal(show(first), "33.33 1644.28");
  const previous = [{ amountOriginal: D("-33.33"), amountEgp: D("-1644.28") }];
  assert.equal(show(computeReversal(payment, previous)), "66.67 3289.05");
});

test("cannot take out more than what is left", () => {
  assert.equal(show(computeReversal(payment, [], D("100.01"))), "error");
  const all = [{ amountOriginal: D("-100"), amountEgp: D("-4933.33") }];
  assert.equal(show(computeReversal(payment, all)), "error");
});

test("a date is late only from the next Cairo day", () => {
  const due = new Date("2026-12-27T00:00:00Z");
  assert.equal(isPastDay(due, new Date("2026-12-27T21:59:00Z")), false); // 23:59 Cairo
  assert.equal(isPastDay(due, new Date("2026-12-27T22:01:00Z")), true); // 00:01 next day
});
