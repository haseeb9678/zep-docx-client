import assert from "node:assert/strict";
import test from "node:test";
import { passesPasswordStrengthCheck } from "../src/features/auth/password-strength.ts";

test("accepts a sufficiently strong eight-character password and a longer passphrase", () => {
  assert.equal(passesPasswordStrengthCheck("S7#vLm9Q"), true);
  assert.equal(passesPasswordStrengthCheck("northstar lagoon cedar"), true);
});

test("rejects common passwords, keyboard sequences, repeated characters, and product names", () => {
  for (const password of ["Password1!", "Qwerty123!", "aaaaaaaaaaaaaaaaaaaa", "ZepDocx2026!"]) {
    assert.equal(passesPasswordStrengthCheck(password), false);
  }
});
