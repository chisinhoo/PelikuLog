import { Link, NavLink, Outlet } from "react-router-dom";
import Logo from "../../components/Logo";

const LINKS = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/titles", label: "Titles" },
  { to: "/admin/reviews", label: "Reviews" },
  { to: "/admin/reports", label: "Reports" }
];

// Admin pages: navy top bar, sidebar on the left, page on the right
export default function AdminLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between bg-navy px-6 py-3">
        <div className="flex items-center gap-3">
          <Logo to="/admin" />
          <span className="text-xs text-muted">Admin</span>
        </div>
        <Link to="/" className="text-sm hover:underline">Back to PelikuLog</Link>
      </header>

      <div className="flex flex-1">
        <aside className="w-56 border-r border-line p-4">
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

        <main className="flex-1 p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
