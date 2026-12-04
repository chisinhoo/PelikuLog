import { useEffect, useRef } from "react";

const EVENT = "pelikulog:changed";

// Tells every open part of the site that a log, watchlist entry or like changed
export function announceChange() {
  window.dispatchEvent(new Event(EVENT));
}

const SEARCH_EVENT = "pelikulog:search-results";

// Browse tells the search box how many results a search found
export function announceSearchResults(q, total) {
  window.dispatchEvent(new CustomEvent(SEARCH_EVENT, { detail: { q, total } }));
}

// Runs callback({ q, total }) after every search on Browse
export function useOnSearchResults(callback) {
  const saved = useRef(callback);

  useEffect(() => {
    saved.current = callback;
  });

  useEffect(() => {
    const handler = (event) => saved.current(event.detail);
    window.addEventListener(SEARCH_EVENT, handler);
    return () => window.removeEventListener(SEARCH_EVENT, handler);
  }, []);
}

// Runs callback whenever announceChange() is called anywhere on the site
export function useOnChange(callback) {
  const saved = useRef(callback);

  // Always call the newest version of callback
  useEffect(() => {
    saved.current = callback;
  });

  useEffect(() => {
    const handler = () => saved.current();
    window.addEventListener(EVENT, handler);
    return () => window.removeEventListener(EVENT, handler);
  }, []);
}
