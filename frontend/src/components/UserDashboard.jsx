import React, { useState } from "react";
import { getStatusClass } from "../utils/validators";
import MapView from "./MapView";
import { fotoSrc } from "../services/api";

const CATEGORIES = [
  "Semua",
  "Sampah Menumpuk",
  "Air Meluap",
  "Sedimentasi",
  "Konstruksi Rusak",
];

export default function UserDashboard({ laporanList, onSelectReport, onSwitchTab }) {
  const [activeFilter, setActiveFilter] = useState("Semua");
  const [searchQuery, setSearchQuery] = useState("");

  const total = laporanList.length;
  const eskalasi = laporanList.filter(
    (item) => item.dieskalasi || item.status.includes("Eskalasi")
  ).length;
  const selesai = laporanList.filter((item) => item.status === "Selesai").length;

  const filtered = laporanList.filter((item) => {
    const matchCat = activeFilter === "Semua" || item.kategori === activeFilter;
    const kw = searchQuery.toLowerCase();
    const matchText =
      item.jalan.toLowerCase().includes(kw) ||
      item.kecamatan.toLowerCase().includes(kw) ||
      item.id.toLowerCase().includes(kw);
    return matchCat && matchText;
  });

  return (
    <section id="tab-beranda" className="tab-panel active">
      <div className="hero-card">
        <div>
          <div className="hero-badge">Layanan Partisipatif Warga • Kota Medan</div>
          <h1>Pantau &amp; Laporkan Kondisi Drainase di Lingkungan Anda</h1>
          <p>
            Sistem pelaporan masyarakat berbasis pemetaan wilayah untuk mencegah genangan air di 21 kecamatan Kota Medan dengan perlindungan privasi pelapor.
          </p>
          <div className="hero-cta-group">
            <button type="button" className="btn btn-light" onClick={() => onSwitchTab("lapor")}>
              + Buat Laporan Baru
            </button>
            <button type="button" className="btn btn-ghost-light" onClick={() => onSwitchTab("riwayat")}>
              Lihat Riwayat Laporan
            </button>
          </div>
        </div>

        <div className="kpi-grid">
          <div className="kpi-box">
            <span className="kpi-label">Total Laporan</span>
            <strong className="kpi-value">{total}</strong>
          </div>
          <div className="kpi-box">
            <span className="kpi-label">Dieskalasi ke PU</span>
            <strong className="kpi-value">{eskalasi}</strong>
          </div>
          <div className="kpi-box">
            <span className="kpi-label">Tuntas Ditangani</span>
            <strong className="kpi-value">{selesai}</strong>
          </div>
        </div>
      </div>

      <div className="filter-toolbar">
        <div className="filter-group">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`filter-pill ${activeFilter === cat ? "active" : ""}`}
              onClick={() => setActiveFilter(cat)}
            >
              {cat === "Semua" ? "Semua Kondisi" : cat}
            </button>
          ))}
        </div>
        <div className="search-box">
          <input
            type="text"
            placeholder="Cari nama jalan atau kecamatan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="card map-card">
          <div className="card-header">
            <div>
              <h2>Peta Sebaran Titik Drainase Kota Medan</h2>
              <p>Klik pin lokasi untuk membuka detail foto, kronologi, dan validasi warga.</p>
            </div>
            <div className="map-legend">
              <span><i className="dot dot-ok" /> Ringan</span>
              <span><i className="dot dot-warn" /> Sedang</span>
              <span><i className="dot dot-danger" /> Parah</span>
              <span><i className="dot dot-done" /> Pudar = Selesai</span>
            </div>
          </div>

          <MapView reports={filtered} onSelect={onSelectReport} />
        </div>

        <aside className="card feed-card">
          <div className="card-header">
            <div>
              <h2>Laporan Terbaru</h2>
              <p>Klik laporan untuk memantau progres penanganan</p>
            </div>
          </div>
          <div className="report-list">
            {filtered.length === 0 ? (
              <p style={{ color: "#4a6282", fontSize: "0.9rem" }}>
                Belum ada laporan drainase yang masuk.
              </p>
            ) : (
              filtered.map((item) => (
                <div key={item.id} className="report-item" onClick={() => onSelectReport(item.id)}>
                  <img src={fotoSrc(item.foto)} alt={item.jalan} className="report-thumb" />
                  <div className="report-info">
                    <div className="report-top-row">
                      <span className="report-id">{item.id}</span>
                      <span className={`status-badge ${getStatusClass(item.status)}`}>{item.status}</span>
                    </div>
                    <div className="report-title">{item.jalan}</div>
                    <div className="report-sub">{item.kecamatan} • {item.kategori}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}