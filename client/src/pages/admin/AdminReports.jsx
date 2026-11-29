import { useEffect, useState } from "react";
import api, { errorMessage } from "../../services/api";
import ReportsTable from "../../components/ReportsTable";
import Toast from "../../components/Toast";

export default function AdminReports() {
  const [reports, setReports] = useState(null); // null = still loading
  const [toast, setToast] = useState(null);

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

  const openCount = reports ? reports.filter((report) => report.status === "open").length : 0;

  return (
    <div>
      <div className="mb-6 flex items-baseline gap-4">
        <h1 className="heading">Reports</h1>
        {reports && <span className="text-base text-muted">{openCount} open</span>}
      </div>

      {reports === null ? (
        <p className="text-base text-muted">Loading reports...</p>
      ) : (
        <ReportsTable reports={reports} onResolve={handleResolve} onRemoveReview={handleRemoveReview} />
      )}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
