import { useEffect, useState } from "react";
import api, { errorMessage } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import Avatar from "../../components/Avatar";
import Icon from "../../components/Icon";

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");

  async function loadUsers() {
    const response = await api.get("/admin/users", { params: { q: search } });
    setUsers(response.data);
  }

  useEffect(() => {
    loadUsers().catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  async function toggleStatus(user) {
    const status = user.status === "active" ? "suspended" : "active";

    try {
      const response = await api.patch(`/admin/users/${user.id}/status`, { status });
      setMessage(response.data.message);
      await loadUsers();
    } catch (err) {
      setMessage(errorMessage(err, "Unable to update this user."));
    }
  }

  async function handleDelete(user) {
    if (!window.confirm(`Delete @${user.username}? Their diary, reviews and lists will be removed.`)) {
      return;
    }

    try {
      await api.delete(`/admin/users/${user.id}`);
      setMessage("User deleted.");
      await loadUsers();
    } catch (err) {
      setMessage(errorMessage(err, "Unable to delete this user."));
    }
  }

  return (
    <div>
      <h1 className="heading text-3xl">Users</h1>

      <div className="relative mt-6 w-80">
        <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search users" className="input pl-9" />
      </div>

      {message && <p className="mt-4 text-sm text-lavender">{message}</p>}

      <table className="admin-table mt-4">
        <thead>
          <tr>
            <th>User</th>
            <th>Username</th>
            <th>Role</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => {
            const isMe = user.id === me.id;

            return (
              <tr key={user.id}>
                <td>
                  <div className="flex items-center gap-2">
                    <Avatar name={user.display_name || user.username} size="h-6 w-6 text-xs" />
                    {user.display_name || user.username}
                  </div>
                </td>
                <td>@{user.username}</td>
                <td>{user.role === "admin" ? "Admin" : "Member"}</td>
                <td className={user.status === "suspended" ? "text-danger" : ""}>
                  {user.status === "active" ? "Active" : "Suspended"}
                </td>
                <td>
                  <div className="flex gap-4">
                    <button type="button" disabled={isMe} onClick={() => toggleStatus(user)} className="font-semibold disabled:text-muted">
                      {user.status === "active" ? "Suspend" : "Activate"}
                    </button>
                    <button type="button" disabled={isMe} onClick={() => handleDelete(user)} className="font-semibold disabled:text-muted">
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
