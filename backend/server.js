require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { initDatabase } = require("./src/config/db");
const { ensureAdminFromEnv } = require("./src/services/authservice");
const authRoutes = require("./src/routes/authroutes");
const laporanRoutes = require("./src/routes/laporanroutes");

const app = express();
const PORT = process.env.PORT || 5000;

// CORS: batasi ke alamat frontend bila FRONTEND_ORIGIN diisi (pisahkan dengan koma)
const origins = (process.env.FRONTEND_ORIGIN || "")
  .split(",")
  .map((s) => s.trim().replace(/\/+$/, ""))
  .filter(Boolean);
app.use(cors(origins.length ? { origin: origins } : undefined));
app.use(express.json({ limit: "1mb" }));

// Pastikan tabel database siap di setiap request serverless maupun lokal
let dbReadyPromise = null;
app.use(async (req, res, next) => {
  try {
    if (!dbReadyPromise) {
      dbReadyPromise = initDatabase().then(ensureAdminFromEnv);
    }
    await dbReadyPromise;
    next();
  } catch (err) {
    dbReadyPromise = null;
    console.error("Koneksi database gagal:", err.message);
    res.status(500).json({ success: false, message: "Koneksi database gagal." });
  }
});

app.get("/", (req, res) => {
  res.json({
    status: "aktif",
    aplikasi: "ParitKita Kota Medan API",
    endpoints: ["/api/auth", "/api/laporan"]
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/laporan", laporanRoutes);

// Penanganan error umum (mis. foto terlalu besar)
app.use((err, req, res, next) => {
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ success: false, message: "Ukuran foto maksimal 4 MB." });
  }
  if (err.name === "MulterError") {
    return res.status(400).json({ success: false, message: "Unggahan foto tidak valid." });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Format permintaan tidak valid." });
  }
  console.error(err);
  res.status(500).json({ success: false, message: "Terjadi kesalahan pada server." });
});

// Jalankan port lokal jika tidak di lingkungan Vercel
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Backend ParitKita aktif di http://localhost:${PORT}`);
  });
}

module.exports = app;
