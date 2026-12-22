import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    emailVerifiedAt: { type: Date },
    fullName: {
      type: String,
      required: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    profilePic: {
      type: String,
      default: "",
    },
    phone: { type: String },
    phoneVerifiedAt: { type: Date },
    pendingPhone: { type: String, select: false },
    pendingPhoneAt: { type: Date, select: false },
  },
  { timestamps: true }
);

userSchema.index({ phone: 1 }, { unique: true, sparse: true });

const User = mongoose.model("User", userSchema);

export default User;
