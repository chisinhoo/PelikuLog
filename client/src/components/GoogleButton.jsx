import { useEffect, useRef, useState } from "react";

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

// Loads Google's sign-in script once, the first time a button needs it
let scriptPromise = null;
function loadGoogle() {
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = resolve;
      script.onerror = () => reject(new Error("Google sign-in couldn't load. Check your connection."));
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

// Google's official button (Google draws it, so the logo and colors are right).
// text: "signin_with" or "signup_with". onCredential(credential) runs after the person picks an account.
export default function GoogleButton({ text = "signin_with", onCredential }) {
  const boxRef = useRef(null);
  const callbackRef = useRef(onCredential);
  const [error, setError] = useState("");

  // Always call the newest onCredential
  callbackRef.current = onCredential;

  useEffect(() => {
    if (!CLIENT_ID) {
      setError("Google sign-in is off: add VITE_GOOGLE_CLIENT_ID to client/.env.");
      return undefined;
    }

    let cancelled = false;

    loadGoogle()
      .then(() => {
        if (cancelled || !boxRef.current) return;

        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (response) => callbackRef.current(response.credential)
        });

        window.google.accounts.id.renderButton(boxRef.current, {
          theme: "filled_black",
          size: "large",
          shape: "pill",
          text,
          width: Math.min(400, boxRef.current.offsetWidth || 320)
        });
      })
      .catch((err) => setError(err.message));

    return () => {
      cancelled = true;
    };
  }, [text]);

  return (
    <div>
      <div className="my-5 flex items-center gap-3 text-[12px] text-muted">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      <div ref={boxRef} className="flex justify-center" />
      {error && <p className="mt-2 text-center text-[12px] text-muted">{error}</p>}
    </div>
  );
}
