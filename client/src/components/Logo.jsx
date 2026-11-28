import { Link } from "react-router-dom";

export default function Logo({ to = "/" }) {
  return (
    <Link to={to} className="flex items-center gap-2">
      <img src="/pelikulog-mark.svg" alt="" className="h-8 w-8" />
      <span className="font-display text-lg font-semibold">
        Peliku<span className="text-gold">Log</span>
      </span>
    </Link>
  );
}
