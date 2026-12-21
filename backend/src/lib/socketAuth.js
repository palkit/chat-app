import jwt from "jsonwebtoken";

function socketSecret() {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not configured");
  return process.env.JWT_SECRET + ":socket";
}

export function createSocketToken(userId) {
  return jwt.sign({ userId: String(userId) }, socketSecret(), {
    audience: "chat-socket",
    expiresIn: "60s",
  });
}

export function verifySocketToken(token) {
  const payload = jwt.verify(token, socketSecret(), { audience: "chat-socket" });
  if (typeof payload.userId !== "string" || !/^[a-f0-9]{24}$/i.test(payload.userId)) {
    throw new Error("Invalid user ID");
  }
  return payload.userId;
}
