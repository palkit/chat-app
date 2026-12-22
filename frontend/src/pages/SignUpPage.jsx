import { useState } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { Eye, EyeOff, Loader2, Lock, Mail, MessageSquare, User } from "lucide-react";
import { Link } from "react-router-dom";

import AuthImagePattern from "../components/AuthImagePattern";
import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios";

const SignUpPage = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    phone: "",
    code: "",
  });
  const [requestedPhone, setRequestedPhone] = useState("");
  const [sendingCode, setSendingCode] = useState(false);
  const [emailCode, setEmailCode] = useState("");
  const [emailRequested, setEmailRequested] = useState(false);
  const [emailProof, setEmailProof] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);

  const { signup, isSigningUp } = useAuthStore();

  const validateForm = () => {
    if (!formData.fullName.trim()) return toast.error("Full name is required");
    if (!formData.email.trim()) return toast.error("Email is required");
    if (!/\S+@\S+\.\S+/.test(formData.email)) return toast.error("Invalid email format");
    if (!emailProof) return toast.error("Verify your email first");
    if (!formData.password) return toast.error("Password is required");
    if (formData.password.length < 6) return toast.error("Password must be at least 6 characters");
    if (!requestedPhone || requestedPhone !== formData.phone || !/^\d{4,10}$/.test(formData.code)) {
      return toast.error("Request and enter the SMS verification code");
    }

    return true;
  };

  const sendCode = async () => {
    if (!formData.phone.trim()) return toast.error("Enter your phone number with country code");
    setSendingCode(true);
    try {
      await axiosInstance.post("/auth/signup/phone/request", { phone: formData.phone });
      setRequestedPhone(formData.phone);
      setFormData(data => ({ ...data, code: "" }));
      toast.success("Code sent");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not send code");
    } finally { setSendingCode(false); }
  };

  const sendEmailCode = async () => {
    if (!/\S+@\S+\.\S+/.test(formData.email)) return toast.error("Enter a valid email address");
    setEmailBusy(true);
    try {
      await axiosInstance.post("/auth/signup/email/request", { email: formData.email });
      setEmailRequested(true);
      setEmailCode("");
      setEmailProof("");
      toast.success("Email code sent");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not send email");
    } finally { setEmailBusy(false); }
  };

  const verifyEmail = async () => {
    setEmailBusy(true);
    try {
      const { data } = await axiosInstance.post("/auth/signup/email/verify", { email: formData.email, code: emailCode });
      setEmailProof(data.emailProof);
      toast.success("Email verified");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not verify email");
    } finally { setEmailBusy(false); }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const success = validateForm();

    if (success === true) signup({ ...formData, emailProof });
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* left side */}
      <div className="flex flex-col justify-center items-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-8">
          {/* LOGO */}
          <div className="text-center mb-8">
            <div className="flex flex-col items-center gap-2 group">
              <div
                className="size-12 rounded-xl bg-primary/10 flex items-center justify-center 
              group-hover:bg-primary/20 transition-colors"
              >
                <MessageSquare className="size-6 text-primary" />
              </div>
              <h1 className="text-2xl font-bold mt-2">Create Account</h1>
              <p className="text-base-content/60">Get started with your free account</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="form-control">
              <label className="label">
                <span className="label-text font-medium">Full Name</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="size-5 text-base-content/40" />
                </div>
                <input
                  type="text"
                  className={`input input-bordered w-full pl-10`}
                  placeholder="John Doe"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                />
              </div>
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text font-medium">Email</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="size-5 text-base-content/40" />
                </div>
                <input
                  type="email"
                  disabled={emailBusy || isSigningUp}
                  className={`input input-bordered w-full pl-10`}
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={(e) => {
                    setFormData({ ...formData, email: e.target.value });
                    setEmailProof("");
                    setEmailRequested(false);
                    setEmailCode("");
                  }}
                />
              </div>
              <div className="mt-2 space-y-2">
                {emailProof ? <div className="flex items-center gap-2">
                  <p className="text-sm text-success">Email verified</p>
                  <button type="button" className="btn btn-ghost btn-xs" onClick={() => {
                    setEmailProof(""); setEmailRequested(false); setEmailCode("");
                  }}>Verify again</button>
                </div> : <>
                  <button type="button" className="btn btn-outline btn-sm" onClick={sendEmailCode} disabled={emailBusy || isSigningUp}>
                    {emailRequested ? "Resend email code" : "Send email code"}
                  </button>
                  {emailRequested && <div className="flex gap-2">
                    <input className="input input-bordered flex-1 min-w-0" placeholder="Email verification code"
                      inputMode="numeric" autoComplete="one-time-code" value={emailCode}
                      onChange={e => setEmailCode(e.target.value)} />
                    <button type="button" className="btn btn-outline" onClick={verifyEmail}
                      disabled={emailBusy || emailCode.length !== 6}>Verify</button>
                  </div>}
                </>}
              </div>
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text font-medium">Password</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="size-5 text-base-content/40" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  className={`input input-bordered w-full pl-10`}
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="size-5 text-base-content/40" />
                  ) : (
                    <Eye className="size-5 text-base-content/40" />
                  )}
                </button>
              </div>
            </div>

            <div className="form-control gap-2">
              <label className="label" htmlFor="signup-phone"><span className="label-text font-medium">Phone number</span></label>
              <div className="flex gap-2">
                <input id="signup-phone" type="tel" className="input input-bordered flex-1 min-w-0" disabled={sendingCode || isSigningUp}
                  placeholder="+91 98765 43210" value={formData.phone} required
                  onChange={e => {
                    setFormData({ ...formData, phone: e.target.value, code: "" });
                    setRequestedPhone("");
                  }} />
                <button type="button" className="btn btn-outline" onClick={sendCode} disabled={sendingCode || isSigningUp}>
                  {sendingCode ? "Sending..." : requestedPhone ? "Resend" : "Send code"}
                </button>
              </div>
              {requestedPhone && <input type="text" className="input input-bordered w-full" placeholder="SMS verification code"
                aria-label="SMS verification code" inputMode="numeric" autoComplete="one-time-code"
                value={formData.code} onChange={e => setFormData({ ...formData, code: e.target.value })} required />}
              <p className="text-xs opacity-70">Phone verification is required to create an account.</p>
            </div>
            <button type="submit" className="btn btn-primary w-full" disabled={isSigningUp || sendingCode || emailBusy || !requestedPhone || !emailProof}>
              {isSigningUp ? (
                <>
                  <Loader2 className="size-5 animate-spin" />
                  Loading...
                </>
              ) : (
                "Create Account"
              )}
            </button>
          </form>

          <div className="text-center">
            <p className="text-base-content/60">
              Already have an account?{" "}
              <Link to="/login" className="link link-primary">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* right side */}

      <AuthImagePattern
        title="Join our community"
        subtitle="Connect with friends, share moments, and stay in touch with your loved ones."
      />
    </div>
  );
};
export default SignUpPage;
