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

async function sendEmailCodeWithGmailApi(email, code, config) {
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      refresh_token: config.refreshToken,
      grant_type: "refresh_token",
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!tokenResponse.ok) {
    const error = new Error("Could not authorize Gmail API request");
    error.status = 502;
    error.code = `gmail_oauth_${tokenResponse.status}`;
    throw error;
  }

  const { access_token: accessToken } = await tokenResponse.json();
  const message = [
    `From: ${config.sender}`,
    `To: ${email}`,
    "Subject: Your Chat App verification code",
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    `Your Chat App verification code is ${code}. It expires in 10 minutes.`,
  ].join("\r\n");
  const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ raw: Buffer.from(message, "utf8").toString("base64url") }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    const error = new Error("Gmail API could not send the verification email");
    error.status = 502;
    error.code = `gmail_send_${response.status}`;
    throw error;
  }
}

export async function sendEmailCode(email, code) {
  const gmailConfig = {
    clientId: process.env.GMAIL_CLIENT_ID,
    clientSecret: process.env.GMAIL_CLIENT_SECRET,
    refreshToken: process.env.GMAIL_REFRESH_TOKEN,
    sender: process.env.GMAIL_SENDER_EMAIL || process.env.SMTP_USER,
  };
  const hasGmailConfig = Boolean(
    gmailConfig.clientId || gmailConfig.clientSecret || gmailConfig.refreshToken || process.env.GMAIL_SENDER_EMAIL
  );
  if (hasGmailConfig) {
    if (!gmailConfig.clientId || !gmailConfig.clientSecret || !gmailConfig.refreshToken || !gmailConfig.sender) {
      const error = new Error("Gmail API credentials are incomplete");
      error.status = 503;
      throw error;
    }
    if (/[\r\n]/.test(gmailConfig.sender)) {
      const error = new Error("Gmail sender address is invalid");
      error.status = 503;
      throw error;
    }
    return sendEmailCodeWithGmailApi(email, code, gmailConfig);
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
