import React from "react";
import { getStatusClass } from "../utils/validators";

export default function HistoryTable({ laporanList, onSelectReport }) {
  return (
    <section id="tab-riwayat" className="tab-panel active">
      <div className="page-head">
        <h2>Daftar &amp; Riwayat Laporan Drainase</h2>
        <p>Rekap seluruh pengaduan warga Kota Medan beserta status tindak lanjutnya.</p>
      </div>
      <div className="card table-card">
        <table className="data-table">
          <thead>
            <tr>
              <th>ID Laporan</th>
              <th>Lokasi Jalan &amp; Kecamatan</th>
              <th>Kategori</th>
              <th>Tanggal</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {laporanList.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: "center", color: "#4a6282", padding: "24px" }}>
                  Belum ada riwayat laporan.
                </td>
              </tr>
            ) : (
              laporanList.map((item) => (
                <tr key={item.id}>
                  <td className="mono-text" style={{ color: "#005A9C", fontWeight: 600 }}>{item.id}</td>
                  <td><strong>{item.jalan}</strong>, {item.kecamatan}</td>
                  <td>{item.kategori}</td>
                  <td>{item.tanggal}</td>
                  <td><span className={`status-badge ${getStatusClass(item.status)}`}>{item.status}</span></td>
                  <td>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => onSelectReport(item.id)}>
                      Lihat Detail
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}