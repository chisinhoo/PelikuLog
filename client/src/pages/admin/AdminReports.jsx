import { useEffect, useState } from "react";
import api, { errorMessage } from "../../services/api";
import ReportsTable from "../../components/ReportsTable";
import Toast from "../../components/Toast";
import Tabs from "../../components/Tabs";
import Icon from "../../components/Icon";

export default function AdminReports() {
  const [reports, setReports] = useState(null); // null = still loading
  const [toast, setToast] = useState(null);
  const [tab, setTab] = useState("open"); // "open", "resolved" or "all"
  const [search, setSearch] = useState("");

  async function loadReports() {
    const response = await api.get("/admin/reports");
    setReports(response.data);
  }

  useEffect(() => {
    loadReports().catch(console.error);
  }, []);

  async function handleResolve(id) {
    try {
      await api.patch(`/admin/reports/${id}/resolve`);
      setToast({ text: "Report resolved. The review was kept." });
      await loadReports();
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to resolve the report."), error: true });
    }
  }

  async function handleRemoveReview(reviewId) {
    try {
      await api.delete(`/admin/reviews/${reviewId}`);
      setToast({ text: "Review removed." });
      await loadReports();
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to remove the review."), error: true });
    }
  }

  // Reports that match the search (reason, reporter, review author or title)
  const word = search.trim().toLowerCase();
  const all = (reports || []).filter((report) =>
    !word ||
    [report.reason, report.reported_by, report.review_author, report.title]
      .some((text) => String(text || "").toLowerCase().includes(word))
  );
  const counts = {
    open: all.filter((report) => report.status === "open").length,
    resolved: all.filter((report) => report.status === "resolved").length,
    all: all.length
  };
  const shown = tab === "all" ? all : all.filter((report) => report.status === tab);

  return (
    <div>
      <h1 className="heading">Reports</h1>

      <div className="mb-6 mt-8">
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
      ) : (
        <ReportsTable reports={shown} onResolve={handleResolve} onRemoveReview={handleRemoveReview} />
      )}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
