import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import MemberCard from "../components/MemberCard";
import MemberRow from "../components/MemberRow";
import LoadMore from "../components/LoadMore";
import Toast from "../components/Toast";

export default function CommunityPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [featured, setFeatured] = useState([]);
  const [members, setMembers] = useState([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [toast, setToast] = useState(null);

  // The admin can't follow anyone, so the + buttons are hidden for them
  const canFollow = !user || user.role !== "admin";

  useEffect(() => {
    setLoading(true);

    Promise.all([api.get("/members/featured"), api.get("/members", { params: { page: 0 } })])
      .then(([featuredResponse, membersResponse]) => {
        setFeatured(featuredResponse.data);
        setMembers(membersResponse.data.items);
        setHasMore(membersResponse.data.has_more);
        setPage(0);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user?.id]);

  async function loadMore() {
    try {
      setLoadingMore(true);
      const response = await api.get("/members", { params: { page: page + 1 } });
      setMembers((current) => [...current, ...response.data.items]);
      setHasMore(response.data.has_more);
      setPage(page + 1);
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to load more members."), error: true });
    } finally {
      setLoadingMore(false);
    }
  }

  // Follows or unfollows, and updates the member wherever they show (featured and the list)
  async function toggleFollow(member) {
    if (!user) {
      navigate("/login", { state: { from: "/community" } });
      return;
    }

    try {
      const response = await api.post(`/users/${member.username}/follow`);
      const update = (list) =>
        list.map((m) => (m.id === member.id ? { ...m, is_following: response.data.is_following } : m));

      setFeatured(update);
      setMembers(update);
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to follow this member."), error: true });
    }
  }

  const onFollow = canFollow ? toggleFollow : undefined;

  return (
    <div className="page">
      <div className="border-b border-line pb-4">
        <h1 className="heading">Community</h1>
        <p className="mt-1 text-sm text-muted">Find people who watch what you watch, and follow them.</p>
      </div>

      {loading ? (
        <p className="mt-10 text-muted">Loading members...</p>
      ) : (
        <>
          {/* FEATURED: 4 members picked by PelikuLog */}
          {featured.length > 0 && (
            <section className="mt-10">
              <h2 className="section-title">Featured members</h2>
              <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {featured.map((member) => (
                  <MemberCard key={member.id} member={member} onFollow={onFollow} />
                ))}
              </div>
            </section>
          )}

          {/* EVERYONE: one per row, the most followed first */}
          <section className="mt-12">
            <h2 className="section-title">All members</h2>

            {members.length === 0 ? (
              <p className="mt-6 text-sm text-muted">No members yet.</p>
            ) : (
              <>
                <ul className="mt-4 border-t border-line">
                  {members.map((member) => (
                    <MemberRow key={member.id} member={member} onFollow={onFollow} />
                  ))}
                </ul>
                {hasMore && <LoadMore onClick={loadMore} loading={loadingMore} />}
              </>
            )}
          </section>
        </>
      )}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
