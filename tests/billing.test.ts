import { test } from "node:test";
import assert from "node:assert/strict";
import { cents, expiry, active } from "../src/modules/billing/catalog";
test("precios en centavos exactos", () => {
  assert.equal(cents("199,90"), 19990);
  assert.equal(cents("0"), 0);
  for (const bad of ["", "-1", "1.234", "1e3"]) assert.throws(() => cents(bad));
});
test("la vigencia usa el calendario local y termina en el instante indicado", () => {
  const startsAt = new Date("2027-09-01T02:00:00Z");
  const endsAt = expiry(startsAt, "America/Merida", "HALF_YEARLY");
  assert.equal(endsAt.toISOString(), "2028-03-01T02:00:00.000Z");
  assert.equal(active({ startsAt, endsAt }, endsAt), false);
  assert.equal(active({ startsAt, endsAt }, startsAt), true);
});
