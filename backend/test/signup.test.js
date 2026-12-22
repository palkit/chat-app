import test from "node:test";
import assert from "node:assert/strict";
import { signup, requestSignupCode } from "../src/controllers/auth.controller.js";

function responseRecorder() {
  return {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

test("signup rejects accounts without a verified phone code", async () => {
  for (const extra of [{}, { phone: "+919876543210" }, { phone: "invalid", code: "123456" }]) {
    const res = responseRecorder();
    await signup({ body: { fullName: "Test", email: "test@example.com", password: "password123", ...extra } }, res);
    assert.equal(res.statusCode, 400);
  }
});

test("signup code request rejects invalid international numbers", async () => {
  const res = responseRecorder();
  await requestSignupCode({ body: { phone: "invalid" } }, res);
  assert.equal(res.statusCode, 400);
});
