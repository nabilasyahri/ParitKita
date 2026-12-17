const express = require("express");
const multer = require("multer");
const router = express.Router();
const laporanService = require("../services/laporanservice");
const { optionalAuth, requireAuth, requireAdmin } = require("../middlewares/auth");

// Foto diproses di memori (serverless tidak punya disk permanen). Batas 4 MB.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024, files: 1 }
});

function send(res, err) {
  if (!err.statusCode) console.error(err);
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.statusCode ? err.message : "Terjadi kesalahan pada server."
  });
}

// Daftar laporan (publik). Bila membawa token, status vote pengguna ikut dikirim.
router.get("/", optionalAuth, async (req, res) => {
  try {
    const data = await laporanService.getAllLaporan(req.auth?.id || null);
    res.json({ success: true, data });
  } catch (err) {
    send(res, err);
  }
});

// Foto laporan (publik, karena sudah tampil di peta publik)
router.get("/:id/foto/:jenis", async (req, res) => {
  try {
    const jenis = req.params.jenis === "sesudah" ? "sesudah" : "sebelum";
    const foto = await laporanService.getFoto(req.params.id, jenis);
    if (!foto) return res.status(404).json({ success: false, message: "Foto tidak ditemukan." });
    if (foto.redirect) return res.redirect(foto.redirect);
    res.set("Content-Type", foto.mime);
    res.set("Cache-Control", "public, max-age=300");
    res.send(foto.buffer);
  } catch (err) {
    send(res, err);
  }
});

// Buat laporan (wajib login)
router.post("/", requireAuth, upload.single("foto"), async (req, res) => {
  try {
    const result = await laporanService.createLaporan(req.body, req.file, req.auth);
    if (result.merged) {
      return res.status(200).json({
        success: true,
        merged: true,
        message: result.alreadyConfirmed
          ? `Sudah ada laporan aktif di titik ini (${result.data.id}) dan Anda sudah memberi konfirmasi.`
          : `Sudah ada laporan aktif di titik ini. Laporan Anda digabung sebagai konfirmasi warga pada ${result.data.id}.`,
        data: result.data
      });
    }
    res.status(201).json({
      success: true,
      merged: false,
      message: `Laporan ${result.data.id} berhasil dikirim & disimpan ke database!`,
      data: result.data
    });
  } catch (err) {
    send(res, err);
  }
});

// Validasi komunitas (wajib login; identitas diambil dari token, bukan dari body)
router.patch("/:id/vote", requireAuth, async (req, res) => {
  try {
    const updated = await laporanService.voteLaporan(req.params.id, req.auth.id, req.body.tipe);
    res.json({ success: true, data: updated });
  } catch (err) {
    send(res, err);
  }
});

// Tindak lanjut (hanya admin, dicek di server)
router.patch("/:id/admin-action", requireAdmin, upload.single("foto"), async (req, res) => {
  try {
    const updated = await laporanService.updateAdminStage(req.params.id, req.body, req.file);
    res.json({ success: true, data: updated });
  } catch (err) {
    send(res, err);
  }
});

module.exports = router;
