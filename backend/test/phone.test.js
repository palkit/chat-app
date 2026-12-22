import test from "node:test";
import assert from "node:assert/strict";
import { normalizePhone, startVerification, checkVerification } from "../src/lib/phone.js";

test("normalizes international numbers and rejects ambiguous input", () => {
  assert.equal(normalizePhone("+1 (202) 555-0123"), "+12025550123");
  assert.equal(normalizePhone("+91 98765 43210"), "+919876543210");
  for (const input of ["2025550123", "", null, {}, "call +12025550123", "+123"]) {
    assert.equal(normalizePhone(input), null);
  }
});

test("verification requires server credentials", async () => {
  const keys = ["TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_VERIFY_SERVICE_SID"];
  const saved = keys.map(key => process.env[key]);
  keys.forEach(key => delete process.env[key]);
  try {
    await assert.rejects(startVerification("+12025550123"), error => error.status === 503);
  } finally {
    keys.forEach((key, i) => saved[i] === undefined ? delete process.env[key] : process.env[key] = saved[i]);
  }
});

test("uses Twilio Verify request and check endpoints", async () => {
  const keys = ["TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_VERIFY_SERVICE_SID"];
  const saved = keys.map(key => process.env[key]);
  const originalFetch = globalThis.fetch;
  keys.forEach(key => process.env[key] = "test");
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return { ok: true, json: async () => ({ status: "approved" }) };
  };
  try {
    await startVerification("+12025550123");
    assert.equal((await checkVerification("+12025550123", "123456")).status, "approved");
    assert.match(calls[0].url, /\/Verifications$/);
    assert.equal(calls[0].options.body.get("Channel"), "sms");
    assert.match(calls[1].url, /\/VerificationCheck$/);
    assert.equal(calls[1].options.body.get("Code"), "123456");
  } finally {
    globalThis.fetch = originalFetch;
    keys.forEach((key, i) => saved[i] === undefined ? delete process.env[key] : process.env[key] = saved[i]);
  }
});
