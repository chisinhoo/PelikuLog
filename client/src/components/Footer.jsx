import { Link } from "react-router-dom";
import Logo from "./Logo";
import { CONTACT_EMAIL } from "../utils/site";

// One slim row on laptops: logo and copyright on the left, the TMDB credit and links on the right.
// Phones: logo and copyright on one row, then the TMDB credit and links under a thin line.
export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-12 md:mt-16">
      {/* A thin clapperboard stripe on top of the footer */}
      <div className="slate-bar" style={{ height: 4, borderRadius: 0 }} />

      <div className="bg-black">
        <div className="mx-auto max-w-[1200px] px-4 py-5 sm:px-6 md:flex md:items-center md:justify-between md:gap-8">
          {/* LEFT: logo and copyright */}
          <div className="flex items-center justify-between gap-5 md:justify-start">
            <Logo />
            <p className="text-xs text-muted">&copy; {year} PelikuLog</p>
          </div>

          {/* RIGHT: the TMDB credit (smaller than the PelikuLog logo, as TMDB asks) and the links */}
          <div className="mt-4 flex flex-col gap-1.5 border-t border-line pt-4 text-[11px] leading-5 text-muted md:mt-0 md:items-end md:border-0 md:pt-0 md:text-right">
            <div className="flex items-center gap-2">
              <a
                href="https://www.themoviedb.org"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="The Movie Database (TMDB)"
                className="shrink-0"
              >
                <img src="/tmdb-logo.svg" alt="TMDB" className="h-2.5 w-auto" />
              </a>
              <p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
            </div>

            <div className="flex gap-4">
              <Link to="/privacy" className="hover:text-snow hover:underline">Privacy Policy</Link>
              <Link to="/terms" className="hover:text-snow hover:underline">Terms of Service</Link>
              <a href={`mailto:${CONTACT_EMAIL}`} title={CONTACT_EMAIL} className="hover:text-snow hover:underline">
                Contact
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
