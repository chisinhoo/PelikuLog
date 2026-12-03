import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="mt-20">
      {/* A thin clapperboard stripe on top of the footer */}
      <div className="slate-bar" style={{ height: 6, borderRadius: 0 }} />

      <div className="bg-black">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-center md:gap-10">
          <div>
            <Logo />
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted">
              A diary for the films and series you watch. Log them, rate them, review them and share your lists.
            </p>
          </div>

          <div className="text-xs leading-6 text-muted md:text-right">
            <p>&copy; {new Date().getFullYear()} PelikuLog</p>

            {/* TMDB attribution: smaller than the PelikuLog logo, as TMDB asks */}
            <div className="mt-4 flex flex-col items-start gap-2 md:items-end">
              <a
                href="https://www.themoviedb.org"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="The Movie Database (TMDB)"
              >
                <img src="/tmdb-logo.svg" alt="TMDB" className="h-3 w-auto" />
              </a>
              <p className="leading-5">Movie and TV data and artwork powered by TMDB.</p>
              <p className="text-[11px] leading-5 text-muted/70 md:whitespace-nowrap">
                This product uses the TMDB API but is not endorsed or certified by TMDB.
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
