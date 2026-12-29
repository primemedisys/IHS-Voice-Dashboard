import test from "node:test";
import assert from "node:assert/strict";
import { activityForDirection } from "../src/overview-activity.js";

test("selects only the requested direction from separate recent lists", () => {
  const data = {
    recent_activity: [{ type: "outbound", name: "Recent" }],
    recent_activity_by_type: {
      inbound: [{ type: "inbound", name: "Earlier" }, { type: "outbound", name: "Unexpected" }],
      outbound: [{ type: "outbound", name: "Recent" }],
    },
  };
  assert.deepEqual(activityForDirection(data, "inbound"), [{ type: "inbound", name: "Earlier" }]);
  assert.deepEqual(activityForDirection(data, "outbound"), [{ type: "outbound", name: "Recent" }]);
});

test("supports older API responses and empty or invalid lists", () => {
  const data = { recent_activity: [{ type: "inbound" }, { type: "outbound" }] };
  assert.deepEqual(activityForDirection(data, "inbound"), [{ type: "inbound" }]);
  assert.deepEqual(activityForDirection(data, "outbound"), [{ type: "outbound" }]);
  assert.deepEqual(activityForDirection({ recent_activity_by_type: { inbound: [] } }, "inbound"), []);
  assert.deepEqual(activityForDirection({}, "outbound"), []);
});
