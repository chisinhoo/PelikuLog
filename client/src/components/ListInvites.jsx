import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import Avatar from "./Avatar";
import Toast from "./Toast";
import { timeAgo } from "../utils/format";

// List invites at the top of your Activity, each with Accept and Decline
export default function ListInvites() {
  const [invites, setInvites] = useState([]);
  const [toast, setToast] = useState(null);

  async function loadInvites() {
    const response = await api.get("/lists/invites");
    setInvites(response.data);
  }

  useEffect(() => {
    loadInvites().catch(console.error);
  }, []);

  async function answer(invite, accept) {
    try {
      const response = await api.post(`/lists/${invite.id}/invite`, { accept });
      setToast({ text: response.data.message });
      await loadInvites();
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to answer the invite."), error: true });
    }
  }

  return (
    <>
      {invites.length > 0 && (
        <section className="mb-6 space-y-3">
          {invites.map((invite) => (
            <div key={invite.id} className="flex items-center gap-3 rounded-xl border border-garnet/40 bg-garnet/10 p-4">
              <Avatar name={invite.display_name || invite.username} src={invite.avatar_url} />
              <p className="flex-1 text-sm">
                <Link to={`/u/${invite.username}`} className="font-semibold hover:underline">
                  {invite.display_name || invite.username}
                </Link>{" "}
                invited you to add titles to{" "}
                <Link to={`/lists/${invite.id}`} className="font-semibold hover:underline">{invite.name}</Link>
                <span className="block text-xs text-muted">{timeAgo(invite.created_at)}</span>
              </p>
              <button type="button" onClick={() => answer(invite, true)} className="btn-primary py-1.5">
                Accept
              </button>
              <button type="button" onClick={() => answer(invite, false)} className="btn-secondary py-1.5">
                Decline
              </button>
            </div>
          ))}
        </section>
      )}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </>
  );
}
