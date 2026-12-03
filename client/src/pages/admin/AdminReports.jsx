import { useEffect, useState } from "react";
import api, { errorMessage } from "../../services/api";
import ReportsTable from "../../components/ReportsTable";
import CommentReportsTable from "../../components/CommentReportsTable";
import Toast from "../../components/Toast";
import Tabs from "../../components/Tabs";
import Icon from "../../components/Icon";
import LoadMore from "../../components/LoadMore";

export default function AdminReports() {
  const [kind, setKind] = useState("reviews"); // "reviews" or "comments"
  const [reports, setReports] = useState(null); // null = still loading
  const [commentReports, setCommentReports] = useState([]);
  const [toast, setToast] = useState(null);
  const [tab, setTab] = useState("open"); // "open", "resolved" or "all"
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(25); // rows shown before "Load more"

  // A new kind, tab or search starts again from the first 25
  useEffect(() => {
    setLimit(25);
  }, [kind, tab, search]);

  async function loadReports() {
    const [reviewResponse, commentResponse] = await Promise.all([
      api.get("/admin/reports"),
      api.get("/admin/comment-reports")
    ]);
    setReports(reviewResponse.data);
    setCommentReports(commentResponse.data);
  }

  useEffect(() => {
    loadReports().catch(console.error);
  }, []);

  // Runs one admin action, then shows a message and reloads the reports
  async function run(action, success, failure) {
    try {
      await action();
      setToast({ text: success });
      await loadReports();
    } catch (err) {
      setToast({ text: errorMessage(err, failure), error: true });
    }
  }

  // Reports that match the search (reason, reporter, author, title or list)
  const word = search.trim().toLowerCase();
  const source = kind === "reviews" ? reports || [] : commentReports;
  const all = source.filter((report) =>
    !word ||
    [report.reason, report.reported_by, report.review_author, report.title, report.comment_author, report.list_name]
      .some((text) => String(text || "").toLowerCase().includes(word))
  );
  const counts = {
    open: all.filter((report) => report.status === "open").length,
    resolved: all.filter((report) => report.status === "resolved").length,
    all: all.length
  };
  const shown = tab === "all" ? all : all.filter((report) => report.status === tab);
  const openComments = commentReports.filter((report) => report.status === "open").length;

  return (
    <div>
      <h1 className="heading">Reports</h1>

      {/* What was reported: reviews or list comments */}
      <div className="mt-6 inline-flex rounded-full border border-line p-0.5 text-base">
        {[["reviews", "Reviews"], ["comments", "List comments"]].map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setKind(value)}
            className={`rounded-full px-5 py-1.5 ${kind === value ? "bg-garnet text-white" : "text-muted hover:text-snow"}`}
          >
            {label}
            {value === "comments" && openComments > 0 && (
              <span className="ml-2 rounded-full bg-gold px-2 text-sm font-semibold text-night">{openComments}</span>
            )}
          </button>
        ))}
      </div>

      <div className="mb-6 mt-6">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "open", label: "Open", count: counts.open },
            { value: "resolved", label: "Resolved", count: counts.resolved },
            { value: "all", label: "All", count: counts.all }
          ]}
        />

        <div className="relative mt-6 w-96">
          <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by reason, reporter or author"
            className="input py-2.5 pl-9 text-base"
          />
        </div>
      </div>

      {reports === null ? (
        <p className="text-base text-muted">Loading reports...</p>
      ) : kind === "reviews" ? (
        <ReportsTable
          reports={shown.slice(0, limit)}
          onResolve={(id) => run(() => api.patch(`/admin/reports/${id}/resolve`), "Report resolved. The review was kept.", "Unable to resolve the report.")}
          onRemoveReview={(id) => run(() => api.delete(`/admin/reviews/${id}`), "Review removed.", "Unable to remove the review.")}
        />
      ) : (
        <CommentReportsTable
          reports={shown.slice(0, limit)}
          onResolve={(id) => run(() => api.patch(`/admin/comment-reports/${id}/resolve`), "Report resolved. The comment was kept.", "Unable to resolve the report.")}
          onRemoveComment={(id) => run(() => api.delete(`/admin/list-comments/${id}`), "Comment removed.", "Unable to remove the comment.")}
        />
      )}

      {shown.length > limit && <LoadMore onClick={() => setLimit(limit + 25)} />}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
