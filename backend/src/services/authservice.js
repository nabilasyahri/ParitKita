const { pool } = require("../config/db");
const {
  hashPassword,
  verifyPassword,
  isLegacyHash,
  signToken,
  newId
} = require("../utils/security");

function httpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validateStrongPassword(password) {
  // Minimal 8 karakter, 1 huruf besar, 1 huruf kecil, dan 1 angka
  const strongRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
  if (!strongRegex.test(password)) {
    throw httpError(
      "Password minimal 8 karakter dan wajib mengandung huruf besar, huruf kecil, serta angka.",
      400
    );
  }
}

function publicUser(row) {
  const user = { id: row.id, nama: row.nama, email: row.email, role: row.role };
  user.token = signToken({ id: row.id, role: row.role, nama: row.nama });
  return user;
}

async function registerUser({ nama, email, password }) {
  if (!nama || !email || !password) {
    throw httpError("Nama lengkap, email, dan password wajib diisi.", 400);
  }

  const cleanName = String(nama).trim();
  if (cleanName.length < 2 || cleanName.length > 120) {
    throw httpError("Nama lengkap harus 2-120 karakter.", 400);
  }

  const cleanEmail = String(email).trim().toLowerCase();
  if (!isValidEmail(cleanEmail)) throw httpError("Format email tidak valid.", 400);

  validateStrongPassword(password);

  const existing = await pool.query("SELECT id FROM users WHERE email = $1", [cleanEmail]);
  if (existing.rows.length > 0) {
    throw httpError("Email sudah terdaftar, silakan gunakan email lain.", 409);
  }

  const hashed = await hashPassword(password);

  // ID acak 32-bit; ulangi bila (sangat jarang) bertabrakan
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const inserted = await pool.query(
        `INSERT INTO users (id, nama, email, password, role, kecamatan)
         VALUES ($1, $2, $3, $4, 'user', 'Kota Medan')
         RETURNING id, nama, email, role`,
        [newId("USR"), cleanName, cleanEmail, hashed]
      );
      return publicUser(inserted.rows[0]);
    } catch (err) {
      if (err.code !== "23505") throw err;
      if (String(err.constraint || "").includes("email")) {
        throw httpError("Email sudah terdaftar, silakan gunakan email lain.", 409);
      }
    }
  }
  throw httpError("Gagal membuat akun, coba lagi.", 500);
}

async function loginUser({ email, password }) {
  if (!email || !password) throw httpError("Masukkan email dan password.", 400);

  const cleanEmail = String(email).trim().toLowerCase();
  const result = await pool.query(
    "SELECT id, nama, email, role, password FROM users WHERE email = $1",
    [cleanEmail]
  );

  const row = result.rows[0];
  const ok = row ? await verifyPassword(password, row.password) : false;
  if (!ok) throw httpError("Email atau password salah.", 401);

  // Upgrade otomatis hash lama (SHA-256) ke scrypt
  if (isLegacyHash(row.password)) {
    const upgraded = await hashPassword(password);
    await pool.query("UPDATE users SET password = $1 WHERE id = $2", [upgraded, row.id]);
  }

  return publicUser(row);
}

// Prototipe tanpa pengiriman email: verifikasi memakai email + nama lengkap terdaftar.
// Untuk produksi, ganti dengan tautan/token reset yang dikirim ke email.
async function resetPassword({ email, nama, newPassword }) {
  if (!email || !nama || !newPassword) {
    throw httpError("Email, nama lengkap terdaftar, dan password baru wajib diisi.", 400);
  }

  const cleanEmail = String(email).trim().toLowerCase();
  if (!isValidEmail(cleanEmail)) throw httpError("Format email tidak valid.", 400);

  validateStrongPassword(newPassword);

  const found = await pool.query("SELECT id, nama, email, role FROM users WHERE email = $1", [cleanEmail]);
  const row = found.rows[0];
  const sameName =
    row && row.nama.trim().toLowerCase() === String(nama).trim().toLowerCase();

  // Pesan sengaja sama agar tidak membocorkan apakah email terdaftar
  if (!row || !sameName || row.role === "admin") {
    throw httpError("Email atau nama lengkap tidak cocok dengan data terdaftar.", 400);
  }

  const hashed = await hashPassword(newPassword);
  await pool.query("UPDATE users SET password = $1 WHERE id = $2", [hashed, row.id]);
  return { email: row.email, nama: row.nama };
}

// Membuat / mempromosikan akun admin dari variabel env saat server start.
async function ensureAdminFromEnv() {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";
  if (!email || !password) return;

  const found = await pool.query("SELECT id, role FROM users WHERE email = $1", [email]);
  if (found.rows.length > 0) {
    if (found.rows[0].role !== "admin") {
      await pool.query("UPDATE users SET role = 'admin' WHERE id = $1", [found.rows[0].id]);
      console.log(`Akun ${email} dipromosikan menjadi admin.`);
    }
    return;
  }

  validateStrongPassword(password);
  const hashed = await hashPassword(password);
  await pool.query(
    `INSERT INTO users (id, nama, email, password, role, kecamatan)
     VALUES ($1, $2, $3, $4, 'admin', 'Dinas PU Kota Medan')`,
    [newId("ADM"), process.env.ADMIN_NAMA || "Admin Koordinator Drainase", email, hashed]
  );
  console.log(`Akun admin ${email} dibuat dari variabel env.`);
}

module.exports = { registerUser, loginUser, resetPassword, ensureAdminFromEnv };
