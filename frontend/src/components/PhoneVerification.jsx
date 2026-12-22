import { useState } from "react";
import { axiosInstance } from "../lib/axios";
import { useAuthStore } from "../store/useAuthStore";
import toast from "react-hot-toast";

const PhoneVerification = () => {
  const authUser = useAuthStore(state => state.authUser);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [requested, setRequested] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [editing, setEditing] = useState(false);

  const request = async (event) => {
    event.preventDefault();
    setBusy(true);
    setErrorMessage("");
    try {
      await axiosInstance.post("/auth/phone/request", { phone });
      setRequested(true);
      setCode("");
      toast.success("Code sent");
    } catch (error) {
      setErrorMessage(error.response?.data?.message || "Could not send code");
    } finally { setBusy(false); }
  };

  const verify = async (event) => {
    event.preventDefault();
    setBusy(true);
    setErrorMessage("");
    try {
      const { data } = await axiosInstance.post("/auth/phone/verify", { code });
      useAuthStore.setState({ authUser: data });
      setRequested(false);
      setEditing(false);
      setPhone("");
      setCode("");
      toast.success("Phone verified");
    } catch (error) {
      setErrorMessage(error.response?.data?.message || "Could not verify code");
    } finally { setBusy(false); }
  };

  return (
    <section className="space-y-3">
      <h2 className="font-medium">Phone number</h2>
      <p className="text-sm opacity-70">{authUser.phoneVerifiedAt ? `${authUser.phone} · Verified` : "Verify your number to be found in New chat."}</p>
      {authUser.phoneVerifiedAt && !editing ? (
        <button className="btn btn-outline btn-sm" onClick={() => { setEditing(true); setPhone(""); }}>Edit phone number</button>
      ) : !requested ? (
        <form onSubmit={request} className="flex flex-wrap gap-2">
          <input type="tel" className="input input-bordered flex-1 min-w-0" placeholder="+91 98765 43210"
            value={phone} onChange={e => setPhone(e.target.value)} required />
          <button className="btn btn-primary" disabled={busy}>Send code</button>
          {authUser.phoneVerifiedAt && <button type="button" className="btn btn-ghost" disabled={busy}
            onClick={() => { setEditing(false); setErrorMessage(""); }}>Cancel</button>}
        </form>
      ) : (
        <form onSubmit={verify} className="space-y-2">
          <p className="text-sm">Enter the SMS code sent to {phone}.</p>
          <div className="flex gap-2">
            <input className="input input-bordered flex-1 min-w-0" inputMode="numeric" autoComplete="one-time-code"
              placeholder="Verification code" value={code} onChange={e => setCode(e.target.value)} required />
            <button className="btn btn-primary" disabled={busy}>Verify</button>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => {
            setRequested(false);
            setCode("");
            setErrorMessage("");
          }}>Change number / request new code</button>
        </form>
      )}
      {errorMessage && <p role="alert" className="text-error text-sm">{errorMessage}</p>}
    </section>
  );
};

export default PhoneVerification;
