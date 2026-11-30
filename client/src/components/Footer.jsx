import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="mt-20">
      {/* A thin clapperboard stripe on top of the footer */}
      <div className="slate-bar" style={{ height: 6, borderRadius: 0 }} />

      <div className="bg-black">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-10 px-6 py-10">
          <div>
            <Logo />
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted">
              A diary for the films and series you watch. Log them, rate them, review them and share your lists.
            </p>
          </div>

          <div className="text-right text-xs leading-6 text-muted">
            <p>&copy; {new Date().getFullYear()} PelikuLog</p>

            {/* TMDB attribution: smaller than the PelikuLog logo, as TMDB asks */}
            <div className="mt-4 flex flex-col items-end gap-2">
              <a
                href="https://www.themoviedb.org"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="The Movie Database (TMDB)"
              >
                <img src="/tmdb-logo.svg" alt="TMDB" className="h-3 w-auto" />
              </a>
              <p className="leading-5">Movie and TV data and artwork powered by TMDB.</p>
              <p className="whitespace-nowrap text-[11px] leading-5 text-muted/70">
                This product uses the TMDB API but is not endorsed or certified by TMDB.
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
