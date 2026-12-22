import User from "../models/user.model.js";
import { normalizePhone, startVerification, checkVerification } from "../lib/phone.js";
import { isUserOnline } from "../lib/socket.js";

export const requestPhoneCode = async (req, res) => {
  const phone = normalizePhone(req.body.phone);
  if (!phone) return res.status(400).json({ message: "Enter a valid international phone number" });
  try {
    if (await User.exists({ phone, _id: { $ne: req.user._id } })) {
      return res.status(409).json({ message: "Phone number already registered" });
    }
    await startVerification(phone);
    await User.updateOne({ _id: req.user._id }, { pendingPhone: phone, pendingPhoneAt: new Date() });
    res.json({ message: "Verification code sent" });
  } catch (error) {
    res.status(error.status || 502).json({ message: error.status ? error.message : "Could not send verification code" });
  }
};

export const verifyPhoneCode = async (req, res) => {
  const { code } = req.body;
  if (typeof code !== "string" || !/^\d{4,10}$/.test(code)) {
    return res.status(400).json({ message: "Enter a valid verification code" });
  }
  try {
    const user = await User.findById(req.user._id).select("+pendingPhone +pendingPhoneAt");
    if (!user?.pendingPhone || Date.now() - user.pendingPhoneAt > 10 * 60 * 1000) {
      return res.status(400).json({ message: "Request a new code first" });
    }
    const result = await checkVerification(user.pendingPhone, code);
    if (result.status !== "approved") return res.status(400).json({ message: "Invalid or expired code" });
    const updated = await User.findOneAndUpdate(
      { _id: user._id, pendingPhone: user.pendingPhone, pendingPhoneAt: user.pendingPhoneAt },
      { phone: user.pendingPhone, phoneVerifiedAt: new Date(), $unset: { pendingPhone: 1, pendingPhoneAt: 1 } },
      { new: true }
    ).select("-password");
    if (!updated) return res.status(409).json({ message: "Verification request changed. Try again." });
    res.json(updated);
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "Phone number already registered" });
    res.status(error.status || 502).json({ message: error.status ? error.message : "Could not verify code" });
  }
};

export const lookupPhone = async (req, res) => {
  res.set("Cache-Control", "private, no-store");
  const phone = normalizePhone(req.body.phone);
  if (!phone) return res.status(400).json({ message: "Enter a valid international phone number" });
  try {
    const user = await User.findOne({ phone, phoneVerifiedAt: { $exists: true }, _id: { $ne: req.user._id } })
      .select("_id fullName profilePic");
    res.json({ user: user ? { ...user.toObject(), online: isUserOnline(user._id) } : null });
  } catch {
    res.status(500).json({ message: "Could not search for this number" });
  }
};
