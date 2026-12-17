const { pool } = require("../config/db");
const { verifyToken } = require("../utils/security");

function readAuth(req) {
  const header = req.headers.authorization || "";
  const match = header.match(/^Bearer (.+)$/);
  return match ? verifyToken(match[1]) : null;
}

// Token opsional: dipakai GET /api/laporan agar status vote pengguna ikut terkirim
function optionalAuth(req, res, next) {
  req.auth = readAuth(req);
  next();
}

function requireAuth(req, res, next) {
  const auth = readAuth(req);
  if (!auth) {
    return res
      .status(401)
      .json({ success: false, message: "Sesi tidak valid atau kedaluwarsa. Silakan masuk kembali." });
  }
  req.auth = auth;
  next();
}

// Peran admin selalu dicek ke database (bukan hanya dari isi token)
async function requireAdmin(req, res, next) {
  const auth = readAuth(req);
  if (!auth) {
    return res
      .status(401)
      .json({ success: false, message: "Sesi tidak valid atau kedaluwarsa. Silakan masuk kembali." });
  }
  const result = await pool.query("SELECT role FROM users WHERE id = $1", [auth.id]);
  if (result.rows.length === 0 || result.rows[0].role !== "admin") {
    return res
      .status(403)
      .json({ success: false, message: "Aksi ini hanya untuk Admin/Pengelola." });
  }
  req.auth = auth;
  next();
}

module.exports = { optionalAuth, requireAuth, requireAdmin };
