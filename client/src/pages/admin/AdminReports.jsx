import { useEffect, useState } from "react";
import api from "../../services/api";
import ReportsTable from "../../components/ReportsTable";

export default function AdminReports() {
  const [reports, setReports] = useState([]);
  const [message, setMessage] = useState("");

  async function loadReports() {
    const response = await api.get("/admin/reports");
    setReports(response.data);
  }

  useEffect(() => {
    loadReports().catch(console.error);
  }, []);

  async function handleResolve(id) {
    await api.patch(`/admin/reports/${id}/resolve`);
    setMessage("Report resolved.");
    await loadReports();
  }

  async function handleRemoveReview(reviewId) {
    if (!window.confirm("Remove the reported review?")) {
      return;
    }

    await api.delete(`/admin/reviews/${reviewId}`);
    setMessage("Review removed.");
    await loadReports();
  }

  return (
    <div>
      <h1 className="heading mb-6 text-3xl">Reports</h1>
      {message && <p className="mb-4 text-sm text-lavender">{message}</p>}
      <ReportsTable reports={reports} onResolve={handleResolve} onRemoveReview={handleRemoveReview} />
    </div>
  );
}
