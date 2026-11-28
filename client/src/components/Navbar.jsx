import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import Logo from "./Logo";
import Icon from "./Icon";
import Avatar from "./Avatar";
import { useAuth } from "../context/AuthContext";

// Active links get a garnet underline
function navClass({ isActive }) {
  return `border-b-2 py-1 text-sm ${
    isActive ? "border-garnet text-snow" : "border-transparent text-muted hover:text-snow"
  }`;
}

export default function Navbar() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  function handleSearch(event) {
    event.preventDefault();
    navigate(`/browse?q=${encodeURIComponent(search.trim())}`);
  }

  function handleLogout() {
    setMenuOpen(false);
    logout();
    navigate("/");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-black">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-6 px-6 py-3">
        <Logo />

        <form onSubmit={handleSearch} className="relative w-full max-w-sm">
          <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search a film or series"
            className="input pl-9"
          />
        </form>

        <nav className="flex items-center gap-5">
          <NavLink to="/browse" className={navClass}>Browse</NavLink>
          <NavLink to="/lists" className={navClass}>Lists</NavLink>

          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex items-center gap-1"
                aria-label="Account menu"
              >
                <Avatar name={user.display_name || user.username} />
                <Icon name="chevron" className="text-muted" />
              </button>

              {menuOpen && (
                <div
                  className="absolute right-0 mt-2 w-48 rounded-lg border border-line bg-surface py-2 text-sm shadow-xl"
                  onClick={() => setMenuOpen(false)}
                >
                  <p className="px-4 pb-2 text-xs text-muted">@{user.username}</p>
                  <Link to="/profile" className="block px-4 py-2 hover:bg-raised">Profile</Link>
                  <Link to="/diary" className="block px-4 py-2 hover:bg-raised">Diary</Link>
                  <Link to="/watchlist" className="block px-4 py-2 hover:bg-raised">Watchlist</Link>
                  <Link to="/feed" className="block px-4 py-2 hover:bg-raised">Activity feed</Link>
                  {user.role === "admin" && (
                    <Link to="/admin" className="block px-4 py-2 text-gold hover:bg-raised">Admin</Link>
                  )}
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
          ) : (
            <>
              <Link to="/login" className="text-sm text-muted hover:text-snow">Log in</Link>
              <Link to="/register" className="btn-secondary">Sign up</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
