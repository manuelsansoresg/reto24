import { test } from "node:test";
import assert from "node:assert/strict";
import { dueDate, snapshot } from "../src/modules/billing/terms";
import { hashPassword, verify } from "../src/modules/accounts/password";
test("renovaciones conservan el día original", () => {
  assert.equal(dueDate("2028-01-31", "MONTHLY"), "2028-02-29");
  assert.equal(dueDate("2028-01-31", "MONTHLY", 2), "2028-03-31");
  assert.equal(dueDate("2026-08-31", "HALF_YEARLY"), "2027-02-28");
  assert.equal(dueDate("2028-02-29", "YEARLY"), "2029-02-28");
});
test("las condiciones contratadas se conservan y las tarifas inactivas se rechazan", () => {
  const offer = {
    period: "YEARLY",
    amountMinor: 12000,
    currency: "MXN",
    enabled: true,
    plan: { name: "Familiar", modules: ["missions"], maxChildren: 2 },
  };
  const terms = snapshot(offer);
  offer.plan.modules.push("reports");
  offer.amountMinor = 999;
  assert.deepEqual(terms.plan.modules, ["missions"]);
  assert.equal(terms.amountMinor, 12000);
  assert.throws(() => snapshot({ ...offer, enabled: false }));
});
test("solo la contraseña correcta se acepta", async () => {
  const hash = await hashPassword("test-only-secret");
  assert.ok(await verify("test-only-secret", hash));
  assert.ok(!(await verify("wrong", hash)));
});
