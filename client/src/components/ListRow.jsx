import { Link } from "react-router-dom";

// One list in a list of lists: 4 overlapping posters, the name and the owner
export default function ListRow({ list }) {
  return (
    <Link to={`/lists/${list.id}`} className="flex items-center gap-6 border-b border-line py-5 hover:bg-surface">
      <div className="flex w-32 shrink-0">
        {list.posters.length === 0 && <div className="h-[72px] w-12 rounded bg-raised" />}
        {list.posters.map((poster, index) => (
          <img
            key={index}
            src={poster}
            alt=""
            className={`h-[72px] w-12 rounded object-cover shadow-lg ${index > 0 ? "-ml-5" : ""}`}
          />
        ))}
      </div>

      <div>
        <h2 className="font-display text-xl font-semibold">
          {list.name}
          {!list.is_public && <span className="ml-2 text-xs font-normal text-muted">Private</span>}
        </h2>
        <p className="text-xs text-muted">By {list.username}, {list.item_count} titles</p>
      </div>
    </Link>
  );
}
