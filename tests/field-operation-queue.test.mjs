import assert from "node:assert/strict";
import test from "node:test";
import {
  coalesceFieldOperations,
  FieldSaveScheduler,
} from "../src/features/fields/field-operation-queue.ts";

const clientId = "client-field";
const fieldId = "existing-field";
const field = {
  recipientId: "recipient",
  type: "TEXT",
  label: null,
  placeholder: null,
  pageNumber: 1,
  x: 0.1,
  y: 0.2,
  width: 0.25,
  height: 0.05,
  required: true,
  readOnly: false,
  valueSource: "MANUAL",
  configuration: {},
  radioGroupId: null,
};

test("coalesces edits into an unsent create and cancels create-delete pairs", () => {
  const created = { operation: "CREATE", clientId, field };
  const moved = { operation: "UPDATE", field: { ...field, id: clientId, x: 0.4 } };

  assert.deepEqual(coalesceFieldOperations([created], moved), [{
    operation: "CREATE",
    clientId,
    field: { ...field, x: 0.4 },
  }]);
  assert.deepEqual(coalesceFieldOperations([created], { operation: "DELETE", id: clientId }), []);
});

test("coalesces existing field updates and lets delete supersede them", () => {
  const first = { operation: "UPDATE", field: { ...field, id: fieldId, x: 0.3 } };
  const latest = { operation: "UPDATE", field: { ...field, id: fieldId, y: 0.5 } };
  const merged = coalesceFieldOperations([first], latest);

  assert.equal(merged.length, 1);
  assert.deepEqual(merged[0], latest);
  assert.deepEqual(coalesceFieldOperations(merged, { operation: "DELETE", id: fieldId }), [
    { operation: "DELETE", id: fieldId },
  ]);
});

test("debounces edits but flushes by the maximum wait", (t) => {
  const flushes = [];
  const scheduler = new FieldSaveScheduler();
  t.mock.timers.enable({ apis: ["setTimeout"] });

  scheduler.schedule(() => flushes.push(true));
  for (let elapsed = 0; elapsed < 2_800; elapsed += 700) {
    t.mock.timers.tick(700);
    scheduler.schedule(() => flushes.push(true));
  }
  t.mock.timers.tick(199);
  assert.equal(flushes.length, 0);
  t.mock.timers.tick(1);
  assert.equal(flushes.length, 1);
  t.mock.timers.reset();
});
