import { useEffect, useState } from "react";
import api, { errorMessage } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import Avatar from "../../components/Avatar";
import Icon from "../../components/Icon";
import ConfirmModal from "../../components/ConfirmModal";
import Toast from "../../components/Toast";
import Tabs from "../../components/Tabs";
import LoadMore from "../../components/LoadMore";
import { formatDate } from "../../utils/format";

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(""); // "", "active" or "suspended"
  const [sort, setSort] = useState("newest");
  const [counts, setCounts] = useState({ all: 0, active: 0, suspended: 0 });
  const [deleting, setDeleting] = useState(null);
  const [toast, setToast] = useState(null);
  const [limit, setLimit] = useState(25); // rows shown before "Load more"

  async function loadUsers() {
    const response = await api.get("/admin/users", { params: { q: search, status, sort } });
    setUsers(response.data.users);
    setCounts(response.data.counts);
  }

  useEffect(() => {
    setLimit(25);
    loadUsers().catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status, sort]);

  // rank: "1" to "4", or "" to unfeature
  async function setRank(user, rank) {
    try {
      const response = await api.patch(`/admin/users/${user.id}/feature`, { rank: rank ? Number(rank) : null });
      setToast({ text: response.data.message });
      await loadUsers();
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to change the featured members."), error: true });
    }
  }

  async function toggleStatus(user) {
    const status = user.status === "active" ? "suspended" : "active";

    try {
      await api.patch(`/admin/users/${user.id}/status`, { status });
      setToast({ text: `@${user.username} is now ${status}.` });
      await loadUsers();
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to update this user."), error: true });
    }
  }

  async function confirmDelete() {
    try {
      await api.delete(`/admin/users/${deleting.id}`);
      setToast({ text: `@${deleting.username} was deleted.` });
      setDeleting(null);
      await loadUsers();
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to delete this user."), error: true });
      setDeleting(null);
    }
  }

  return (
    <div>
      <h1 className="heading">Users</h1>
      <p className="mt-1 text-sm text-muted">
        Featured on Community: {counts.featured || 0} of 4.
      </p>

      <div className="mt-8">
        <Tabs
          value={status}
          onChange={setStatus}
          tabs={[
            { value: "", label: "All", count: counts.all },
            { value: "active", label: "Active", count: counts.active },
            { value: "suspended", label: "Suspended", count: counts.suspended }
          ]}
        />
      </div>

      <div className="mt-6 flex items-center gap-4">
        <div className="relative w-96">
          <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search users"
            className="input py-2.5 pl-9 text-base"
          />
        </div>

        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort users" className="input w-48 py-2.5">
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="active">Most active</option>
        </select>
      </div>

      <table className="admin-table mt-6">
        <thead>
          <tr>
            <th>User</th>
            <th>Username</th>
            <th>Role</th>
            <th>Status</th>
            <th>Joined</th>
            <th>Logs</th>
            <th>Reviews</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.slice(0, limit).map((user) => {
            const isMe = user.id === me.id;
            const active = user.status === "active";

            return (
              <tr key={user.id}>
                <td>
                  <div className="flex items-center gap-3">
                    <Avatar name={user.display_name || user.username} src={user.avatar_url} />
                    <span className="font-semibold">{user.display_name || user.username}</span>
                    {isMe && <span className="text-sm text-muted">(you)</span>}
                  </div>
                </td>
                <td>@{user.username}</td>
                <td className={user.role === "admin" ? "text-gold" : ""}>
                  {user.role === "admin" ? "Admin" : "Member"}
                </td>
                <td>
                  <span className="pill">
                    <span className={`h-2 w-2 rounded-full ${active ? "bg-completed" : "bg-danger"}`} />
                    {active ? "Active" : "Suspended"}
                  </span>
                </td>
                <td className="whitespace-nowrap">{formatDate(user.created_at)}</td>
                <td>{user.log_count}</td>
                <td>{user.review_count}</td>
                <td>
                  <div className="flex gap-2">
                    {user.role === "user" && (
                      <select
                        value={user.featured_rank || ""}
                        onChange={(e) => setRank(user, e.target.value)}
                        disabled={!active && !user.featured_rank}
                        title={!active ? "Suspended members can't be featured" : "Featured spot on Community"}
                        aria-label={`Featured spot for ${user.username}`}
                        className={`input w-32 shrink-0 py-1 text-xs ${user.featured_rank ? "border-gold text-gold" : ""}`}
                      >
                        <option value="">Not featured</option>
                        {[1, 2, 3, 4].map((rank) => (
                          <option key={rank} value={rank}>★ Featured #{rank}</option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      disabled={isMe}
                      onClick={() => toggleStatus(user)}
                      className={active ? "btn-warn" : "btn-success"}
                    >
                      {active ? "Suspend" : "Activate"}
                    </button>
                    <button
                      type="button"
                      disabled={isMe}
                      onClick={() => setDeleting(user)}
                      className="btn-delete"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {users.length > limit && <LoadMore onClick={() => setLimit(limit + 25)} />}

      {deleting && (
        <ConfirmModal
          title={`Delete @${deleting.username}?`}
          message="Their diary, reviews, lists, likes and comments will be deleted too. This cannot be undone."
          confirmText="Delete user"
          onConfirm={confirmDelete}
          onClose={() => setDeleting(null)}
        />
      )}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
