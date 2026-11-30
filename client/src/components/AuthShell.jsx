import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

// Splits the posters into columns for the collage
function splitIntoColumns(posters, count) {
  const columns = Array.from({ length: count }, () => []);
  posters.forEach((poster, index) => columns[index % count].push(poster));
  return columns;
}

// Log in and Create account: moving posters on the left (70%), form on the right (30%).
// On small screens the posters are hidden and the form takes the whole width.
export default function AuthShell({ title, subtitle, children }) {
  const [posters, setPosters] = useState([]);

  useEffect(() => {
    api.get("/titles/showcase")
      .then((response) => setPosters(response.data))
      .catch(() => setPosters([]));
  }, []);

  const columns = splitIntoColumns(posters, 4);

  return (
    <div className="grid min-h-screen grid-cols-1 bg-night lg:grid-cols-[70%_30%]">
      {/* LEFT: poster collage of popular, new and top rated films */}
      <section className="relative hidden h-screen overflow-hidden lg:block" aria-hidden="true">
        <div className="absolute inset-0 grid grid-cols-4 gap-4 px-4">
          {columns.map((column, index) => (
            <div key={index} className={`poster-column ${index % 2 === 1 ? "poster-column-down" : ""}`}>
              {/* Each column is shown twice so the movement loops without a gap */}
              {[...column, ...column].map((poster, i) => (
                <img
                  key={i}
                  src={poster}
                  alt=""
                  className="mb-4 aspect-[2/3] w-full rounded-xl object-cover shadow-xl"
                />
              ))}
            </div>
          ))}
        </div>

        {/* The fade that blends the posters into the form side */}
        <div className="fade-into-form pointer-events-none absolute inset-0" />
      </section>

      {/* RIGHT: branding, form and TMDB notice, all on one left edge */}
      <section className="relative z-10 flex min-h-screen flex-col px-8 py-10 sm:px-12 lg:px-10 xl:px-12">
        <div className="mx-auto flex w-full max-w-[360px] flex-1 flex-col">
          {/* Branding */}
          <header>
            <Link to="/" className="inline-flex items-center gap-4">
              <img src="/pelikulog-mark.svg" alt="" className="h-14 w-14" />
              <span className="font-display text-[34px] font-semibold leading-none lg:text-[42px]">
                Peliku<span className="text-gold">Log</span>
              </span>
            </Link>
            <p className="mt-3 text-[14px] font-medium text-muted">
              Keep a diary of everything you watch.
            </p>
          </header>

          {/* Heading and form, centered in the space that is left */}
          <main className="flex flex-1 flex-col justify-center py-8">
            <h1 className="font-display text-[26px] font-semibold leading-tight lg:text-[30px]">{title}</h1>
            {subtitle && <p className="mt-1.5 text-[14px] leading-6 text-muted">{subtitle}</p>}
            <div className="mt-7">{children}</div>
          </main>

          {/* TMDB notice (required) */}
          <p className="text-[10.5px] leading-5 text-muted/70">
            Posters from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.
          </p>
        </div>
      </section>
    </div>
  );
}
