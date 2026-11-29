import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../../services/api";
import ReportsTable from "../../components/ReportsTable";
import Toast from "../../components/Toast";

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
    { label: "Users", value: stats.counts.users },
    { label: "Titles", value: stats.counts.titles },
    { label: "Reviews", value: stats.counts.reviews },
    { label: "Open reports", value: stats.counts.open_reports }
  ];

  return (
    <div>
      <h1 className="heading border-b border-line pb-4">Dashboard</h1>

      <div className="grid grid-cols-4 divide-x divide-line border-b border-line py-6">
        {cards.map((card) => (
          <div key={card.label} className="px-6 first:pl-0">
            <p className="text-base text-muted">{card.label}</p>
            <p className="mt-1 font-display text-5xl font-semibold">{Number(card.value).toLocaleString()}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 mt-10 flex items-center justify-between">
        <h2 className="section-title text-3xl">Latest reports</h2>
        <Link to="/admin/reports" className="text-base text-lavender hover:underline">View all reports</Link>
      </div>

      <ReportsTable
        reports={stats.latestReports}
        onResolve={handleResolve}
        onRemoveReview={handleRemoveReview}
      />

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
