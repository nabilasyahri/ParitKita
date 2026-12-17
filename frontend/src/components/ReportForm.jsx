import React, { useRef, useState } from "react";
import { API_LAPORAN } from "../services/api";

const KECAMATAN_LIST = [
  "Medan Baru", "Medan Helvetia", "Medan Kota", "Medan Selayang",
  "Medan Sunggal", "Medan Johor", "Medan Timur", "Medan Barat",
  "Medan Denai", "Medan Amplas", "Medan Petisah", "Medan Polonia", "Medan Tembung",
];

const KATEGORI_LIST = [
  { val: "Sampah Menumpuk", label: "Sampah Menumpuk" },
  { val: "Air Meluap", label: "Air Meluap / Genangan" },
  { val: "Sedimentasi", label: "Sedimentasi Lumpur" },
  { val: "Konstruksi Rusak", label: "Dinding Parit Rusak" },
];

const KEPARAHAN_LIST = [
  { val: "Ringan", label: "Ringan" },
  { val: "Sedang", label: "Sedang" },
  { val: "Parah", label: "Parah / Meluap ke Jalan" },
];

const DEFAULT_PREVIEW =
  "https://images.unsplash.com/photo-1621451537084-482c73073a0f?auto=format&fit=crop&w=900&q=80";

export default function ReportForm({ currentUser, onReportCreated, onToast }) {
  const fileInputRef = useRef(null);
  const [jalan, setJalan] = useState("");
  const [kecamatan, setKecamatan] = useState("");
  const [kategori, setKategori] = useState("Sampah Menumpuk");
  const [keparahan, setKeparahan] = useState("Sedang");
  const [deskripsi, setDeskripsi] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewSrc, setPreviewSrc] = useState(DEFAULT_PREVIEW);

  const [anonim, setAnonim] = useState(true);
  const [sensorAktif, setSensorAktif] = useState(true);
  const [samarkanLokasi, setSamarkanLokasi] = useState(true);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setPreviewSrc(URL.createObjectURL(file));
    onToast("Foto dimuat & filter sensor privasi otomatis diterapkan.");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append("jalan", jalan.trim());
    formData.append("kecamatan", kecamatan);
    formData.append("kategori", kategori);
    formData.append("keparahan", keparahan);
    formData.append("deskripsi", deskripsi.trim());
    formData.append("anonim", anonim);
    formData.append("sensorAktif", sensorAktif);
    formData.append("samarkanLokasi", samarkanLokasi);
    formData.append("namaPelapor", currentUser ? currentUser.nama : "Warga Medan");

    if (selectedFile) {
      formData.append("foto", selectedFile);
    }

    try {
      const res = await fetch(API_LAPORAN, { method: "POST", body: formData });
      const json = await res.json();
      if (!json.success) {
        onToast(json.message || "Gagal mengirim laporan.");
        return;
      }

      setJalan("");
      setKecamatan("");
      setKategori("Sampah Menumpuk");
      setKeparahan("Sedang");
      setDeskripsi("");
      setSelectedFile(null);
      setPreviewSrc(DEFAULT_PREVIEW);
      if (fileInputRef.current) fileInputRef.current.value = "";

      onToast(json.message);
      onReportCreated(json.data);
    } catch {
      onToast("Gagal mengirim laporan ke server backend.");
    }
  };

  return (
    <section id="tab-lapor" className="tab-panel active">
      <div className="page-head">
        <h2>Buat Laporan Drainase Baru</h2>
        <p>Lengkapi informasi lokasi dan dokumentasi foto untuk diteruskan ke petugas lapangan.</p>
      </div>

      <form className="form-layout" onSubmit={handleSubmit}>
        <div className="card">
          <h3>1. Informasi Lokasi &amp; Kategori Masalah</h3>
          <div className="form-grid-2">
            <div className="form-group">
              <label htmlFor="input-jalan">Nama Jalan / Patokan Lokasi *</label>
              <input
                type="text"
                id="input-jalan"
                placeholder="Contoh: Jl. Dr. Mansyur Depan Pintu 1 USU"
                value={jalan}
                onChange={(e) => setJalan(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="input-kecamatan">Kecamatan di Kota Medan *</label>
              <select
                id="input-kecamatan"
                value={kecamatan}
                onChange={(e) => setKecamatan(e.target.value)}
                required
              >
                <option value="">-- Pilih Kecamatan --</option>
                {KECAMATAN_LIST.map((kec) => (
                  <option key={kec} value={kec}>{kec}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Jenis Permasalahan Drainase *</label>
            <div className="category-selector">
              {KATEGORI_LIST.map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  className={`cat-option ${kategori === opt.val ? "active" : ""}`}
                  onClick={() => setKategori(opt.val)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label>Tingkat Keparahan *</label>
            <div className="severity-selector">
              {KEPARAHAN_LIST.map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  className={`sev-option ${keparahan === opt.val ? "active" : ""}`}
                  onClick={() => setKeparahan(opt.val)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="input-deskripsi">Deskripsi Kondisi Lapangan *</label>
            <textarea
              id="input-deskripsi"
              rows="4"
              placeholder="Jelaskan kondisi aliran parit, perkiraan panjang sumbatan, atau dampaknya ke jalan sekitar..."
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="side-stack">
          <div className="card">
            <h3>2. Dokumentasi &amp; Pratinjau Sensor</h3>
            <div className="upload-box" onClick={() => fileInputRef.current?.click()}>
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                hidden
                onChange={handleFileChange}
              />
              <strong>{selectedFile ? selectedFile.name : "Pilih foto kondisi drainase..."}</strong>
              <span>
                {selectedFile
                  ? `${(selectedFile.size / 1024).toFixed(1)} KB • Metadata EXIF dibersihkan otomatis`
                  : "Format JPG/PNG • Metadata GPS EXIF otomatis dibersihkan"}
              </span>
            </div>

            <div className="preview-wrapper">
              <img src={previewSrc} alt="Pratinjau foto laporan" />
              <div className="censor-box box-face" style={{ opacity: sensorAktif ? 1 : 0 }}>
                Wajah Disensor
              </div>
              <div className="censor-box box-plate" style={{ opacity: sensorAktif ? 1 : 0 }}>
                Pelat Disensor
              </div>
              <span className="preview-badge">
                {sensorAktif ? "Sensor Otomatis Aktif" : "Sensor Dinonaktifkan"}
              </span>
            </div>
          </div>

          <div className="card privacy-card">
            <h3>3. Pengaturan Perlindungan Privasi</h3>
            <label className="toggle-row">
              <div>
                <strong>Kirim sebagai Pelapor Anonim</strong>
                <span>Nama dan akun Anda tidak ditampilkan pada halaman publik.</span>
              </div>
              <input type="checkbox" checked={anonim} onChange={(e) => setAnonim(e.target.checked)} />
            </label>
            <label className="toggle-row">
              <div>
                <strong>Sensor Otomatis Wajah &amp; Pelat Kendaraan</strong>
                <span>Mencegah penyebaran identitas pihak lain di sekitar lokasi.</span>
              </div>
              <input
                type="checkbox"
                checked={sensorAktif}
                onChange={(e) => {
                  const active = e.target.checked;
                  setSensorAktif(active);
                  onToast(active ? "Sensor Otomatis Aktif" : "Sensor Dinonaktifkan");
                }}
              />
            </label>
            <label className="toggle-row">
              <div>
                <strong>Samarkan Koordinat Rumah (±25 Meter)</strong>
                <span>Menjaga kerahasiaan alamat tempat tinggal pelapor.</span>
              </div>
              <input
                type="checkbox"
                checked={samarkanLokasi}
                onChange={(e) => setSamarkanLokasi(e.target.checked)}
              />
            </label>
            <button type="submit" className="btn btn-primary btn-full">Kirim Laporan</button>
          </div>
        </div>
      </form>
    </section>
  );
}