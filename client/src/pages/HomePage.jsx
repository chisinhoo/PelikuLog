import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import PosterCard from "../components/PosterCard";
import Icon from "../components/Icon";
import { useAuth } from "../context/AuthContext";
import RecentReviews from "../components/RecentReviews";

// A heading with a link on the right, used by each home section
function Section({ title, linkTo, linkText, children }) {
  return (
    <section className="mt-12">
      <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
        <h2 className="section-title">{title}</h2>
        <Link to={linkTo} className="link">{linkText}</Link>
      </div>
      {children}
    </section>
  );
}

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [popular, setPopular] = useState([]);
  const [topRated, setTopRated] = useState([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    // TMDB lists first. If that fails (no API key or no internet), use PelikuLog's own lists.
    api.get("/titles/tmdb/popular")
      .then((response) => setPopular(response.data))
      .catch(() =>
        api.get("/titles", { params: { sort: "popular", limit: 6 } })
          .then((response) => setPopular(response.data.titles))
      )
      .catch(console.error);

    api.get("/titles/tmdb/top_rated")
      .then((response) => setTopRated(response.data))
      .catch(() =>
        api.get("/titles", { params: { sort: "rating", limit: 6 } })
          .then((response) => setTopRated(response.data.titles))
      )
      .catch(console.error);
  }, []);

  function handleSearch(event) {
    event.preventDefault();
    navigate(`/browse?q=${encodeURIComponent(search.trim())}`);
  }

  return (
    <div className="page">
      {/* HERO */}
      <section className="flex items-center justify-between gap-10 rounded-xl bg-navy px-12 py-12">
        <div className="max-w-lg">
          <h1 className="font-display text-5xl font-semibold leading-tight">
            What did you watch last night?
          </h1>
          <p className="mt-3 text-muted">A diary for the films and series you watch.</p>

          <form onSubmit={handleSearch} className="mt-6 flex gap-3">
            <div className="relative flex-1">
              <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search a film or series"
                className="input pl-9"
              />
            </div>
            <button type="submit" className="btn-primary">Log film</button>
          </form>

          {!user && (
            <Link to="/register" className="btn-text mt-4 inline-block">Create account</Link>
          )}
        </div>

        <div className="flex items-end gap-3">
          {popular.slice(0, 3).map((title, index) => (
            <img
              key={title.id}
              src={title.poster_url}
              alt={title.title}
              className={`w-32 rounded object-cover shadow-xl ${index === 1 ? "-translate-y-6" : ""}`}
            />
          ))}
        </div>
      </section>

      <Section title="Popular this week" linkTo="/browse" linkText="Browse all">
        <div className="grid grid-cols-6 gap-6">
          {popular.map((title) => (
            <PosterCard key={title.id} title={title} />
          ))}
        </div>
      </Section>

      <Section title="Recent reviews" linkTo="/feed" linkText="Activity feed">
        <RecentReviews />
      </Section>

      <Section title="Top rated" linkTo="/browse?sort=rating" linkText="Browse top rated">
        <div className="grid grid-cols-6 gap-6">
          {topRated.map((title) => (
            <PosterCard key={title.id} title={title} />
          ))}
        </div>
      </Section>
    </div>
  );
}
