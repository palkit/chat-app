import { generateToken } from "../lib/utils.js";
import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import cloudinary from "../lib/cloudinary.js";
import { normalizePhone, startVerification, checkVerification } from "../lib/phone.js";
import { normalizeEmail, validEmailProof } from "../lib/emailVerification.js";

export const requestSignupCode = async (req, res) => {
  const phone = normalizePhone(req.body.phone);
  if (!phone) return res.status(400).json({ message: "Enter a valid international phone number" });
  try {
    if (await User.exists({ phone })) {
      return res.status(409).json({ message: "Phone number already registered" });
    }
    await startVerification(phone);
    res.json({ message: "Verification code sent" });
  } catch (error) {
    res.status(error.status || 502).json({ message: error.status ? error.message : "Could not send verification code" });
  }
};

export const signup = async (req, res) => {
  const { fullName, password, code, emailProof } = req.body;
  const email = normalizeEmail(req.body.email);
  const phone = normalizePhone(req.body.phone);
  try {
    if (typeof fullName !== "string" || !fullName.trim() || !email ||
        typeof password !== "string" || !phone ||
        typeof code !== "string" || !/^\d{4,10}$/.test(code)) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }
    if (!validEmailProof(emailProof, email)) {
      return res.status(400).json({ message: "Verify your email before creating an account" });
    }

    const user = await User.findOne({ email }).collation({ locale: "en", strength: 2 });

    if (user) return res.status(400).json({ message: "Email already exists" });
    if (await User.exists({ phone })) return res.status(409).json({ message: "Phone number already registered" });
    const verification = await checkVerification(phone, code);
    if (verification.status !== "approved") {
      return res.status(400).json({ message: "Code is invalid or expired. Request a new code." });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      fullName,
      email,
      emailVerifiedAt: new Date(),
      password: hashedPassword,
      phone,
      phoneVerifiedAt: new Date(),
    });

    if (newUser) {
      await newUser.save();
      generateToken(newUser._id, res);

      res.status(201).json({
        _id: newUser._id,
        fullName: newUser.fullName,
        email: newUser.email,
        emailVerifiedAt: newUser.emailVerifiedAt,
        profilePic: newUser.profilePic,
        phone: newUser.phone,
        phoneVerifiedAt: newUser.phoneVerifiedAt,
      });
    } else {
      res.status(400).json({ message: "Invalid user data" });
    }
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "Email or phone number already registered" });
    if (error.status) return res.status(error.status).json({ message: error.message });
    console.log("Error in signup controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  if (!normalizeEmail(email) || typeof password !== "string" || !password) {
    return res.status(400).json({ message: "Invalid credentials" });
  }
  try {
    const user = await User.findOne({ email }) ||
      await User.findOne({ email: normalizeEmail(email) }).collation({ locale: "en", strength: 2 });

    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    generateToken(user._id, res);

    res.status(200).json({
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      emailVerifiedAt: user.emailVerifiedAt,
      profilePic: user.profilePic,
      phone: user.phone,
      phoneVerifiedAt: user.phoneVerifiedAt,
    });
  } catch (error) {
    console.log("Error in login controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const confirmAccountEmail = async (req, res) => {
  const email = normalizeEmail(req.user.email);
  if (!email || !validEmailProof(req.body.emailProof, email)) {
    return res.status(400).json({ message: "Verify your account email first" });
  }
  try {
    const user = await User.findByIdAndUpdate(req.user._id, { emailVerifiedAt: new Date() }, { new: true })
      .select("-password");
    res.json(user);
  } catch {
    res.status(500).json({ message: "Could not verify account email" });
  }
};

export const logout = (req, res) => {
  try {
    res.cookie("jwt", "", { maxAge: 0 });
    res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    console.log("Error in logout controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { profilePic } = req.body;
    const userId = req.user._id;

    if (!profilePic) {
      return res.status(400).json({ message: "Profile pic is required" });
    }

    const uploadResponse = await cloudinary.uploader.upload(profilePic);
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { profilePic: uploadResponse.secure_url },
      { new: true }
    );

    res.status(200).json(await User.findById(updatedUser._id).select("-password"));
  } catch (error) {
    console.log("error in update profile:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const checkAuth = (req, res) => {
  try {
    res.status(200).json(req.user);
  } catch (error) {
    console.log("Error in checkAuth controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};
