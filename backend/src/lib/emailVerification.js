import { createHmac, randomInt } from "crypto";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";

export function normalizeEmail(value) {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

function secret() {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not configured");
  return process.env.JWT_SECRET + ":email-signup";
}

export const makeEmailCode = () => String(randomInt(100000, 1000000));
export const emailDigest = (email, code) =>
  createHmac("sha256", secret()).update(JSON.stringify([email, code])).digest("hex");

export function makeEmailProof(email) {
  return jwt.sign({ email }, secret(), { audience: "signup-email", expiresIn: "15m" });
}

export function validEmailProof(proof, email) {
  try {
    const payload = jwt.verify(proof, secret(), { audience: "signup-email", algorithms: ["HS256"] });
    return payload.email === email;
  } catch { return false; }
}

async function sendEmailCodeViaRelay(email, code) {
  const { EMAIL_RELAY_URL, EMAIL_RELAY_SECRET } = process.env;
  if (!EMAIL_RELAY_URL || !EMAIL_RELAY_SECRET) {
    const error = new Error("Email relay is not configured");
    error.status = 503;
    throw error;
  }

  const timestamp = Date.now();
  const signature = createHmac("sha256", EMAIL_RELAY_SECRET)
    .update(`${timestamp}\n${email}\n${code}`)
    .digest("hex");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(EMAIL_RELAY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, code, timestamp, signature }),
      signal: controller.signal,
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || result?.ok !== true) {
      throw new Error("Email relay rejected the request");
    }
  } catch {
    const error = new Error("Could not send verification email");
    error.status = 502;
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function sendEmailCode(email, code) {
  if (process.env.EMAIL_RELAY_URL || process.env.EMAIL_RELAY_SECRET) {
    return sendEmailCodeViaRelay(email, code);
  }

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS || !SMTP_FROM) {
    const error = new Error("Email verification is not configured");
    error.status = 503;
    throw error;
  }
  const port = Number(SMTP_PORT);
  const transport = nodemailer.createTransport({
    host: SMTP_HOST, port, secure: port === 465, requireTLS: port !== 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 10000, socketTimeout: 10000,
  });
  await transport.sendMail({
    from: SMTP_FROM, to: email, subject: "Your Chat App verification code",
    text: `Your Chat App verification code is ${code}. It expires in 10 minutes.`,
  });
}
