import { useEffect, useRef, useState } from "react";
import { LogOut } from "lucide-react";

const LogoutDialog = ({ onClose, onConfirm }) => {
  const dialogRef = useRef(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, []);

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      onClose();
    }
  };

  return (
    <dialog ref={dialogRef} className="logout-dialog" aria-labelledby="logout-title" aria-describedby="logout-description"
      onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
      <div className="logout-dialog-content">
        <span className="logout-dialog-icon"><LogOut size={22} /></span>
        <h2 id="logout-title">Log out of Chatty?</h2>
        <p id="logout-description">You can sign back in whenever you need to.</p>
        <div className="logout-dialog-actions">
          <button type="button" className="logout-cancel" autoFocus onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className="logout-confirm" onClick={confirm} disabled={busy}>
            {busy ? "Logging out..." : "Log out"}
          </button>
        </div>
      </div>
    </dialog>
  );
};

export default LogoutDialog;
