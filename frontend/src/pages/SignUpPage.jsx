import { useState } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { Eye, EyeOff, Info, Loader2, Lock, Mail, MessageSquare, User } from "lucide-react";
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
  });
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

    return true;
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
    <div className="auth-page auth-page--signup">
      {/* left side */}
      <div className="auth-form-panel">
        <div className="auth-form-content w-full max-w-md space-y-8">
          {/* LOGO */}
          <div className="auth-heading text-center mb-8">
            <div className="flex flex-col items-center gap-2 group">
              <div
                className="size-12 rounded-xl bg-primary/10 flex items-center justify-center 
              group-hover:bg-primary/20 transition-colors"
              >
                <MessageSquare className="size-6 text-primary" />
              </div>
              <h1 className="text-2xl font-bold mt-2">Create your account</h1>
              <p className="text-base-content/60">Get started with your free account</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="auth-form space-y-6">
            <div className="form-control auth-field">
              <label className="label" htmlFor="signup-name">
                <span className="label-text font-medium">Full Name</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="size-5 text-base-content/40" />
                </div>
                <input
                  type="text"
                  id="signup-name"
                  autoComplete="name"
                  required
                  className={`input input-bordered w-full pl-10`}
                  placeholder="John Doe"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                />
              </div>
            </div>

            <div className="form-control auth-field auth-email-field">
              <label className="label" htmlFor="signup-email">
                <span className="label-text font-medium">Email</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="size-5 text-base-content/40" />
                </div>
                <input
                  type="email"
                  id="signup-email"
                  autoComplete="email"
                  required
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
              <div className="email-verification mt-2 space-y-2">
                {emailProof ? <div className="email-verified flex items-center gap-2">
                  <p className="text-sm text-success">Email verified</p>
                  <button type="button" className="btn btn-ghost btn-xs" onClick={() => {
                    setEmailProof(""); setEmailRequested(false); setEmailCode("");
                  }}>Verify again</button>
                </div> : <>
                  <button type="button" className="btn btn-outline btn-sm" onClick={sendEmailCode} disabled={emailBusy || isSigningUp}>
                    {emailRequested ? "Resend email code" : "Send email code"}
                  </button>
                  {emailRequested && <div className="email-code-row flex gap-2">
                    <input className="input input-bordered flex-1 min-w-0" aria-label="Email verification code" placeholder="Email verification code"
                      inputMode="numeric" autoComplete="one-time-code" value={emailCode}
                      onChange={e => setEmailCode(e.target.value)} />
                    <button type="button" className="btn btn-outline" onClick={verifyEmail}
                      disabled={emailBusy || emailCode.length !== 6}>Verify</button>
                  </div>}
                </>}
              </div>
            </div>

            <div className="form-control auth-field">
              <label className="label" htmlFor="signup-password">
                <span className="label-text font-medium">Password</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="size-5 text-base-content/40" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  id="signup-password"
                  autoComplete="new-password"
                  required
                  className={`input input-bordered w-full pl-10`}
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  aria-label={showPassword ? "Hide password" : "Show password"}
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

            <div className="auth-note" role="note">
              <Info size={17} aria-hidden="true" />
              <p>Phone verification is paused for now. Your verified email is all you need to get started.</p>
            </div>
            <button type="submit" className="btn btn-primary w-full" disabled={isSigningUp || emailBusy || !emailProof}>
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

          <div className="auth-footer text-center">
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
