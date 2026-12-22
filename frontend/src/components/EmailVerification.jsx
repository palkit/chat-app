import { useState } from "react";
import { axiosInstance } from "../lib/axios";
import { useAuthStore } from "../store/useAuthStore";
import toast from "react-hot-toast";

const EmailVerification = () => {
  const user = useAuthStore(state => state.authUser);
  const [requested, setRequested] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const request = async () => {
    setBusy(true);
    setError("");
    try {
      await axiosInstance.post("/auth/signup/email/request", { email: user.email });
      setRequested(true);
      setCode("");
      toast.success("Email code sent");
    } catch (err) {
      setError(err.response?.data?.message || "Could not send email");
    } finally { setBusy(false); }
  };
  const verify = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data } = await axiosInstance.post("/auth/signup/email/verify", { email: user.email, code });
      const confirmed = await axiosInstance.post("/auth/email/confirm", { emailProof: data.emailProof });
      useAuthStore.setState({ authUser: confirmed.data });
      toast.success("Email verified");
    } catch (err) {
      setError(err.response?.data?.message || "Could not verify email");
    } finally { setBusy(false); }
  };
  return (
    <section className="space-y-2">
      <p className="text-sm">{user.emailVerifiedAt ? "Email verified" : "Email not verified"}</p>
      {!user.emailVerifiedAt && <>
        <button className="btn btn-outline btn-sm" disabled={busy} onClick={request}>
          {requested ? "Resend email code" : "Verify email"}
        </button>
        {requested && <form onSubmit={verify} className="flex gap-2">
          <input className="input input-bordered flex-1 min-w-0" placeholder="Email code" inputMode="numeric"
            autoComplete="one-time-code" value={code} onChange={e => setCode(e.target.value)} required />
          <button className="btn btn-primary" disabled={busy}>Verify</button>
        </form>}
      </>}
      {error && <p role="alert" className="text-error text-sm">{error}</p>}
    </section>
  );
};
export default EmailVerification;
