import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import Logo from "./Logo";
import Icon from "./Icon";

// Active links get a garnet underline
function navClass({ isActive }) {
  return `border-b-2 py-1 text-sm ${
    isActive ? "border-garnet text-snow" : "border-transparent text-muted hover:text-snow"
  }`;
}

export default function Navbar() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  function handleSearch(event) {
    event.preventDefault();
    navigate(`/browse?q=${encodeURIComponent(search.trim())}`);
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

          <Link to="/login" className="text-sm text-muted hover:text-snow">Log in</Link>
          <Link to="/register" className="btn-secondary">Sign up</Link>
        </nav>
      </div>
    </header>
  );
}
