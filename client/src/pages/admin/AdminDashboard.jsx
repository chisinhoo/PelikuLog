import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../../services/api";
import ReportsTable from "../../components/ReportsTable";
import ActivityChart from "../../components/ActivityChart";
import Avatar from "../../components/Avatar";
import { formatDate } from "../../utils/format";
import Toast from "../../components/Toast";
import Tabs from "../../components/Tabs";

// A box with a title and an optional "View all" link (the smaller dashboard sections use it)
function Panel({ title, linkTo, linkText, children }) {
  return (
    <section className="rounded-xl border border-line bg-surface p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="section-title">{title}</h2>
        {linkTo && <Link to={linkTo} className="text-sm text-lavender hover:underline">{linkText}</Link>}
      </div>
      {children}
    </section>
  );
}

// One bar split into colored parts, with each part's number and share below it
function SplitBar({ parts }) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);

  if (total === 0) {
    return <p className="text-sm text-muted">Nothing to show yet.</p>;
  }

  return (
    <div>
      <div className="flex h-4 overflow-hidden rounded-full bg-raised">
        {parts.map((part) => (
          <div key={part.label} className={part.color} style={{ width: `${(part.value / total) * 100}%` }} />
        ))}
      </div>

      <ul className="mt-4 grid grid-cols-2 gap-3">
        {parts.map((part) => (
          <li key={part.label} className="flex items-center gap-2 text-sm">
            <span className={`h-3 w-3 rounded-sm ${part.color}`} />
            <span className="text-muted">{part.label}</span>
            <span className="ml-auto font-semibold">{part.value.toLocaleString()}</span>
            <span className="w-10 text-right text-muted">{Math.round((part.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [toast, setToast] = useState(null);

  async function loadStats() {
    const response = await api.get("/admin/stats");
    setStats(response.data);
  }

  useEffect(() => {
    loadStats().catch(console.error);
  }, []);

  async function handleResolve(id) {
    try {
      await api.patch(`/admin/reports/${id}/resolve`);
      setToast({ text: "Report resolved. The review was kept." });
      await loadStats();
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to resolve the report."), error: true });
    }
  }

  async function handleRemoveReview(reviewId) {
    try {
      await api.delete(`/admin/reviews/${reviewId}`);
      setToast({ text: "Review removed." });
      await loadStats();
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to remove the review."), error: true });
    }
  }

  if (!stats) return <p className="text-base text-muted">Loading...</p>;

  const cards = [
    { label: "Users", value: stats.counts.users, week: stats.counts.users_week },
    { label: "Titles", value: stats.counts.titles },
    { label: "Reviews", value: stats.counts.reviews, week: stats.counts.reviews_week },
    { label: "Diary logs", value: stats.counts.diary_logs, week: stats.counts.diary_logs_week },
    { label: "Lists", value: stats.counts.lists },
    { label: "Open reports", value: stats.counts.open_reports },
    { label: "Suspended users", value: stats.counts.suspended_users }
  ];

  return (
    <div>
      <h1 className="heading border-b border-line pb-4">Dashboard</h1>

      <div className="grid grid-cols-7 divide-x divide-line border-b border-line py-6">
        {cards.map((card) => (
          <div key={card.label} className="px-4 first:pl-0">
            <p className="whitespace-nowrap text-base text-muted">{card.label}</p>
            <p className="mt-1 font-display text-5xl font-semibold">{Number(card.value).toLocaleString()}</p>
            {card.week !== undefined && (
              <p className="mt-1 text-sm text-completed">+{Number(card.week).toLocaleString()} this week</p>
            )}
          </div>
        ))}
      </div>

      <div className="mb-4 mt-10 flex items-center justify-between">
        <h2 className="section-title text-3xl">Activity in the last 7 days</h2>
        <div className="flex gap-5 text-sm text-muted">
          <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm bg-garnet" /> Reviews</span>
          <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm bg-lavender" /> Diary logs</span>
        </div>
      </div>

      <ActivityChart days={stats.activity} />

      <div className="mb-4 mt-10 flex items-center justify-between">
        <h2 className="section-title text-3xl">Latest reports</h2>
        <Link to="/admin/reports" className="text-base text-lavender hover:underline">View all reports</Link>
      </div>

      <ReportsTable
        reports={stats.latestReports}
        onResolve={handleResolve}
        onRemoveReview={handleRemoveReview}
      />

      <div className="mt-10 grid grid-cols-2 gap-6">
        <Panel title="Newest users" linkTo="/admin/users" linkText="View all users">
          {stats.newestUsers.length === 0 ? (
            <p className="text-sm text-muted">No members yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {stats.newestUsers.map((member) => (
                <li key={member.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={member.display_name || member.username} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{member.display_name || member.username}</p>
                    <p className="text-sm text-muted">@{member.username}</p>
                  </div>
                  <span className="text-sm text-muted">{formatDate(member.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Latest reviews" linkTo="/admin/reviews" linkText="View all reviews">
          {stats.latestReviews.length === 0 ? (
            <p className="text-sm text-muted">No reviews yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {stats.latestReviews.map((review) => (
                <li key={review.id} className="py-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate font-semibold">{review.title}</p>
                    <span className="shrink-0 text-sm">
                      <span className="text-gold">★</span> {Number(review.rating).toFixed(1)}
                    </span>
                  </div>
                  <p className="truncate text-sm text-muted">@{review.username}: {review.body}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-6">
        <Panel title="Most logged titles">
          {stats.mostLogged.length === 0 ? (
            <p className="text-sm text-muted">Nothing has been logged yet.</p>
          ) : (
            <ol className="divide-y divide-line">
              {stats.mostLogged.map((title, index) => (
                <li key={title.id} className="flex items-center gap-3 py-2">
                  <span className="w-5 text-sm text-muted">{index + 1}</span>
                  <img src={title.poster_url} alt="" className="h-12 w-8 rounded object-cover" />
                  <p className="min-w-0 flex-1 truncate font-semibold">{title.title}</p>
                  <span className="text-sm text-muted">{title.logs} {Number(title.logs) === 1 ? "log" : "logs"}</span>
                </li>
              ))}
            </ol>
          )}
        </Panel>

        <Panel title="Highest rated on PelikuLog">
          {stats.highestRated.length === 0 ? (
            <p className="text-sm text-muted">No title has 2 reviews yet.</p>
          ) : (
            <ol className="divide-y divide-line">
              {stats.highestRated.map((title, index) => (
                <li key={title.id} className="flex items-center gap-3 py-2">
                  <span className="w-5 text-sm text-muted">{index + 1}</span>
                  <img src={title.poster_url} alt="" className="h-12 w-8 rounded object-cover" />
                  <p className="min-w-0 flex-1 truncate font-semibold">{title.title}</p>
                  <span className="text-sm">
                    <span className="text-gold">★</span> {Number(title.avg_rating).toFixed(1)}
                    <span className="text-muted"> · {title.review_count} reviews</span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-6">
        <Panel title="Diary status">
          <SplitBar
            parts={[
              { label: "Plan to watch", value: stats.diaryStatus.plan, color: "bg-plan" },
              { label: "Watching", value: stats.diaryStatus.watching, color: "bg-watching" },
              { label: "Completed", value: stats.diaryStatus.completed, color: "bg-completed" },
              { label: "Dropped", value: stats.diaryStatus.dropped, color: "bg-dropped" }
            ]}
          />
        </Panel>

        <Panel title="Films and series">
          <SplitBar
            parts={[
              { label: "Films", value: stats.titleTypes.film, color: "bg-lavender" },
              { label: "Series", value: stats.titleTypes.series, color: "bg-gold" }
            ]}
          />
        </Panel>
      </div>

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
