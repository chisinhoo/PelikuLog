import { useState } from "react";
import Modal from "./Modal";

// Our own "Are you sure?" popup, used instead of the browser's window.confirm
export default function ConfirmModal({ title, message, confirmText = "Delete", onConfirm, onClose }) {
  const [working, setWorking] = useState(false);

  async function handleConfirm() {
    setWorking(true);
    await onConfirm();
    setWorking(false);
  }

  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-base leading-7 text-muted">{message}</p>

      <div className="mt-6 flex justify-end gap-3">
        <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
        <button type="button" onClick={handleConfirm} disabled={working} className="btn-danger">
          {working ? "Working..." : confirmText}
        </button>
      </div>
    </Modal>
  );
}
