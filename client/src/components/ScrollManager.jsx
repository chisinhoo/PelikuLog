import { useEffect, useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

// Where each page in your browser history was scrolled to
const positions = {};

// New pages open at the top. Going back (or forward) returns you to
// where you were on that page, even if its content loads a moment later.
export default function ScrollManager() {
  const location = useLocation();
  const navigationType = useNavigationType();

  // We restore the scroll ourselves instead of letting the browser guess
  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  // Remember how far down this page is scrolled
  useLayoutEffect(() => {
    const key = location.key;

    function save() {
      positions[key] = window.scrollY;
    }

    window.addEventListener("scroll", save, { passive: true });
    return () => window.removeEventListener("scroll", save);
  }, [location.key]);

  useEffect(() => {
    // Clicking a link: start at the top (links with keepScroll or focusTabs, like the profile tabs, stay put)
    if (navigationType !== "POP") {
      if (!(location.state && (location.state.keepScroll || location.state.focusTabs))) {
        window.scrollTo(0, 0);
      }
      return;
    }

    // Back or forward: wait until the page is tall enough, then scroll back
    const target = positions[location.key] || 0;
    let tries = 0;

    const timer = setInterval(() => {
      tries += 1;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;

      if (maxScroll >= target || tries > 40) {
        window.scrollTo(0, target);
        clearInterval(timer);
      }
    }, 50);

    return () => clearInterval(timer);
  }, [location.key, navigationType]);

  return null;
}
