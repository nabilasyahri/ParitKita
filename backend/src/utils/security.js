const crypto = require("crypto");
const { promisify } = require("util");

const scrypt = promisify(crypto.scrypt);

// Kunci rahasia server. WAJIB diisi lewat env AUTH_SECRET di produksi.
const SECRET =
  process.env.AUTH_SECRET ||
  crypto
    .createHash("sha256")
    .update("paritkita-dev:" + (process.env.DATABASE_URL || process.env.POSTGRES_URL || "local"))
    .digest("hex");

if (!process.env.AUTH_SECRET) {
  console.warn("[PERINGATAN] AUTH_SECRET belum diisi. Pakai nilai turunan sementara; isi AUTH_SECRET di .env / Vercel.");
}

/* ---------- Password: scrypt + salt ---------- */
async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = await scrypt(password, salt, 64);
  return `scrypt$${salt}$${derived.toString("hex")}`;
}

async function verifyPassword(password, stored) {
  if (!stored) return false;

  if (stored.startsWith("scrypt$")) {
    const [, salt, hashHex] = stored.split("$");
    const expected = Buffer.from(hashHex, "hex");
    const actual = await scrypt(password, salt, expected.length);
    return crypto.timingSafeEqual(expected, actual);
  }

  // Kompatibilitas akun lama (SHA-256 tanpa salt) -> akan di-upgrade saat login berhasil
  const legacy = crypto.createHash("sha256").update(password).digest("hex");
  const a = Buffer.from(legacy);
  const b = Buffer.from(stored);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function isLegacyHash(stored) {
  return !String(stored).startsWith("scrypt$");
}

/* ---------- Token login bertanda tangan (HMAC-SHA256) ---------- */
const b64url = (buf) => Buffer.from(buf).toString("base64url");

function sign(body) {
  return crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
}

function signToken(payload, ttlSeconds = 7 * 24 * 3600) {
  const body = b64url(
    JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds })
  );
  return `${body}.${sign(body)}`;
}

function verifyToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  const expected = sign(body);
  const a = Buffer.from(sig || "");
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf-8"));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

/* ---------- Hash identitas pelapor (untuk batas spam, tidak bisa dibalik) ---------- */
function pelaporHash(userId) {
  return crypto.createHmac("sha256", SECRET).update(`pelapor:${userId}`).digest("hex");
}

function newId(prefix) {
  return `${prefix}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

module.exports = {
  hashPassword,
  verifyPassword,
  isLegacyHash,
  signToken,
  verifyToken,
  pelaporHash,
  newId
};
