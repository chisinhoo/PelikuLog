import { Link } from "react-router-dom";
import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto flex max-w-[1200px] items-start justify-between gap-6 px-6 py-8">
        <div>
          <Logo />
          <p className="mt-2 text-sm text-muted">A place for everything you watch.</p>
          <p className="mt-4 text-xs text-muted">
            This product uses the TMDB API but is not endorsed or certified by TMDB.
          </p>
        </div>

        <nav className="flex gap-5 text-sm text-muted">
          <Link to="/diary" className="hover:text-snow">Diary</Link>
          <Link to="/watchlist" className="hover:text-snow">Watchlist</Link>
          <Link to="/profile" className="hover:text-snow">Profile</Link>
          <Link to="/feed" className="hover:text-snow">Activity feed</Link>
        </nav>
      </div>
    </footer>
  );
}
