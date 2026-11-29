import { Link } from "react-router-dom";

export default function Logo({ to = "/" }) {
  return (
    <Link to={to} className="flex items-center gap-2">
      <img src="/pelikulog-mark.svg" alt="" className="h-9 w-9" />
      <span className="font-display text-[28px] font-semibold leading-none">
        Peliku<span className="text-gold">Log</span>
      </span>
    </Link>
  );
}
