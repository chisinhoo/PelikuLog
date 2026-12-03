import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import FeaturedBanner from "../components/FeaturedBanner";
import TitleRow from "../components/TitleRow";
import RecentReviews from "../components/RecentReviews";

// Each row comes from /api/titles/home/<key>
const TOP_ROWS = [
  { key: "popular-films", title: "Popular films this week", linkTo: "/browse?sort=popular-films", linkText: "Browse films" },
  { key: "popular-series", title: "Popular series this week", linkTo: "/browse?sort=popular-series", linkText: "Browse series" },
  { key: "pinoy", title: "Pelikulang Pinoy", subtitle: "The highest rated Filipino films on TMDB.", linkTo: "/browse?sort=pinoy", linkText: "Browse Pelikulang Pinoy" }
];

const BOTTOM_ROWS = [
  { key: "top-films", title: "Top rated films", linkTo: "/browse?sort=top-films", linkText: "Browse top rated" },
  { key: "top-series", title: "Top rated series", linkTo: "/browse?sort=top-series", linkText: "Browse top rated" },
  { key: "hidden-gems", title: "Hidden gems", subtitle: "Highly rated films that not many people have found yet.", linkTo: "/browse?sort=hidden-gems", linkText: "Browse hidden gems" }
];

export default function HomePage() {
  const [featured, setFeatured] = useState(null);
  const [rows, setRows] = useState({});

  useEffect(() => {
    api.get("/titles/featured")
      .then((response) => setFeatured(response.data))
      .catch(console.error);

    // Load every row at the same time; each one appears when it is ready
    [...TOP_ROWS, ...BOTTOM_ROWS].forEach((row) => {
      api.get(`/titles/home/${row.key}`)
        .then((response) => setRows((previous) => ({ ...previous, [row.key]: response.data })))
        .catch(console.error);
    });
  }, []);

  function renderRow(row) {
    return (
      <TitleRow
        key={row.key}
        title={row.title}
        subtitle={row.subtitle}
        linkTo={row.linkTo}
        linkText={row.linkText}
        titles={rows[row.key]}
      />
    );
  }

  return (
    <>
      {/* Full width, like the backdrop on a title page */}
      <FeaturedBanner title={featured} />

      <div className="page pt-0">
        {TOP_ROWS.map(renderRow)}

        <section className="mt-14">
          <div className="mb-2 flex items-center justify-between border-b border-line pb-3">
            <h2 className="section-title">Recent reviews</h2>
            <Link to="/feed" className="link">Activity feed</Link>
          </div>
          <RecentReviews />
        </section>

        {BOTTOM_ROWS.map(renderRow)}
      </div>
    </>
  );
}
