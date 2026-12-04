import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";
import { useAuth } from "./AuthContext";
import { announceChange } from "../utils/events";

const LikesContext = createContext(null);

// Remembers which films and series the logged-in member liked,
// so every poster on the site can show a heart
export function LikesProvider({ children }) {
  const { user } = useAuth();
  const [likedIds, setLikedIds] = useState(new Set());

  useEffect(() => {
    if (!user) {
      setLikedIds(new Set());
      return;
    }

    api.get("/likes/mine")
      .then((response) => setLikedIds(new Set(response.data)))
      .catch(console.error);
  }, [user]);

  // Called after the heart on a title page is clicked
  function setLiked(titleId, liked) {
    setLikedIds((previous) => {
      const next = new Set(previous);
      if (liked) {
        next.add(titleId);
      } else {
        next.delete(titleId);
      }
      return next;
    });
    announceChange();
  }

  return (
    <LikesContext.Provider value={{ likedIds, setLiked }}>
      {children}
    </LikesContext.Provider>
  );
}

// Outside the provider (the admin pages) nothing is liked
export function useLikes() {
  return useContext(LikesContext) || { likedIds: new Set(), setLiked: () => {} };
}
