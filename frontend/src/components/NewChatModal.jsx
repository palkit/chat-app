import { useEffect, useState } from "react";
import { Contact, Search, X } from "lucide-react";
import { axiosInstance } from "../lib/axios";
import { useChatStore } from "../store/useChatStore";
import toast from "react-hot-toast";

const NewChatModal = ({ onClose }) => {
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState(undefined);
  const [loading, setLoading] = useState(false);
  const { setSelectedUser } = useChatStore();
  const canPick = typeof navigator.contacts?.select === "function" && window.isSecureContext;

  useEffect(() => {
    const onKey = (event) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const search = async (event) => {
    event.preventDefault();
    setLoading(true);
    setResult(undefined);
    try {
      const { data } = await axiosInstance.post("/auth/phone/lookup", { phone });
      setResult(data.user);
    } catch (error) {
      toast.error(error.response?.data?.message || "Search failed");
    } finally {
      setLoading(false);
    }
  };

  const pickContact = async () => {
    try {
      const contacts = await navigator.contacts.select(["tel"], { multiple: false });
      const number = contacts[0]?.tel?.[0];
      if (number) {
        setPhone(number);
        setResult(undefined);
      }
    } catch {
      toast.error("Could not open contacts. Enter the number manually.");
    }
  };

  const invite = async () => {
    const url = window.location.origin;
    try {
      if (navigator.share) await navigator.share({ title: "Chat app", text: "Join me on Chat", url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("Invite link copied");
      }
    } catch (error) {
      if (error.name !== "AbortError") toast.error("Could not share invite link");
    }
  };

  return (
    <div className="modal modal-open" role="dialog" aria-modal="true" aria-label="New chat">
      <div className="modal-box space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-semibold">New chat</h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        <p className="text-sm opacity-70">Find someone using their verified phone number, including country code.</p>
        <form onSubmit={search} className="flex gap-2">
          <input autoFocus type="tel" className="input input-bordered flex-1 min-w-0"
            placeholder="+91 98765 43210" value={phone} disabled={loading}
            onChange={e => { setPhone(e.target.value); setResult(undefined); }} required />
          <button className="btn btn-primary" disabled={loading} aria-label="Search"><Search size={20} /></button>
        </form>
        {canPick && <button className="btn btn-outline btn-sm" onClick={pickContact} disabled={loading}><Contact size={16} /> Choose contact</button>}
        {result && (
          <button className="w-full flex items-center gap-3 p-3 bg-base-200 rounded-lg text-left"
            onClick={() => { setSelectedUser(result); onClose(); }}>
            <img className="size-12 rounded-full object-cover" src={result.profilePic || "/avatar.png"} alt="" />
            <span>{result.fullName}</span>
          </button>
        )}
        {result === null && <div className="space-y-2">
          <p>No registered user found for this number.</p>
          <button className="btn btn-outline btn-sm" onClick={invite}>Share invite link</button>
        </div>}
      </div>
      <div className="modal-backdrop" onClick={onClose} />
    </div>
  );
};

export default NewChatModal;
