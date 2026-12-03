import { Link } from "react-router-dom";
import Logo from "./Logo";
import { CONTACT_EMAIL } from "../utils/site";

// Phones: the logo and copyright on one row, then the TMDB credit in small text.
// Laptops: the logo and description on the left, the copyright and TMDB credit on the right.
export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-12 md:mt-20">
      {/* A thin clapperboard stripe on top of the footer */}
      <div className="slate-bar" style={{ height: 6, borderRadius: 0 }} />

      <div className="bg-black">
        <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 md:flex md:items-center md:justify-between md:gap-10 md:py-10">
          {/* LEFT: the logo, with the copyright beside it on phones and the description under it on laptops */}
          <div className="flex items-center justify-between gap-4 md:block">
            <Logo />
            <p className="text-xs text-muted md:hidden">&copy; {year} PelikuLog</p>
            <p className="mt-3 hidden max-w-sm text-sm leading-6 text-muted md:block">
              A diary for the films and series you watch. Log them, rate them, review them and share your lists.
            </p>
          </div>

          {/* RIGHT: the copyright (laptops) and the TMDB credit */}
          <div className="mt-4 border-t border-line pt-4 text-xs text-muted md:mt-0 md:border-0 md:pt-0 md:text-right md:leading-6">
            <p className="hidden md:block">&copy; {year} PelikuLog</p>

            {/* TMDB attribution: smaller than the PelikuLog logo, as TMDB asks */}
            <div className="flex flex-col gap-1 md:mt-4 md:items-end md:gap-2">
              <div className="flex items-center gap-2 md:flex-col md:items-end">
                <a
                  href="https://www.themoviedb.org"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="The Movie Database (TMDB)"
                  className="shrink-0"
                >
                  <img src="/tmdb-logo.svg" alt="TMDB" className="h-2.5 w-auto md:h-3" />
                </a>
                <p className="text-[11px] leading-5 md:text-xs">Movie and TV data and artwork powered by TMDB.</p>
              </div>
              <p className="text-[10px] leading-4 text-muted/70 md:text-[11px] md:leading-5 md:whitespace-nowrap">
                This product uses the TMDB API but is not endorsed or certified by TMDB.
              </p>
            </div>

            <div className="mt-2 flex gap-4 text-[11px] md:mt-3 md:justify-end md:text-xs">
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
