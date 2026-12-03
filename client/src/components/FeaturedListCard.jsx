import { Link } from "react-router-dom";
import Avatar from "./Avatar";

// A featured PelikuLog list: 5 posters overlapping in a wide row, the name, and "Created by PelikuLog"
export default function FeaturedListCard({ list }) {
  const posters = [...list.posters, null, null, null, null, null].slice(0, 5);

  return (
    <article>
      <Link to={`/lists/${list.id}`} className="group block">
        <div className="flex">
          {posters.map((poster, index) =>
            poster ? (
              <img
                key={index}
                src={poster}
                alt=""
                style={{ zIndex: 5 - index }}
                className={`${index ? "-ml-[12%]" : ""} aspect-[2/3] w-[28%] rounded-md object-cover shadow-xl ring-1 ring-black/60 transition-transform duration-150 group-hover:-translate-y-1`}
              />
            ) : (
              <div
                key={index}
                style={{ zIndex: 5 - index }}
                className={`${index ? "-ml-[12%]" : ""} aspect-[2/3] w-[28%] rounded-md bg-raised ring-1 ring-black/60`}
              />
            )
          )}
        </div>
        <h3 className="mt-4 font-display text-xl font-semibold leading-tight group-hover:text-lavender">{list.name}</h3>
      </Link>

      <p className="mt-2 flex items-center gap-2 text-sm text-muted">
        <Avatar name="PelikuLog" src={list.avatar_url} size="h-5 w-5 text-[10px]" />
        Created by <span className="text-snow">PelikuLog</span>
        <span>·</span>
        {list.item_count} {Number(list.item_count) === 1 ? "title" : "titles"}
      </p>
    </article>
  );
}
