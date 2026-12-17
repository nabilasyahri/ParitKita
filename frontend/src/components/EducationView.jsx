import React from "react";

const PENYEBAB = [
  {
    judul: "Sampah rumah tangga",
    isi: "Plastik, kemasan, dan sisa makanan yang dibuang ke parit menumpuk dan menghalangi aliran air.",
  },
  {
    judul: "Sedimentasi (endapan lumpur)",
    isi: "Tanah dan pasir terbawa air hujan lalu mengendap, membuat saluran makin dangkal dan sempit.",
  },
  {
    judul: "Saluran rusak atau tertutup",
    isi: "Dinding parit yang runtuh atau saluran yang ditutup tanpa akses bersih-bersih membuat sumbatan sulit dijangkau.",
  },
];

const PENCEGAHAN = [
  "Buang sampah pada tempatnya, jangan ke parit atau sungai.",
  "Bersihkan parit di depan rumah secara berkala, terutama sebelum musim hujan.",
  "Ajak tetangga atau pengurus lingkungan (RT/RW) mengadakan gotong royong rutin.",
  "Jangan menutup parit permanen tanpa menyediakan lubang akses untuk pembersihan.",
  "Laporkan sumbatan besar lewat ParitKita agar bisa dipetakan dan ditindaklanjuti.",
];

const KESELAMATAN = [
  "Jangan masuk atau membersihkan parit saat hujan deras atau arus sedang kuat.",
  "Gunakan sarung tangan dan sepatu boot, hindari kontak langsung kulit luka dengan air kotor.",
  "Cuci tangan dan kaki dengan sabun setelah membersihkan parit atau melewati genangan.",
  "Perhatikan kondisi sekitar (lubang, tutup parit rusak) sebelum memotret.",
];

const LANGKAH_LAPOR = [
  { judul: "Pilih lokasi", isi: "Isi nama jalan atau patokan lokasi dan pilih kecamatan." },
  { judul: "Tentukan masalah", isi: "Pilih jenis masalah dan tingkat keparahan sesuai kondisi di lapangan." },
  { judul: "Unggah foto aman", isi: "Foto parit dari jarak yang cukup. Hindari wajah orang, pelat kendaraan, dan rumah pribadi dalam bingkai." },
  { judul: "Atur privasi", isi: "Aktifkan mode anonim agar nama Anda tidak tampil di halaman publik." },
  { judul: "Pantau status", isi: "Cek tahapan di halaman Detail Laporan dan bantu validasi apakah masalah sudah teratasi." },
];

const FAQ = [
  {
    q: "Siapa yang bisa melihat nama saya?",
    a: "Jika mode anonim aktif, halaman publik hanya menampilkan label Warga Anonim. Pengelola tetap dapat meninjau laporan untuk keperluan verifikasi.",
  },
  {
    q: "Berapa lama laporan saya ditindaklanjuti?",
    a: "Laporan masuk dengan status Menunggu Verifikasi, lalu diproses pengelola ke tahap Sedang Ditangani, Eskalasi ke Dinas PU bila perlu, dan Selesai. Setiap perubahan tahap dan catatannya dapat Anda lihat di Detail Laporan.",
  },
  {
    q: "Untuk apa tombol Belum Teratasi / Sudah Teratasi?",
    a: "Itu validasi komunitas. Warga sekitar membantu memastikan kondisi terkini di lapangan sehingga laporan palsu atau yang sudah selesai lebih mudah dikenali.",
  },
  {
    q: "Apa yang tidak boleh dilaporkan?",
    a: "Laporan fiktif, laporan berulang untuk titik yang sama, dan konten yang menyerang pihak tertentu. Laporkan hanya kondisi drainase yang benar-benar Anda lihat.",
  },
];

export default function EducationView({ onSwitchTab }) {
  return (
    <section id="tab-edukasi" className="tab-panel active">
      <div className="page-head">
        <h2>Edukasi &amp; Penyuluhan Warga</h2>
        <p>
          Informasi singkat agar warga Kota Medan ikut menjaga saluran drainase, melapor dengan aman,
          dan memahami proses tindak lanjut.
        </p>
      </div>

      <div className="edu-grid">
        <div className="card">
          <h3>Mengapa parit tersumbat?</h3>
          <div className="edu-list">
            {PENYEBAB.map((item) => (
              <div className="edu-item" key={item.judul}>
                <strong>{item.judul}</strong>
                <p>{item.isi}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3>Cara mencegah genangan</h3>
          <ul className="edu-bullets">
            {PENCEGAHAN.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>

        <div className="card">
          <h3>Keselamatan saat di lapangan</h3>
          <ul className="edu-bullets">
            {KESELAMATAN.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>

        <div className="card">
          <h3>Panduan melapor dengan aman</h3>
          <ol className="edu-steps">
            {LANGKAH_LAPOR.map((s) => (
              <li key={s.judul}>
                <strong>{s.judul}</strong>
                <span>{s.isi}</span>
              </li>
            ))}
          </ol>
          <button type="button" className="btn btn-primary" onClick={() => onSwitchTab("lapor")}>
            Buat Laporan Sekarang
          </button>
        </div>
      </div>

      <div className="card edu-faq">
        <h3>Pertanyaan yang sering diajukan</h3>
        {FAQ.map((f) => (
          <details key={f.q}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
