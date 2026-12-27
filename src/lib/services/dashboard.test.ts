import assert from "node:assert/strict";
import { test } from "node:test";
import { Prisma } from "@prisma/client";
import { computeDashboard } from "./dashboard";

test("net cash flow subtracts project and company expenses", () => {
  const { financial } = computeDashboard({
    projects: [],
    clients: [],
    totalIncomeTransactions: new Prisma.Decimal(1000),
    totalProjectExpenses: new Prisma.Decimal(300),
    totalCompanyExpenses: new Prisma.Decimal(200),
  });
  assert.equal(financial.netCashFlow, "500.00");
});
