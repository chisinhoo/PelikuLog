import { useEffect, useRef } from "react";

const EVENT = "pelikulog:changed";

// Tells every open part of the site that a log, watchlist entry or like changed
export function announceChange() {
  window.dispatchEvent(new Event(EVENT));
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
