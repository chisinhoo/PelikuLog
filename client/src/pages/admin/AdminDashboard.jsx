import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import ReportsTable from "../../components/ReportsTable";

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);

  async function loadStats() {
    const response = await api.get("/admin/stats");
    setStats(response.data);
  }

  useEffect(() => {
    loadStats().catch(console.error);
  }, []);

  async function handleResolve(id) {
    await api.patch(`/admin/reports/${id}/resolve`);
    await loadStats();
  }

  if (!stats) return <p className="text-muted">Loading...</p>;

  const cards = [
    { label: "Users", value: stats.counts.users },
    { label: "Titles", value: stats.counts.titles },
    { label: "Reviews", value: stats.counts.reviews },
    { label: "Open reports", value: stats.counts.open_reports }
  ];

  return (
    <div>
      <h1 className="heading border-b border-line pb-4 text-3xl">Dashboard</h1>

      <div className="grid grid-cols-4 divide-x divide-line border-b border-line py-5">
        {cards.map((card) => (
          <div key={card.label} className="px-5 first:pl-0">
            <p className="text-xs text-muted">{card.label}</p>
            <p className="font-display text-3xl font-semibold">{Number(card.value).toLocaleString()}</p>
          </div>
        ))}
      </div>

      <div className="mb-3 mt-8 flex items-center justify-between">
        <h2 className="section-title">Latest reports</h2>
        <Link to="/admin/reports" className="link">View all reports</Link>
      </div>

      <ReportsTable reports={stats.latestReports} onResolve={handleResolve} />
    </div>
  );
}
