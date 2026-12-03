import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import Logo from "../../components/Logo";
import Avatar from "../../components/Avatar";
import Icon from "../../components/Icon";
import EditProfileModal from "../../components/EditProfileModal";
import { useAuth } from "../../context/AuthContext";

const LINKS = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/titles", label: "Titles" },
  { to: "/admin/lists", label: "Lists" },
  { to: "/admin/reviews", label: "Reviews" },
  { to: "/admin/reports", label: "Reports" }
];

// Admin pages: navy navbar with the profile menu, sidebar on the left, page on the right.
// There is no footer on admin pages.
export default function AdminLayout() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showEdit, setShowEdit] = useState(false);

  function handleProfileSaved(data) {
    setShowEdit(false);
    setUser({ ...user, display_name: data.display_name, avatar_url: data.avatar_url });
  }

  function handleLogout() {
    setMenuOpen(false);
    logout();
    navigate("/login");
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-navy px-6 py-3">
        <div className="flex items-center gap-3">
          <Logo to="/admin" />
          <span className="rounded-full border border-line px-2 py-0.5 text-xs text-muted">Admin</span>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-white/10"
            aria-label="Profile menu"
          >
            <Avatar name={user.display_name || user.username} src={user.avatar_url} />
            <span className="text-sm font-medium">{user.display_name || user.username}</span>
            <Icon name="chevron" className="text-muted" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-lg border border-line bg-surface py-2 text-sm shadow-xl">
              <p className="px-4 pb-2 text-xs text-muted">
                Signed in as <span className="text-snow">@{user.username}</span>
              </p>
              <button
                type="button"
                onClick={() => { setMenuOpen(false); navigate("/admin/lists"); }}
                className="block w-full px-4 py-2 text-left hover:bg-raised"
              >
                PelikuLog lists
              </button>
              <button
                type="button"
                onClick={() => { setMenuOpen(false); setShowEdit(true); }}
                className="block w-full px-4 py-2 text-left hover:bg-raised"
              >
                Edit profile
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="block w-full px-4 py-2 text-left text-danger hover:bg-raised"
              >
                Log out
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="flex flex-1">
        <aside className="w-56 shrink-0 border-r border-line p-4">
          <nav className="space-y-1">
            {LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `block rounded-lg px-3 py-2 text-sm ${
                    isActive ? "bg-navy text-snow" : "text-muted hover:text-snow"
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="admin-content min-w-0 flex-1 p-10">
          <Outlet />
        </main>
      </div>

      {showEdit && (
        <EditProfileModal
          profile={user}
          showBio={false}
          onClose={() => setShowEdit(false)}
          onSaved={handleProfileSaved}
        />
      )}
    </div>
  );
}
