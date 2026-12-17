
import { useEffect, useMemo, useState } from "react";
import { API_LAPORAN } from "../services/api";

function getStatusClass(status = "") {
  const value = status.toLowerCase();

  if (value.includes("selesai")) return "status-ok";
  if (value.includes("eskalasi")) return "status-eskalasi";
  if (value.includes("ditangani")) return "status-warn";

  return "status-danger";
}

function getStatusLabel(status = "") {
  return status || "Menunggu";
}

function CitizenDashboard({ user, onLogout }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("Semua");

  useEffect(() => {
    async function fetchReports() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_LAPORAN}?userId=${encodeURIComponent(user.id)}`
        );

        if (!response.ok) {
          throw new Error("Gagal mengambil data laporan.");
        }

        const result = await response.json();

        const data = Array.isArray(result)
          ? result
          : result.data || result.laporan || [];

        setReports(data);
      } catch (err) {
        setError(err.message || "Terjadi kesalahan saat mengambil data.");
      } finally {
        setLoading(false);
      }
    }

    fetchReports();
  }, [user.id]);

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const status = report.status || "";
      const keyword = search.toLowerCase();

      const matchesSearch = [
        report.id,
        report.judul,
        report.lokasi,
        report.alamat,
        report.kategori,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(keyword));

      const matchesFilter =
        activeFilter === "Semua" ||
        (activeFilter === "Menunggu" &&
          !status.toLowerCase().includes("selesai") &&
          !status.toLowerCase().includes("ditangani") &&
          !status.toLowerCase().includes("eskalasi")) ||
        (activeFilter === "Ditangani" &&
          (status.toLowerCase().includes("ditangani") ||
            status.toLowerCase().includes("eskalasi"))) ||
        (activeFilter === "Selesai" &&
          status.toLowerCase().includes("selesai"));

      return matchesSearch && matchesFilter;
    });
  }, [reports, search, activeFilter]);

  const totalReports = reports.length;
  const completedReports = reports.filter((report) =>
    (report.status || "").toLowerCase().includes("selesai")
  ).length;
  const ongoingReports = reports.filter((report) => {
    const status = (report.status || "").toLowerCase();
    return status.includes("ditangani") || status.includes("eskalasi");
  }).length;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="container topbar-inner">
          <a className="brand" href="#beranda">
            <div className="brand-logo">
              <span>♧</span>
            </div>

            <div className="brand-text">
              <strong>ParitKita</strong>
              <span>Kota Medan</span>
            </div>
          </a>

          <nav className="nav-links">
            <button className="nav-btn active">
              Beranda & Peta
            </button>
            <button
              className="nav-btn"
              onClick={() => alert("Fitur Buat Laporan akan kita buat berikutnya.")}
            >
              Buat Laporan
            </button>
            <button
              className="nav-btn"
              onClick={() => alert("Fitur Riwayat akan kita buat berikutnya.")}
            >
              Riwayat
            </button>
          </nav>

          <div className="topbar-actions">
            <span className="user-badge-pill">
              👤 {user.nama || user.email}
            </span>

            <button className="btn btn-outline btn-sm" onClick={onLogout}>
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="container main-content">
        <section className="hero-card">
          <div>
            <span className="hero-badge">
              Layanan Pengaduan Drainase Kota Medan
            </span>

            <h1>Halo, {user.nama || "Warga Medan"}!</h1>

            <p>
              Pantau kondisi drainase di sekitar Anda dan bantu
              wujudkan lingkungan yang lebih baik dengan melaporkan
              permasalahan drainase.
            </p>

            <div className="hero-cta-group">
              <button
                className="btn btn-light"
                onClick={() => alert("Form laporan akan kita buat berikutnya.")}
              >
                + Buat Laporan
              </button>
            </div>
          </div>

          <div className="kpi-grid">
            <div className="kpi-box">
              <span className="kpi-label">Total Laporan</span>
              <strong className="kpi-value">{totalReports}</strong>
            </div>

            <div className="kpi-box">
              <span className="kpi-label">Ditangani</span>
              <strong className="kpi-value">{ongoingReports}</strong>
            </div>

            <div className="kpi-box">
              <span className="kpi-label">Selesai</span>
              <strong className="kpi-value">{completedReports}</strong>
            </div>
          </div>
        </section>

        <section className="card" style={{ marginBottom: 20 }}>
          <div className="card-header">
            <div>
              <h2>Peta Pemantauan Drainase</h2>
              <p>Area pemantauan laporan drainase Kota Medan.</p>
            </div>
          </div>

          <div
            className="medan-map-canvas"
            style={{
              minHeight: 260,
              display: "grid",
              placeItems: "center",
              background: "#eaf3fb",
              color: "#4a6282",
              padding: 24,
              textAlign: "center",
            }}
          >
            <div>
              <div style={{ fontSize: 38, marginBottom: 8 }}>📍</div>
              <strong>Peta Kota Medan</strong>
              <p>
                Integrasi peta dan penanda lokasi laporan akan
                ditambahkan pada tahap berikutnya.
              </p>
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2>Laporan Drainase</h2>
              <p>Daftar laporan yang tersedia di ParitKita.</p>
            </div>
          </div>

          <div className="filter-toolbar">
            <div className="filter-group">
              {["Semua", "Menunggu", "Ditangani", "Selesai"].map((filter) => (
                <button
                  key={filter}
                  className={`filter-pill ${
                    activeFilter === filter ? "active" : ""
                  }`}
                  onClick={() => setActiveFilter(filter)}
                >
                  {filter}
                </button>
              ))}
            </div>

            <div className="search-box">
              <input
                type="search"
                placeholder="Cari laporan..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>

          {loading && <p>Memuat data laporan...</p>}

          {!loading && error && (
            <p style={{ color: "#b91c1c" }}>{error}</p>
          )}

          {!loading && !error && filteredReports.length === 0 && (
            <p>Belum ada laporan yang sesuai.</p>
          )}

          {!loading && !error && filteredReports.length > 0 && (
            <div className="report-list">
              {filteredReports.map((report, index) => (
                <article className="report-item" key={report.id || index}>
                  {report.foto ? (
                    <img
                      className="report-thumb"
                      src={report.foto}
                      alt="Foto laporan"
                    />
                  ) : (
                    <div
                      className="report-thumb"
                      style={{
                        display: "grid",
                        placeItems: "center",
                        background: "#eaf3fb",
                        fontSize: 25,
                      }}
                    >
                      📷
                    </div>
                  )}

                  <div className="report-info">
                    <div className="report-top-row">
                      <span className="report-id">
                        {report.id || "Tanpa ID"}
                      </span>

                      <span
                        className={`status-badge ${getStatusClass(
                          report.status
                        )}`}
                      >
                        {getStatusLabel(report.status)}
                      </span>
                    </div>

                    <div className="report-title">
                      {report.judul ||
                        report.lokasi ||
                        report.alamat ||
                        "Laporan drainase"}
                    </div>

                    <div className="report-sub">
                      {report.kategori || "Kategori tidak tersedia"}
                      {" · "}
                      {report.lokasi || report.alamat || "Lokasi tidak tersedia"}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <span>© 2026 <strong>ParitKita</strong> — Kota Medan</span>
        </div>
      </footer>
    </div>
  );
}

export default CitizenDashboard;
