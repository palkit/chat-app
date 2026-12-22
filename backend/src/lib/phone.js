import { parsePhoneNumberFromString } from "libphonenumber-js";

export function normalizePhone(value) {
  if (typeof value !== "string" || !value.trim().startsWith("+")) return null;
  const phone = parsePhoneNumberFromString(value.trim(), { extract: false });
  return phone?.isValid() ? phone.number : null;
}

async function verifyRequest(endpoint, fields) {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_VERIFY_SERVICE_SID } = process.env;
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_VERIFY_SERVICE_SID) {
    const error = new Error("Phone verification is not configured");
    error.status = 503;
    throw error;
  }
  const response = await fetch(
    `https://verify.twilio.com/v2/Services/${TWILIO_VERIFY_SERVICE_SID}/${endpoint}`,
    {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams(fields),
      signal: AbortSignal.timeout(10000),
    }
  );
  if (!response.ok) {
    let message = "Could not contact the verification service. Try again.";
    let status = 502;
    if (response.status === 429) {
      message = "Too many attempts. Try again later.";
      status = 429;
    } else if (response.status === 401 || response.status === 403) {
      message = "Phone verification service is unavailable. Contact the administrator.";
      status = 503;
    } else if (endpoint === "VerificationCheck" && (response.status === 404 || response.status === 400)) {
      message = "Code is invalid or expired. Request a new code.";
      status = 400;
    } else if (response.status === 400) {
      message = "Could not send SMS. Check the number and Twilio account restrictions.";
      status = 400;
    }
    const error = new Error(message);
    error.status = status;
    throw error;
  }
  return response.json();
}

export const startVerification = (phone) => verifyRequest("Verifications", { To: phone, Channel: "sms" });
export const checkVerification = (phone, code) => verifyRequest("VerificationCheck", { To: phone, Code: code });
