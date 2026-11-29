import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import Logo from "../../components/Logo";
import Avatar from "../../components/Avatar";
import Icon from "../../components/Icon";
import { useAuth } from "../../context/AuthContext";

const LINKS = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/titles", label: "Titles" },
  { to: "/admin/reviews", label: "Reviews" },
  { to: "/admin/reports", label: "Reports" }
];

// Admin pages: navy navbar with the profile menu, sidebar on the left, page on the right.
// There is no footer on admin pages.
export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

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
            <Avatar name={user.display_name || user.username} />
            <span className="text-sm font-medium">Profile</span>
            <Icon name="chevron" className="text-muted" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-lg border border-line bg-surface py-2 text-sm shadow-xl">
              <p className="px-4 pb-2 text-xs text-muted">
                Signed in as <span className="text-snow">@{user.username}</span>
              </p>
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
    </div>
  );
}
