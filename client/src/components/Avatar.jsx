import { useState } from "react";

// A round avatar: the profile picture, or the first letter of the name when there is none
// (or when the picture can't load)
const COLORS = ["bg-navy", "bg-garnet", "bg-raised", "bg-[#3b2f6b]"];

export default function Avatar({ name = "?", src: original = null, size = "h-8 w-8 text-sm" }) {
  const [failed, setFailed] = useState(null); // the picture that couldn't load

  // Google pictures come at 96px ("=s96-c" at the end): ask for 400px so they're sharp
  const src = original && original.includes("googleusercontent.com")
    ? original.replace(/=s\d+(-c)?$/, "=s400-c")
    : original;

  if (src && failed !== src) {
    return (
      <img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailed(src)}
        className={`inline-block shrink-0 rounded-full border border-line object-cover ${size}`}
      />
    );
  }

  const letter = name.charAt(0).toUpperCase();
  const color = COLORS[name.length % COLORS.length];

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-line font-semibold ${color} ${size}`}
    >
      {letter}
    </span>
  );
}
