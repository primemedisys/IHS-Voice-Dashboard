import test from "node:test";
import assert from "node:assert/strict";
import { canRecheckCalls } from "../src/person-deletion.js";

test("offers a status recheck only for a patient's unfinished-call conflict", () => {
  const unfinished = { status: 409, message: "A call may still be in progress. Try again after it ends." };
  assert.equal(canRecheckCalls("patient", unfinished), true);
  assert.equal(canRecheckCalls("caller", unfinished), false);
  assert.equal(canRecheckCalls("patient", { status: 409, message: "A reminder call is in progress." }), false);
  assert.equal(canRecheckCalls("patient", { status: 503, message: unfinished.message }), false);
  assert.equal(canRecheckCalls("patient", null), false);
});
