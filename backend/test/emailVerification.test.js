import test from "node:test";
import assert from "node:assert/strict";
import { normalizeEmail, emailDigest, makeEmailProof, validEmailProof } from "../src/lib/emailVerification.js";

test("normalizes and validates email addresses", () => {
  assert.equal(normalizeEmail(" Test@Example.com "), "test@example.com");
  for (const value of ["bad", null, {}, "a@b", "a b@example.com"]) assert.equal(normalizeEmail(value), null);
});

test("email proofs are bound to the address and reject tampering", () => {
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "test-secret-for-email-verification";
  try {
    const proof = makeEmailProof("test@example.com");
    assert.equal(validEmailProof(proof, "test@example.com"), true);
    assert.equal(validEmailProof(proof, "other@example.com"), false);
    assert.equal(validEmailProof(proof + "x", "test@example.com"), false);
    assert.notEqual(emailDigest("test@example.com", "123456"), emailDigest("other@example.com", "123456"));
  } finally {
    if (previous === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous;
  }
});
