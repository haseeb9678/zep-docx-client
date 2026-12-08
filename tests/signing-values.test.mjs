import assert from "node:assert/strict";
import { test } from "node:test";
import { fieldProgress, initialDraft, toUpdate, displayedValue } from "../src/features/signing/signing-values.ts";

const field = (type, extra = {}) => ({
  type, fieldId: type, required: true, readOnly: false, valueSource: "MANUAL", assignedToViewer: true,
  value: null, status: "DRAFT", ...extra,
});
const progress = (...fields) =>
  fieldProgress(fields, Object.fromEntries(fields.map((item) => [item.fieldId, initialDraft(item)])));

test("progress checks invalid typed values, zero, unchecked boxes and issued signature artifacts", () => {
  const result = progress(field("NUMBER", { value: 0 }), field("EMAIL", { value: "invalid" }),
    field("DATE", { value: "2026-02-30" }), field("CHECKBOX", { value: false }),
    field("SIGNATURE", { signatureArtifactId: "artifact" }), field("INITIALS"));
  assert.equal(result.total, 6);
  assert.equal(result.completed, 2);
  assert.deepEqual(result.invalid.map(({ type }) => type), ["EMAIL", "DATE"]);
});

test("progress counts a radio group once and excludes optional, other recipient and system fields", () => {
  const result = progress(
    field("RADIO", { fieldId: "option1", radioGroupId: "group", required: false, value: "A", configuration: { optionValue: "A" } }),
    field("RADIO", { fieldId: "option2", radioGroupId: "group", configuration: { optionValue: "B" } }),
    field("TEXT", { assignedToViewer: false }), field("DATE_SIGNED", { valueSource: "SYSTEM" }),
    field("TEXTAREA", { required: false }),
  );
  assert.equal(result.total, 1);
  assert.equal(result.completed, 1);
  assert.equal(progress(field("TEXT", { required: false })).total, 0);
});

test("zero remains a number, clears become null, and configured options show their label", () => {
  assert.deepEqual(toUpdate(field("NUMBER"), { input: "0" }), { fieldId: "NUMBER", value: 0 });
  assert.deepEqual(toUpdate(field("EMAIL"), { input: "" }), { fieldId: "EMAIL", value: null });
  assert.equal(displayedValue(field("DROPDOWN", { configuration: { options: [{ value: "aa", label: "Option A" }] } }), { input: "aa" }), "Option A");
});
