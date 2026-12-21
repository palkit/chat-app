import express from "express";
import { checkAuth, login, logout, signup, updateProfile } from "../controllers/auth.controller.js";
import { protectRoute } from "../middleware/auth.middleware.js";
import { createSocketToken } from "../lib/socketAuth.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", logout);

router.put("/update-profile", protectRoute, updateProfile);

router.get("/check", protectRoute, checkAuth);
router.get("/socket-token", protectRoute, (req, res) => {
  res.set("Cache-Control", "private, no-store");
  res.json({ token: createSocketToken(req.user._id) });
});

export default router;
