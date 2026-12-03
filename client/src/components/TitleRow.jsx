import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import PosterCard from "./PosterCard";
import Icon from "./Icon";

// How far each row was scrolled, for every visit of the page.
// Pressing Back opens the same visit again, so the row returns to the same posters.
const rowPositions = {};

// A row of 10 posters that shows 5 at a time, with < and > buttons
export default function TitleRow({ title, subtitle, linkTo, linkText, titles }) {
  const track = useRef(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const location = useLocation();
  const positionKey = `${location.key}-${title}`;

  // Hides < at the start and > at the end
  function updateButtons() {
    const row = track.current;
    if (!row) return;
    setAtStart(row.scrollLeft <= 4);
    setAtEnd(row.scrollLeft + row.clientWidth >= row.scrollWidth - 4);
  }

  // When the posters arrive, scroll back to where this row was on this visit
  useEffect(() => {
    const row = track.current;
    if (row && rowPositions[positionKey]) {
      row.scrollLeft = rowPositions[positionKey];
    }
    updateButtons();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [titles]);

  function handleScroll() {
    rowPositions[positionKey] = track.current.scrollLeft;
    updateButtons();
  }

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
          onScroll={handleScroll}
          className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto lg:gap-6"
        >
          {titles.map((item) => (
            <div
              key={item.id}
              className="w-[calc((100%-2rem)/3)] shrink-0 snap-start sm:w-[calc((100%-3rem)/4)] lg:w-[calc((100%-6rem)/5)]"
            >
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
