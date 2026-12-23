import express from "express";
import { checkAuth, login, logout, signup, updateProfile, requestSignupCode, confirmAccountEmail } from "../controllers/auth.controller.js";
import { protectRoute } from "../middleware/auth.middleware.js";
import { createSocketToken } from "../lib/socketAuth.js";
import { rateLimit } from "express-rate-limit";
import { requestPhoneCode, verifyPhoneCode, lookupPhone } from "../controllers/phone.controller.js";
import { lookupEmail, requestSignupEmail, verifySignupEmail } from "../controllers/email.controller.js";

const router = express.Router();

const signupLimit = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 10,
  message: { message: "Too many signup attempts. Try again later." },
  standardHeaders: "draft-7", legacyHeaders: false,
});
router.post("/signup/phone/request", signupLimit, requestSignupCode);
router.post("/signup", signupLimit, signup);
router.post("/signup/email/request", signupLimit, requestSignupEmail);
router.post("/signup/email/verify", signupLimit, verifySignupEmail);
router.post("/login", login);
router.post("/logout", protectRoute, logout);

router.put("/update-profile", protectRoute, updateProfile);
router.post("/email/confirm", protectRoute, confirmAccountEmail);

router.get("/check", protectRoute, checkAuth);
const userLimit = (limit, windowMs) => rateLimit({
  windowMs, limit,
  keyGenerator: (req) => String(req.user._id),
  message: { message: "Too many requests. Try again later." },
  standardHeaders: "draft-7",
  legacyHeaders: false,
});
const otpLimit = userLimit(5, 15 * 60 * 1000);
router.post("/phone/request", protectRoute, otpLimit, requestPhoneCode);
router.post("/phone/verify", protectRoute, otpLimit, verifyPhoneCode);
router.post("/phone/lookup", protectRoute, userLimit(30, 60 * 1000), lookupPhone);
router.post("/email/lookup", protectRoute, userLimit(30, 60 * 1000), lookupEmail);
router.get("/socket-token", protectRoute, (req, res) => {
  res.set("Cache-Control", "private, no-store");
  res.json({ token: createSocketToken(req.user._id) });
});

export default router;
