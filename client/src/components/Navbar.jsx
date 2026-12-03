import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import Logo from "./Logo";
import Icon from "./Icon";
import Avatar from "./Avatar";
import QuickLog from "./QuickLog";
import Toast from "./Toast";
import { useAuth } from "../context/AuthContext";

// Active links get a garnet underline
function navClass({ isActive }) {
  return `border-b-2 py-1 text-sm ${
    isActive ? "border-garnet text-snow" : "border-transparent text-muted hover:text-snow"
  }`;
}

// The account menu's links to profile tabs, in the same order as the tabs
const PROFILE_LINKS = [
  { to: "/profile/activity", label: "Activity" },
  { to: "/profile/diary", label: "Diary" },
  { to: "/profile/films", label: "Films" },
  { to: "/profile/series", label: "Series" },
  { to: "/profile/likes", label: "Likes" },
  { to: "/profile/reviews", label: "Reviews" },
  { to: "/profile/watchlist", label: "Watchlist" },
  { to: "/profile/lists", label: "Lists" },
  { to: "/profile/network", label: "Network" }
];

export default function Navbar() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false); // the ☰ menu on phones
  const closeTimer = useRef(null);
  const menuRef = useRef(null);

  // While the menu is open, a tap or click anywhere outside it closes it
  useEffect(() => {
    if (!menuOpen) return undefined;

    function closeOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [menuOpen]);
  const [quickLog, setQuickLog] = useState(false);
  const [toast, setToast] = useState(null);

  // The menu opens when the mouse is over the picture...
  function openMenu() {
    clearTimeout(closeTimer.current);
    setMenuOpen(true);
  }

  // ...and closes a moment after the mouse leaves (the delay lets you move onto the menu)
  function closeSoon() {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMenuOpen(false), 300);
  }

  function handleSearch(event) {
    event.preventDefault();
    navigate(`/browse?q=${encodeURIComponent(search.trim())}`);
    setSearch("");
    setMobileOpen(false);
  }

  function handleLogout() {
    setMenuOpen(false);
    logout();
    navigate("/");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-black">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 py-3 sm:px-6 md:gap-6">
        <Logo />

        <form onSubmit={handleSearch} className="relative hidden w-full max-w-sm md:block">
          <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search a film or series"
            className="input pl-9"
          />
        </form>

        <nav className="flex items-center gap-3 sm:gap-5">
          <div className="hidden items-center gap-5 md:flex">
            <NavLink to="/browse" className={navClass}>Browse</NavLink>
            <NavLink to="/lists" className={navClass}>Lists</NavLink>
            <NavLink to="/community" className={navClass}>Community</NavLink>
          </div>

          {user && (
            <button
              type="button"
              onClick={() => setQuickLog(true)}
              className="btn-primary flex items-center gap-1.5 py-1.5"
            >
              <Icon name="plus" size={16} strokeWidth={3} />
              <span className="hidden sm:inline">Log</span>
            </button>
          )}

          {user ? (
            <div
              ref={menuRef}
              className="relative"
              onPointerEnter={(e) => e.pointerType === "mouse" && openMenu()}
              onPointerLeave={(e) => e.pointerType === "mouse" && closeSoon()}
            >
              <button
                type="button"
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex items-center gap-1"
                aria-label="Account menu"
              >
                <Avatar name={user.display_name || user.username} src={user.avatar_url} />
                <Icon name="chevron" className={`text-muted transition-transform ${menuOpen ? "rotate-180" : ""}`} />
              </button>

              {menuOpen && (
                <div
                  className="absolute right-0 top-full max-h-[80vh] w-48 overflow-y-auto rounded-lg border border-line bg-surface py-2 text-sm shadow-xl"
                  onClick={() => setMenuOpen(false)}
                >
                  <p className="px-4 pb-2 text-xs text-muted">@{user.username}</p>
                  <Link to="/" className="block px-4 py-2 hover:bg-raised">Home</Link>
                  <Link to="/profile" className="block px-4 py-2 hover:bg-raised">Profile</Link>
                  <div className="my-1 border-t border-line" />
                  {PROFILE_LINKS.map((link) => (
                    <Link key={link.to} to={link.to} state={{ focusTabs: true }} className="block px-4 py-2 hover:bg-raised">
                      {link.label}
                    </Link>
                  ))}
                  <div className="my-1 border-t border-line" />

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
              <Link to="/login" className="hidden text-sm text-muted hover:text-snow md:inline">Log in</Link>
              <Link to="/register" className="btn-primary">Sign up</Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Menu"
            aria-expanded={mobileOpen}
            className="rounded-lg p-1.5 text-muted hover:text-snow md:hidden"
          >
            <Icon name={mobileOpen ? "x" : "menu"} size={22} />
          </button>
        </nav>
      </div>

      {/* PHONES: search and the page links, under the navbar */}
      {mobileOpen && (
        <div className="border-t border-line px-4 pb-4 pt-3 md:hidden">
          <form onSubmit={handleSearch} className="relative">
            <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search a film or series"
              className="input pl-9"
            />
          </form>

          <div className="mt-3 flex flex-col text-[15px]" onClick={() => setMobileOpen(false)}>
            <NavLink to="/browse" className="border-b border-line py-3">Browse</NavLink>
            <NavLink to="/lists" className="border-b border-line py-3">Lists</NavLink>
            <NavLink to="/community" className="border-b border-line py-3">Community</NavLink>
            {!user && <NavLink to="/login" className="py-3 text-muted">Log in</NavLink>}
          </div>
        </div>
      )}

      {quickLog && (
        <QuickLog
          onClose={() => setQuickLog(false)}
          onDone={(message) => {
            setQuickLog(false);
            setToast({ text: message });
          }}
        />
      )}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </header>
  );
}
