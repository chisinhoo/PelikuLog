import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import ConfirmModal from "../../components/ConfirmModal";
import Toast from "../../components/Toast";
import { formatDate } from "../../utils/format";

// The admin's PelikuLog lists: recommendation lists shown on the site as "By PelikuLog"
export default function AdminLists() {
  const { user } = useAuth();
  const [lists, setLists] = useState(null); // null = still loading
  const [deleting, setDeleting] = useState(null);
  const [toast, setToast] = useState(null);

  async function loadLists() {
    const response = await api.get("/lists", { params: { user: user.username } });
    setLists(response.data);
  }

  useEffect(() => {
    loadLists().catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // rank: "1" to "3", or "" to unfeature
  async function setRank(list, rank) {
    try {
      const response = await api.patch(`/admin/lists/${list.id}/feature`, { rank: rank ? Number(rank) : null });
      setToast({ text: response.data.message });
      await loadLists();
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to change the featured lists."), error: true });
    }
  }

  async function confirmDelete() {
    try {
      await api.delete(`/lists/${deleting.id}`);
      setToast({ text: `${deleting.name} was deleted.` });
      setDeleting(null);
      await loadLists();
    } catch (err) {
      setDeleting(null);
      setToast({ text: errorMessage(err, "Unable to delete the list."), error: true });
    }
  }

  const featuredCount = (lists || []).filter((list) => list.is_featured).length;

  return (
    <div>
      <div className="flex items-end justify-between">
        <div>
          <h1 className="heading">PelikuLog lists</h1>
          <p className="mt-1 text-base text-muted">
            Recommendation lists shown on the site as "By PelikuLog". Featured: {featuredCount} of 3.
          </p>
        </div>
        <Link to="/admin/lists/new" className="btn-primary">New list</Link>
      </div>

      {lists === null ? (
        <p className="mt-8 text-base text-muted">Loading lists...</p>
      ) : lists.length === 0 ? (
        <p className="mt-8 text-base text-muted">No PelikuLog lists yet. Make the first one.</p>
      ) : (
        <table className="admin-table mt-8">
          <thead>
            <tr>
              <th>List</th>
              <th>Titles</th>
              <th>Visibility</th>
              <th>Featured</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {lists.map((list) => (
              <tr key={list.id}>
                <td>
                  <div className="flex items-center gap-3">
                    <div className="flex">
                      {list.posters.slice(0, 3).map((poster, index) => (
                        <img
                          key={index}
                          src={poster}
                          alt=""
                          style={{ zIndex: 3 - index }}
                          className={`${index ? "-ml-4" : ""} h-12 w-8 rounded object-cover ring-1 ring-black/60`}
                        />
                      ))}
                    </div>
                    <span className="font-semibold">{list.name}</span>
                  </div>
                </td>
                <td>{list.item_count}</td>
                <td>{list.is_public ? "Public" : "Private"}</td>
                <td>
                  <select
                    value={list.featured_rank || ""}
                    onChange={(e) => setRank(list, e.target.value)}
                    disabled={!list.is_public && !list.featured_rank}
                    title={!list.is_public ? "Private lists can't be featured" : "Featured spot on Lists"}
                    aria-label={`Featured spot for ${list.name}`}
                    className={`input w-32 py-1 text-xs ${list.featured_rank ? "border-gold text-gold" : ""}`}
                  >
                    <option value="">Not featured</option>
                    {[1, 2, 3].map((rank) => (
                      <option key={rank} value={rank}>★ Featured #{rank}</option>
                    ))}
                  </select>
                </td>
                <td className="whitespace-nowrap">{formatDate(list.created_at)}</td>
                <td>
                  <div className="flex flex-wrap gap-2">
                    <Link to={`/admin/lists/${list.id}/edit`} className="btn-view">Edit</Link>
                    <button type="button" onClick={() => setDeleting(list)} className="btn-delete">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {deleting && (
        <ConfirmModal
          title={`Delete ${deleting.name}?`}
          message="The list and its titles will be deleted. This cannot be undone."
          confirmText="Delete list"
          onConfirm={confirmDelete}
          onClose={() => setDeleting(null)}
        />
      )}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
