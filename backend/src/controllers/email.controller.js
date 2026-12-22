import EmailChallenge from "../models/emailChallenge.model.js";
import User from "../models/user.model.js";
import { normalizeEmail, makeEmailCode, emailDigest, makeEmailProof, sendEmailCode } from "../lib/emailVerification.js";

export const lookupEmail = async (req, res) => {
  const email = normalizeEmail(req.body.email);
  if (!email) return res.status(400).json({ message: "Enter a valid email address" });
  try {
    const user = await User.findOne({
      email,
      emailVerifiedAt: { $exists: true },
      _id: { $ne: req.user._id },
    }).select("_id fullName email profilePic");
    res.json({ user });
  } catch {
    res.status(500).json({ message: "Could not search for this email" });
  }
};

export const requestSignupEmail = async (req, res) => {
  const email = normalizeEmail(req.body.email);
  if (!email) return res.status(400).json({ message: "Enter a valid email address" });
  const code = makeEmailCode();
  let digest;
  try {
    digest = emailDigest(email, code);
    const now = new Date();
    await EmailChallenge.findOneAndUpdate(
      { _id: email, sentAt: { $lte: new Date(now.getTime() - 60000) } },
      { digest, attempts: 0, sentAt: now, expiresAt: new Date(now.getTime() + 600000) },
      { upsert: true, new: true }
    );
    await sendEmailCode(email, code);
    res.json({ message: "Email code sent" });
  } catch (error) {
    if (error.code === 11000) return res.status(429).json({ message: "Wait 60 seconds before requesting another code" });
    if (error.code?.startsWith("gmail_")) console.error("Gmail API verification email failed:", error.code);
    if (digest) await EmailChallenge.deleteOne({ _id: email, digest }).catch(() => {});
    res.status(error.status || 502).json({ message: error.status ? error.message : "Could not send verification email" });
  }
};

export const verifySignupEmail = async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const { code } = req.body;
  if (!email || typeof code !== "string" || !/^\d{6}$/.test(code)) {
    return res.status(400).json({ message: "Enter a valid email and code" });
  }
  try {
    const digest = emailDigest(email, code);
    const challenge = await EmailChallenge.findOneAndUpdate(
      { _id: email, expiresAt: { $gt: new Date() }, attempts: { $lt: 5 } },
      { $inc: { attempts: 1 } }, { new: true }
    );
    if (!challenge || challenge.digest !== digest) {
      return res.status(400).json({ message: "Email code is invalid or expired. Request a new code." });
    }
    const consumed = await EmailChallenge.findOneAndDelete({ _id: email, digest, expiresAt: { $gt: new Date() } });
    if (!consumed) return res.status(400).json({ message: "Request a new email code" });
    res.set("Cache-Control", "private, no-store");
    res.json({ emailProof: makeEmailProof(email) });
  } catch {
    res.status(500).json({ message: "Could not verify email" });
  }
};
