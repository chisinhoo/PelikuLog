import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import PosterCard from "./PosterCard";
import Icon from "./Icon";

// A row of 10 posters that shows 5 at a time, with < and > buttons
export default function TitleRow({ title, subtitle, linkTo, linkText, titles }) {
  const track = useRef(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  // Hides < at the start and > at the end
  function updateButtons() {
    const row = track.current;
    if (!row) return;
    setAtStart(row.scrollLeft <= 4);
    setAtEnd(row.scrollLeft + row.clientWidth >= row.scrollWidth - 4);
  }

  useEffect(updateButtons, [titles]);

  // Moves the row by one poster (its width plus the 24px gap)
  function scroll(direction) {
    const row = track.current;
    const poster = row.firstElementChild;
    row.scrollBy({ left: direction * (poster.offsetWidth + 24), behavior: "smooth" });
  }

  if (!titles || titles.length === 0) return null;

  return (
    <section className="mt-14">
      <div className="mb-5 flex items-end justify-between border-b border-line pb-3">
        <div>
          <h2 className="section-title">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
        </div>
        {linkTo && <Link to={linkTo} className="link">{linkText}</Link>}
      </div>

      <div className="relative">
        <button
          type="button"
          onClick={() => scroll(-1)}
          disabled={atStart}
          aria-label={`Previous titles in ${title}`}
          className="carousel-btn -left-5"
        >
          <Icon name="left" size={20} />
        </button>

        <div
          ref={track}
          onScroll={updateButtons}
          className="no-scrollbar flex snap-x snap-mandatory gap-6 overflow-x-auto"
        >
          {titles.map((item) => (
            <div key={item.id} className="w-[calc((100%-6rem)/5)] shrink-0 snap-start">
              <PosterCard title={item} showRating />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => scroll(1)}
          disabled={atEnd}
          aria-label={`Next titles in ${title}`}
          className="carousel-btn -right-5"
        >
          <Icon name="right" size={20} />
        </button>
      </div>
    </section>
  );
}
