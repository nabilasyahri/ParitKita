import React, { useState } from "react";
import { API_LAPORAN, authHeaders, fotoSrc, notifySessionExpired } from "../services/api";
import { getStatusClass } from "../utils/validators";

const ADMIN_TABS = [
  { key: "Semua", label: "Semua Kasus" },
  { key: "Baru", label: "Tahap 1: Baru Masuk" },
  { key: "Ditangani", label: "Tahap 2: Ditangani" },
  { key: "Eskalasi", label: "Tahap 3: Eskalasi PU" },
  { key: "Selesai", label: "Tahap 4: Selesai" },
];

export default function AdminWorkspace({
  currentUser,
  laporanList,
  selectedReportId,
  onSelectReportId,
  onRefresh,
  onReportUpdated,
  onLogout,
  onToast,
}) {
  const [adminFilterStatus, setAdminFilterStatus] = useState("Semua");
  const [adminSearchQuery, setAdminSearchQuery] = useState("");
  const [updateNote, setUpdateNote] = useState("");
  const [afterPhoto, setAfterPhoto] = useState(null);
  const [photoInputKey, setPhotoInputKey] = useState(0);

  const total = laporanList.length;
  const baru = laporanList.filter((r) => r.tahap === 1).length;
  const proses = laporanList.filter((r) => r.tahap === 2 || r.tahap === 3).length;
  const selesai = laporanList.filter((r) => r.tahap >= 4 || r.status === "Selesai").length;

  const filtered = laporanList.filter((item) => {
    let matchTab = true;
    if (adminFilterStatus === "Baru") matchTab = item.tahap === 1;
    else if (adminFilterStatus === "Ditangani") matchTab = item.tahap === 2;
    else if (adminFilterStatus === "Eskalasi") matchTab = item.tahap === 3;
    else if (adminFilterStatus === "Selesai") matchTab = item.tahap >= 4 || item.status === "Selesai";

    const kw = adminSearchQuery.toLowerCase();
    const matchText =
      item.id.toLowerCase().includes(kw) ||
      item.jalan.toLowerCase().includes(kw) ||
      item.kecamatan.toLowerCase().includes(kw) ||
      item.kategori.toLowerCase().includes(kw);

    return matchTab && matchText;
  });

  const activeCase = laporanList.find((r) => r.id === selectedReportId) || laporanList[0] || null;

  const getStageConfig = (item) => {
    if (!item) {
      return {
        indicator: "Tahap 1 / 4 • Menunggu Verifikasi",
        label: "Lanjut ke Tahap Berikutnya",
        btnClass: "btn btn-primary btn-full",
        disabled: true,
      };
    }
    if (item.tahap === 1) {
      return {
        indicator: "Tahap 1 / 4 • Menunggu Verifikasi",
        label: "Lanjut: Verifikasi & Tangani Lapangan",
        btnClass: "btn btn-primary btn-full",
        disabled: false,
      };
    }
    if (item.tahap === 2) {
      return {
        indicator: "Tahap 2 / 4 • Sedang Ditangani",
        label: "Lanjut: Eskalasi ke Dinas PU",
        btnClass: "btn btn-eskalasi btn-full",
        disabled: false,
      };
    }
    if (item.tahap === 3) {
      return {
        indicator: "Tahap 3 / 4 • Dieskalasi ke Dinas PU",
        label: "Lanjut: Tandai Kasus Selesai",
        btnClass: "btn btn-done-green btn-full",
        disabled: false,
      };
    }
    return {
      indicator: "Tahap 4 / 4 • Selesai",
      label: "✔️ Kasus Sudah Selesai",
      btnClass: "btn btn-outline btn-full",
      disabled: true,
    };
  };

  
  const handleNextStage = async () => {
    if (!currentUser || currentUser.role !== "admin" || !activeCase) return;

    try {
      const encodedId = encodeURIComponent(activeCase.id);

      const formData = new FormData();
      formData.append("catatan", updateNote.trim());
      if (afterPhoto) formData.append("foto", afterPhoto);

      const res = await fetch(`${API_LAPORAN}/${encodedId}/admin-action`, {
        method: "PATCH",
        headers: authHeaders(currentUser),
        body: formData,
      });

      if (res.status === 401) {
        notifySessionExpired();
        return;
      }
      const json = await res.json();

      if (!res.ok || !json.success) {
        onToast(json.message || "Gagal memperbarui tahap kasus.");
        return;
      }

      onReportUpdated(json.data);
      setUpdateNote("");
      setAfterPhoto(null);
      setPhotoInputKey((k) => k + 1);

      onToast(`Kasus ${json.data.id} berhasil diperbarui.`);
    } catch {
      onToast("Gagal memperbarui tahap kasus. Periksa koneksi backend.");
    }
  };


  const stageCfg = getStageConfig(activeCase);

  return (
    <div id="admin-shell" className="app-shell admin-mode">
      <header className="topbar admin-topbar">
        <div className="container topbar-inner">
          <div className="brand">
            <div className="brand-logo admin-logo">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M12 2L3 6v6c0 5.5 3.8 10.7 9 12 5.2-1.3 9-6.5 9-12V6l-9-4z" />
                <path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="brand-text">
              <strong>ParitKita Command Center</strong>
              <span>Koordinator Drainase • Kota Medan</span>
            </div>
          </div>

          <div className="topbar-actions">
            <div className="user-badge-pill">
              <strong>{currentUser?.nama || "Admin"}</strong>
            </div>
            <button type="button" className="btn btn-danger btn-sm" onClick={onLogout}>
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="container main-content">
        <div className="admin-kpi-grid">
          <div className="admin-kpi-card">
            <span>Total Laporan Masuk</span>
            <strong>{total}</strong>
          </div>
          <div className="admin-kpi-card accent-red">
            <span>Perlu Verifikasi (Tahap 1)</span>
            <strong>{baru}</strong>
          </div>
          <div className="admin-kpi-card accent-amber">
            <span>Ditangani / Dieskalasi</span>
            <strong>{proses}</strong>
          </div>
          <div className="admin-kpi-card accent-green">
            <span>Kasus Selesai</span>
            <strong>{selesai}</strong>
          </div>
        </div>

        <div className="filter-toolbar">
          <div className="filter-group">
            {ADMIN_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                className={`filter-pill adm-tab ${adminFilterStatus === t.key ? "active" : ""}`}
                onClick={() => setAdminFilterStatus(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <div className="search-box">
              <input
                type="text"
                placeholder="Cari ID, jalan, atau kecamatan..."
                value={adminSearchQuery}
                onChange={(e) => setAdminSearchQuery(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                onRefresh();
                onToast("Data laporan terbaru dimuat ulang.");
              }}
            >
              Muat Ulang
            </button>
          </div>
        </div>

        <div className="admin-workspace-grid">
          <div className="card table-card">
            <div className="card-header">
              <div>
                <h2>Antrean Kasus Pengaduan Drainase</h2>
                <p>Pilih salah satu laporan di tabel untuk menggerakkan tahapan penanganan</p>
              </div>
            </div>

            <table className="data-table">
              <thead>
                <tr>
                  <th>ID &amp; Foto</th>
                  <th>Lokasi &amp; Kategori</th>
                  <th>Keparahan</th>
                  <th>Validasi Warga</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: "center", color: "#4a6282", padding: "24px" }}>
                      Tidak ada kasus pada kategori ini.
                    </td>
                  </tr>
                ) : (
                  filtered.map((item) => (
                    <tr
                      key={item.id}
                      className={item.id === activeCase?.id ? "selected-row" : ""}
                      onClick={() => onSelectReportId(item.id)}
                      style={{ cursor: "pointer" }}
                    >
                      <td>
                        <div className="adm-case-cell">
                          <img src={fotoSrc(item.foto)} alt={item.id} className="adm-case-thumb" />
                          <div>
                            <div className="mono-text" style={{ color: "#005A9C", fontWeight: 700 }}>{item.id}</div>
                            <small style={{ color: "#4a6282" }}>{item.tanggal}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <strong>{item.jalan}</strong>
                        <div style={{ fontSize: "0.77rem", color: "#4a6282" }}>
                          {item.kecamatan} • {item.kategori}
                        </div>
                      </td>
                      <td><strong>{item.keparahan}</strong></td>
                      <td>
                        <span style={{ color: "#b91c1c", fontWeight: 700 }}>▲ {item.voteMasih}</span> /{" "}
                        <span style={{ color: "#15803d", fontWeight: 700 }}>▼ {item.voteSurut}</span>
                      </td>
                      <td><span className={`status-badge ${getStatusClass(item.status)}`}>{item.status}</span></td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectReportId(item.id);
                          }}
                        >
                          Kelola
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <aside className="card admin-inspector">
            <div className="inspector-head">
              <span className="mono-text" style={{ color: "#005A9C", fontWeight: 700 }}>
                {activeCase ? activeCase.id : "-"}
              </span>
              <span className={`status-badge ${activeCase ? getStatusClass(activeCase.status) : "status-warn"}`}>
                {activeCase ? activeCase.status : "-"}
              </span>
            </div>

            <h3 style={{ marginBottom: "4px" }}>
              {activeCase ? activeCase.jalan : "Belum ada laporan dipilih"}
            </h3>
            <p style={{ fontSize: "0.83rem", color: "#4a6282", marginBottom: "12px" }}>
              {activeCase ? `${activeCase.kecamatan} • ${activeCase.kategori} • ${activeCase.waktu}` : "-"}
            </p>

            <img
              className="inspector-photo"
              src={
                fotoSrc(activeCase?.foto) ||
                "https://images.unsplash.com/photo-1621451537084-482c73073a0f?auto=format&fit=crop&w=900&q=80"
              }
              alt="Bukti lapangan"
            />

            <div className="inspector-meta">
              <div><small>Pelapor</small><strong>{activeCase ? activeCase.pelapor : "-"}</strong></div>
              <div><small>Tingkat Keparahan</small><strong>{activeCase ? activeCase.keparahan : "-"}</strong></div>
              <div><small>Vote Belum Teratasi</small><strong>{activeCase ? `${activeCase.voteMasih} warga` : "-"}</strong></div>
              <div><small>Vote Sudah Teratasi</small><strong>{activeCase ? `${activeCase.voteSurut} warga` : "-"}</strong></div>
            </div>

            {activeCase?.fotoSesudah && (
              <img className="inspector-photo" src={fotoSrc(activeCase.fotoSesudah)} alt="Bukti setelah dibersihkan" />
            )}

            <div className="inspector-desc-box">
              <strong>Deskripsi Kejadian:</strong>
              <p>{activeCase ? activeCase.deskripsi : "-"}</p>
            </div>

            <div className="inspector-note-box">
              <strong>Catatan Terakhir:</strong>
              <p>{activeCase ? activeCase.catatanAdmin || "Belum ada catatan tindak lanjut." : "-"}</p>
            </div>

            <div className="inspector-update-form">
              <div className="stage-indicator-row">{stageCfg.indicator}</div>

              <label htmlFor="adm-update-note">
                <strong>Catatan Tindak Lanjut (Opsional)</strong>
              </label>
              <textarea
                id="adm-update-note"
                rows="3"
                placeholder="Tulis catatan pengerjaan sebelum lanjut ke tahap berikutnya..."
                value={updateNote}
                onChange={(e) => setUpdateNote(e.target.value)}
              />

              {activeCase && activeCase.tahap >= 2 && activeCase.tahap < 4 && (
                <div className="after-photo-field">
                  <label htmlFor="adm-after-photo"><strong>Foto Bukti Setelah Dibersihkan (Opsional)</strong></label>
                  <input
                    key={photoInputKey}
                    id="adm-after-photo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      if (f && (!["image/jpeg", "image/png", "image/webp"].includes(f.type) || f.size > 4 * 1024 * 1024)) {
                        onToast("Foto harus JPG/PNG/WebP dan maksimal 4 MB.");
                        e.target.value = "";
                        setAfterPhoto(null);
                        return;
                      }
                      setAfterPhoto(f);
                    }}
                  />
                </div>
              )}

              <button
                type="button"
                id="adm-btn-next-stage"
                className={stageCfg.btnClass}
                disabled={stageCfg.disabled}
                onClick={handleNextStage}
              >
                {stageCfg.label}
              </button>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}