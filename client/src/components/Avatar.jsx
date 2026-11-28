// A round avatar showing the first letter of the name
const COLORS = ["bg-navy", "bg-garnet", "bg-raised", "bg-[#3b2f6b]"];

export default function Avatar({ name = "?", size = "h-8 w-8 text-sm" }) {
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
