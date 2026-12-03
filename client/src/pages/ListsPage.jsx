import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import ListCard from "../components/ListCard";
import FeaturedListCard from "../components/FeaturedListCard";
import LoadMore from "../components/LoadMore";

// The Lists page: the 3 featured PelikuLog lists on top (3 per row),
// then the lists posted by members (2 per row)
export default function ListsPage() {
  const { user } = useAuth();
  const [featured, setFeatured] = useState([]);
  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get("/lists", { params: { featured: 1 } }),
      api.get("/lists", { params: { members: 1, page: 1 } })
    ])
      .then(([featuredResponse, membersResponse]) => {
        setFeatured(featuredResponse.data.slice(0, 3));
        setLists(membersResponse.data.items);
        setHasMore(membersResponse.data.has_more);
        setPage(1);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  async function loadMore() {
    try {
      setLoadingMore(true);
      const response = await api.get("/lists", { params: { members: 1, page: page + 1 } });
      setLists([...lists, ...response.data.items]);
      setHasMore(response.data.has_more);
      setPage(page + 1);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <div className="page">
      <div className="flex items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <h1 className="heading">Lists</h1>
          <p className="mt-1 text-sm text-muted">Collections made by PelikuLog and its members.</p>
        </div>
        {user && user.role !== "admin" && <Link to="/lists/new" className="btn-primary">Create list</Link>}
      </div>

      {/* FEATURED: picked by PelikuLog, 3 per row */}
      {featured.length > 0 && (
        <section className="mt-10">
          <h2 className="section-title">Featured lists</h2>
          <div className="mt-6 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 lg:gap-10">
            {featured.map((list) => <FeaturedListCard key={list.id} list={list} />)}
          </div>
        </section>
      )}

      {/* MEMBERS: everyone else's lists, 2 per row */}
      <section className="mt-12">
        <h2 className="section-title">From members</h2>

        {loading ? (
          <p className="mt-6 text-muted">Loading lists...</p>
        ) : lists.length === 0 ? (
          <p className="mt-6 text-sm text-muted">No lists yet. Make the first one.</p>
        ) : (
          <>
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
              {lists.map((list) => <ListCard key={list.id} list={list} />)}
            </div>
            {hasMore && <LoadMore onClick={loadMore} loading={loadingMore} />}
          </>
        )}
      </section>
    </div>
  );
}
