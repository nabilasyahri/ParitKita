import React from "react";
import { API_LAPORAN, authHeaders, fotoSrc, notifySessionExpired } from "../services/api";
import { getStatusClass } from "../utils/validators";

export default function ReportDetail({
  report,
  currentUser,
  onSwitchTab,
  onReportUpdated,
  onToast,
}) {
  if (!report) {
    return (
      <section id="tab-detail" className="tab-panel active">
        <div className="card" style={{
          padding: "48px 24px",
          textAlign: "center",
          marginTop: "24px"
        }}>
          <h2>Belum Ada Laporan Dipilih</h2>
          <p style={{ color: "#4a6282", margin: "12px 0 24px" }}>
            Pilih salah satu laporan dari Beranda & Peta atau Riwayat
            untuk melihat detail lokasi, dokumentasi, dan progres penanganannya.
          </p>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onSwitchTab("beranda")}
          >
            Lihat Daftar Laporan
          </button>
        </div>
      </section>
    );
  }

  const logOf = (tahap) => (report.riwayat || []).find((l) => l.tahap === tahap);
  const isAnonim = String(report.pelapor).startsWith("Warga Anonim");
  const step2Done = report.tahap >= 2;
  const step3Done = report.tahap >= 3;
  const step4Done = report.tahap >= 4 || report.status === "Selesai";

  const sendCommunityVote = async (tipe) => {
    if (!report.id || !currentUser) return;
    try {
      const encodedId = encodeURIComponent(report.id);
      const res = await fetch(`${API_LAPORAN}/${encodedId}/vote`, {
        method: "PATCH",
        headers: authHeaders(currentUser, { "Content-Type": "application/json" }),
        body: JSON.stringify({ tipe }),
      });
      if (res.status === 401) {
        notifySessionExpired();
        return;
      }
      const json = await res.json();
      if (json.success) {
        onReportUpdated(json.data);
        if (json.data.userVote === "masih") {
          onToast("Anda memilih: Belum Teratasi.");
        } else if (json.data.userVote === "surut") {
          onToast("Anda memilih: Sudah Teratasi.");
        } else {
          onToast("Pilihan validasi Anda dibatalkan.");
        }
      } else {
        onToast(json.message || "Gagal menyimpan pilihan.");
      }
    } catch {
      onToast("Gagal mengirim validasi komunitas.");
    }
  };

  return (
    <section id="tab-detail" className="tab-panel active">
      <div className="detail-topbar">
        <button type="button" className="btn btn-outline btn-sm" onClick={() => onSwitchTab("beranda")}>
          ← Kembali ke Peta
        </button>
        <div className="breadcrumb">
          Medan / <span>{report.kecamatan}</span> / <strong>{report.id}</strong>
        </div>
        <span className={`status-badge ${getStatusClass(report.status)}`}>{report.status}</span>
      </div>

      <div className="detail-grid">
        <div className="card">
          <div className="detail-photo-box">
            <img src={fotoSrc(report.foto)} alt="Dokumentasi lapangan" />
          </div>

          {report.fotoSesudah && (
            <div className="detail-photo-box after-photo">
              <img src={fotoSrc(report.fotoSesudah)} alt="Kondisi setelah dibersihkan" />
              <span className="photo-privacy-tag after">Bukti setelah dibersihkan</span>
            </div>
          )}

          <div className="meta-strip">
            <div><small>Kecamatan</small><strong>{report.kecamatan}</strong></div>
            <div><small>Kategori</small><strong>{report.kategori}</strong></div>
            <div><small>Waktu Lapor</small><strong>{report.waktu}</strong></div>
            <div><small>Pelapor</small><strong>{report.pelapor}</strong></div>
          </div>

          <h2 className="detail-heading">{`${report.jalan} — ${report.kategori}`}</h2>
          <p className="detail-desc">{report.deskripsi}</p>

          <div className="validation-panel">
            <div>
              <strong>Validasi Kondisi Terkini oleh Warga Sekitar</strong>
              <p>Bantu petugas memastikan apakah masalah drainase di lokasi sudah teratasi atau belum.</p>
            </div>
            <div className="vote-buttons">
              <button
                type="button"
                className={`btn btn-outline-danger btn-sm ${report.userVote === "masih" ? "active-vote" : ""}`}
                onClick={() => sendCommunityVote("masih")}
              >
                {report.userVote === "masih" ? "✓ " : ""}Belum Teratasi (<span>{report.voteMasih}</span>)
              </button>
              <button
                type="button"
                className={`btn btn-outline-success btn-sm ${report.userVote === "surut" ? "active-vote" : ""}`}
                onClick={() => sendCommunityVote("surut")}
              >
                {report.userVote === "surut" ? "✓ " : ""}Sudah Teratasi (<span>{report.voteSurut}</span>)
              </button>
            </div>
          </div>
        </div>

        <aside className="side-stack">
          <div className="card">
            <h3>Riwayat Tindak Lanjut</h3>
            <div className="timeline">
              <div className="timeline-step done">
                <h4>1. Laporan Diterima &amp; Menunggu Verifikasi</h4>
                <div className="time">{logOf(1)?.waktu || report.waktu}</div>
                <p>
                  {isAnonim ? "Identitas pelapor disamarkan" : "Laporan diterima"}
                  {report.koordinatDisamarkan ? " dan titik koordinat dikaburkan ±25 m" : ""} untuk menjaga privasi pelapor.
                </p>
              </div>
              <div className={`timeline-step ${step3Done ? "done" : step2Done ? "active" : ""}`}>
                <h4>2. Verifikasi &amp; Penanganan Lapangan</h4>
                <div className="time">{logOf(2)?.waktu || (step2Done ? "Diverifikasi Petugas Wilayah" : "Menunggu Verifikasi Admin")}</div>
                <p>{logOf(2)?.catatan || (step2Done ? "Petugas lapangan turun memeriksa dan membersihkan saluran drainase." : "Laporan masuk antrean verifikasi admin.")}</p>
              </div>
              <div className={`timeline-step ${step4Done ? "done" : step3Done ? "active" : ""}`}>
                <h4>3. Eskalasi ke Dinas PU Kota Medan</h4>
                <div className="time">{logOf(3)?.waktu || (step3Done ? "Diteruskan ke Dinas SDABMBK / PU" : "Menunggu Tahap Eskalasi")}</div>
                <p>{logOf(3)?.catatan || (step3Done ? report.catatanAdmin : "Koordinasi lanjutan dengan instansi drainase tingkat kota.")}</p>
              </div>
              <div className={`timeline-step ${step4Done ? "done" : ""}`}>
                <h4>4. Kasus Selesai</h4>
                <div className="time">{logOf(4)?.waktu || (step4Done ? "Aliran Drainase Kembali Normal" : "Menunggu Penyelesaian")}</div>
                <p>{logOf(4)?.catatan || (step4Done ? "Penanganan tuntas dan aliran parit kembali lancar." : "Menunggu penyelesaian akhir di lapangan.")}</p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}