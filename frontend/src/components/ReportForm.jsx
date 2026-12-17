import React, { useRef, useState } from "react";
import { API_LAPORAN, authHeaders, notifySessionExpired } from "../services/api";
import { KECAMATAN } from "../utils/kecamatan";
import MapPicker from "./MapPicker";

const KATEGORI_LIST = [
  { val: "Sampah Menumpuk", label: "Sampah Menumpuk" },
  { val: "Air Meluap", label: "Air Meluap / Genangan" },
  { val: "Sedimentasi", label: "Sedimentasi Lumpur" },
  { val: "Konstruksi Rusak", label: "Dinding Parit Rusak" },
];

const FOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const FOTO_MAX_MB = 4;

const KEPARAHAN_LIST = [
  { val: "Ringan", label: "Ringan" },
  { val: "Sedang", label: "Sedang" },
  { val: "Parah", label: "Parah / Meluap ke Jalan" },
];

export default function ReportForm({ currentUser, onReportCreated, onToast }) {
  const [jalan, setJalan] = useState("");
  const [kecamatan, setKecamatan] = useState("");
  const [kategori, setKategori] = useState("Sampah Menumpuk");
  const [keparahan, setKeparahan] = useState("Sedang");
  const [deskripsi, setDeskripsi] = useState("");
  const [point, setPoint] = useState(null);
  const fileInputRef = useRef(null);
  const [photo, setPhoto] = useState(null);
  const [previewSrc, setPreviewSrc] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [anonim, setAnonim] = useState(true);
  const [samarkanLokasi, setSamarkanLokasi] = useState(true);

  const focus = KECAMATAN.find((k) => k.nama === kecamatan) || null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!FOTO_TYPES.includes(file.type)) {
      onToast("Format foto harus JPG, PNG, atau WebP.");
      e.target.value = "";
      return;
    }
    if (file.size > FOTO_MAX_MB * 1024 * 1024) {
      onToast(`Ukuran foto maksimal ${FOTO_MAX_MB} MB.`);
      e.target.value = "";
      return;
    }
    setPhoto(file);
    setPreviewSrc(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!point) {
      onToast("Tandai titik lokasi pada peta atau gunakan GPS terlebih dahulu.");
      return;
    }
    if (!photo) {
      onToast("Foto bukti kondisi parit wajib diunggah.");
      return;
    }

    const formData = new FormData();
    formData.append("jalan", jalan.trim());
    formData.append("kecamatan", kecamatan);
    formData.append("kategori", kategori);
    formData.append("keparahan", keparahan);
    formData.append("deskripsi", deskripsi.trim());
    formData.append("anonim", anonim);
    formData.append("sensorAktif", false);
    formData.append("samarkanLokasi", samarkanLokasi);
    formData.append("lat", point.lat);
    formData.append("lng", point.lng);
    formData.append("foto", photo);

    try {
      setSubmitting(true);
      const res = await fetch(API_LAPORAN, {
        method: "POST",
        headers: authHeaders(currentUser),
        body: formData,
      });
      if (res.status === 401) {
        notifySessionExpired();
        return;
      }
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
      setPoint(null);
      setPhoto(null);
      setPreviewSrc("");
      if (fileInputRef.current) fileInputRef.current.value = "";

      onToast(json.message);
      onReportCreated(json.data);
    } catch {
      onToast("Gagal mengirim laporan ke server backend.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="tab-lapor" className="tab-panel active">
      <div className="page-head">
        <h2>Buat Laporan Drainase Baru</h2>
        <p>Tandai titik di peta, unggah foto, dan lengkapi informasi untuk diteruskan ke petugas lapangan.</p>
      </div>

      <form className="form-layout" onSubmit={handleSubmit}>
        <div className="card">
          <h3>1. Lokasi &amp; Kategori Masalah</h3>
          <div className="form-grid-2">
            <div className="form-group">
              <label htmlFor="input-jalan">Nama Jalan / Patokan Lokasi *</label>
              <input
                type="text"
                id="input-jalan"
                maxLength={200}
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
                {KECAMATAN.map((kec) => (
                  <option key={kec.nama} value={kec.nama}>{kec.nama}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Titik Lokasi pada Peta *</label>
            <MapPicker value={point} onChange={setPoint} focus={focus} onToast={onToast} />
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
              maxLength={2000}
              placeholder="Jelaskan kondisi aliran parit, perkiraan panjang sumbatan, atau dampaknya ke jalan sekitar..."
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="side-stack">
          <div className="card">
            <h3>2. Foto Bukti Kondisi Parit</h3>
            <div className="upload-box" onClick={() => fileInputRef.current?.click()}>
              <input
                type="file"
                ref={fileInputRef}
                accept=".jpg,.jpeg,.png,.webp"
                hidden
                onChange={handleFileChange}
              />
              <strong>{photo ? photo.name : "Pilih foto kondisi drainase *"}</strong>
              <span>
                {photo
                  ? `${(photo.size / 1024).toFixed(0)} KB`
                  : `Format JPG, PNG, atau WebP • maksimal ${FOTO_MAX_MB} MB`}
              </span>
            </div>
            {previewSrc && (
              <div className="preview-wrapper">
                <img src={previewSrc} alt="Pratinjau foto laporan" />
              </div>
            )}
          </div>

          <div className="card privacy-card">
            <h3>3. Pengaturan Perlindungan Privasi</h3>
            <label className="toggle-row">
              <div>
                <strong>Kirim sebagai Pelapor Anonim</strong>
                <span>Nama Anda tidak ditampilkan di halaman publik.</span>
              </div>
              <input type="checkbox" checked={anonim} onChange={(e) => setAnonim(e.target.checked)} />
            </label>
            <label className="toggle-row">
              <div>
                <strong>Samarkan Koordinat (±25 Meter)</strong>
                <span>Titik yang tersimpan digeser acak agar lokasi rumah tidak terbaca.</span>
              </div>
              <input
                type="checkbox"
                checked={samarkanLokasi}
                onChange={(e) => setSamarkanLokasi(e.target.checked)}
              />
            </label>
            <div className="privacy-note">
              Identitas Anda hanya disimpan sebagai kode hash untuk membatasi spam (maks. 5 laporan/jam).
              Laporan di titik yang sama (radius 50 m) digabung sebagai konfirmasi warga.
            </div>
            <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
              {submitting ? "Mengirim..." : "Kirim Laporan"}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
