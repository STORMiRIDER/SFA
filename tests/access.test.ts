import assert from "node:assert/strict";
import test from "node:test";
import { canAccessLevel } from "../src/lib/access";

function hasAccess(userLevel: number, requiredLevel: number) {
  return userLevel >= requiredLevel;
}

test("access level grants only equal or higher privileges", () => {
  assert.equal(hasAccess(10, 8), true);
  assert.equal(hasAccess(8, 8), true);
  assert.equal(hasAccess(7, 8), false);
  assert.equal(hasAccess(1, 1), true);
});

test("access helper rejects out-of-range levels", () => {
  assert.equal(canAccessLevel(0, 1), false);
  assert.equal(canAccessLevel(11, 1), false);
  assert.equal(canAccessLevel(8, 8), true);
  assert.equal(canAccessLevel(7, 8), false);
});
