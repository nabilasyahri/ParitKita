const crypto = require("crypto");
const { pool } = require("../config/db");
const { KECAMATAN, inMedan } = require("../config/kecamatan");
const { pelaporHash, newId } = require("../utils/security");

const KATEGORI_VALID = ["Sampah Menumpuk", "Air Meluap", "Sedimentasi", "Konstruksi Rusak"];
const KEPARAHAN_VALID = ["Ringan", "Sedang", "Parah"];
const MIME_VALID = ["image/jpeg", "image/png", "image/webp"];

const DUPLICATE_RADIUS_M = 50; // laporan aktif dalam radius ini digabung sebagai konfirmasi
const OBFUSCATE_MAX_M = 25; // koordinat disamarkan maksimal ±25 meter
const MAX_REPORTS_PER_HOUR = 5; // batas laporan per pelapor (berdasarkan hash) per jam

function httpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

/* ---------- Utilitas geografi ---------- */
function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// Geser titik secara acak 5-25 m ke arah acak agar lokasi rumah pelapor tidak terbaca.
function obfuscate(lat, lng) {
  const distance = 5 + Math.random() * (OBFUSCATE_MAX_M - 5);
  const angle = Math.random() * 2 * Math.PI;
  const dLat = (distance * Math.cos(angle)) / 111320;
  const dLng = (distance * Math.sin(angle)) / (111320 * Math.cos((lat * Math.PI) / 180));
  return { lat: lat + dLat, lng: lng + dLng };
}

// Cadangan untuk laporan lama (belum punya lat/lng): titik pusat kecamatan + geser tetap
function fallbackLatLng(row) {
  const base = KECAMATAN[row.kecamatan] || { lat: 3.5952, lng: 98.6722 };
  const h = crypto.createHash("sha256").update(String(row.id)).digest();
  const jx = (h[0] / 255 - 0.5) * 0.008;
  const jy = (h[1] / 255 - 0.5) * 0.008;
  return { lat: base.lat + jy, lng: base.lng + jx };
}

/* ---------- Waktu ---------- */
function formatWaktuIndonesia() {
  const now = new Date();
  const bulan = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  // Waktu server (Vercel = UTC) dikonversi ke WIB (UTC+7)
  const wib = new Date(now.getTime() + 7 * 3600 * 1000);
  const tgl = `${wib.getUTCDate()} ${bulan[wib.getUTCMonth()]} ${wib.getUTCFullYear()}`;
  const jam = String(wib.getUTCHours()).padStart(2, "0");
  const menit = String(wib.getUTCMinutes()).padStart(2, "0");
  return { tanggal: tgl, waktu: `${tgl}, ${jam}:${menit} WIB` };
}

/* ---------- Query & DTO ---------- */
// Foto TIDAK ikut dalam daftar (ukuran besar); diambil lewat GET /api/laporan/:id/foto/:jenis
const LIST_COLUMNS = `
  l.id, l.jalan, l.kecamatan, l.kategori, l.keparahan, l.tanggal, l.waktu, l.status,
  l.tahap, l.dieskalasi, l.catatan_admin, l.pelapor, l.sensor_aktif, l.koordinat_disamarkan,
  l.deskripsi, l.lat, l.lng, l.vote_masih, l.vote_surut, l.created_at,
  (l.foto LIKE 'data:%') AS foto_internal,
  CASE WHEN l.foto LIKE 'data:%' THEN NULL ELSE l.foto END AS foto_external,
  (l.foto_sesudah IS NOT NULL) AS has_sesudah`;

function fotoPath(id, jenis) {
  return `/api/laporan/${encodeURIComponent(id)}/foto/${jenis}`;
}

function mapRowToDto(row, logs = []) {
  const coord =
    row.lat !== null && row.lat !== undefined && row.lng !== null && row.lng !== undefined
      ? { lat: Number(row.lat), lng: Number(row.lng) }
      : fallbackLatLng(row);

  return {
    id: row.id,
    jalan: row.jalan,
    kecamatan: row.kecamatan,
    kategori: row.kategori,
    keparahan: row.keparahan,
    tanggal: row.tanggal,
    waktu: row.waktu,
    status: row.status,
    tahap: Number(row.tahap),
    dieskalasi: Boolean(row.dieskalasi),
    catatanAdmin: row.catatan_admin || "",
    pelapor: row.pelapor,
    sensorAktif: Boolean(row.sensor_aktif),
    koordinatDisamarkan: Boolean(row.koordinat_disamarkan),
    deskripsi: row.deskripsi,
    foto: row.foto_internal ? fotoPath(row.id, "sebelum") : row.foto_external,
    fotoSesudah: row.has_sesudah ? fotoPath(row.id, "sesudah") : null,
    lat: coord.lat,
    lng: coord.lng,
    voteMasih: Number(row.vote_masih),
    voteSurut: Number(row.vote_surut),
    userVote: row.user_vote || null,
    riwayat: logs.map((l) => ({
      tahap: Number(l.tahap),
      status: l.status,
      catatan: l.catatan || "",
      waktu: l.waktu
    }))
  };
}

async function fetchOne(db, id, userId = null) {
  const result = await db.query(
    `SELECT ${LIST_COLUMNS}, v.tipe AS user_vote
       FROM laporan l
       LEFT JOIN laporan_votes v ON v.laporan_id = l.id AND v.user_id = $2
      WHERE l.id = $1`,
    [id, userId]
  );
  if (result.rows.length === 0) return null;
  const logs = await db.query(
    "SELECT tahap, status, catatan, waktu FROM laporan_status_log WHERE laporan_id = $1 ORDER BY id",
    [id]
  );
  return mapRowToDto(result.rows[0], logs.rows);
}

async function getAllLaporan(userId = null) {
  const result = await pool.query(
    `SELECT ${LIST_COLUMNS}, v.tipe AS user_vote
       FROM laporan l
       LEFT JOIN laporan_votes v ON v.laporan_id = l.id AND v.user_id = $1
      ORDER BY l.created_at DESC`,
    [userId]
  );

  const logResult = await pool.query(
    "SELECT laporan_id, tahap, status, catatan, waktu FROM laporan_status_log ORDER BY id"
  );
  const logMap = new Map();
  for (const log of logResult.rows) {
    if (!logMap.has(log.laporan_id)) logMap.set(log.laporan_id, []);
    logMap.get(log.laporan_id).push(log);
  }

  return result.rows.map((row) => mapRowToDto(row, logMap.get(row.id) || []));
}

async function getFoto(id, jenis) {
  const column = jenis === "sesudah" ? "foto_sesudah" : "foto";
  const result = await pool.query(`SELECT ${column} AS data FROM laporan WHERE id = $1`, [id]);
  const data = result.rows[0]?.data;
  if (!data) return null;

  const match = /^data:([\w/+.-]+);base64,(.+)$/s.exec(data);
  if (!match) return { redirect: data };
  return { mime: match[1], buffer: Buffer.from(match[2], "base64") };
}

function fileToDataUrl(file) {
  if (!file || !file.buffer) return null;
  if (!MIME_VALID.includes(file.mimetype)) {
    throw httpError("Foto harus berformat JPG, PNG, atau WebP.", 400);
  }
  return `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;
}

/* ---------- Buat laporan ---------- */
async function createLaporan(payload, file, auth) {
  const { jalan, kecamatan, kategori, keparahan, deskripsi, anonim, sensorAktif, samarkanLokasi } = payload;

  if (!jalan || !kecamatan || !kategori || !deskripsi) {
    throw httpError("Jalan, kecamatan, kategori, dan deskripsi wajib diisi.", 400);
  }
  if (!KECAMATAN[kecamatan]) throw httpError("Kecamatan tidak dikenal.", 400);
  if (!KATEGORI_VALID.includes(kategori)) throw httpError("Kategori masalah tidak valid.", 400);

  const sev = keparahan || "Sedang";
  if (!KEPARAHAN_VALID.includes(sev)) throw httpError("Tingkat keparahan tidak valid.", 400);
  if (String(jalan).length > 200) throw httpError("Nama jalan terlalu panjang (maks 200 karakter).", 400);
  if (String(deskripsi).length > 2000) throw httpError("Deskripsi terlalu panjang (maks 2000 karakter).", 400);

  const lat = Number(payload.lat);
  const lng = Number(payload.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    throw httpError("Tentukan titik lokasi pada peta atau gunakan GPS.", 400);
  }
  if (!inMedan(lat, lng)) {
    throw httpError("Titik lokasi berada di luar wilayah Kota Medan.", 400);
  }

  if (!file || !file.buffer) throw httpError("Foto bukti kondisi parit wajib diunggah.", 400);
  const fotoUrl = fileToDataUrl(file);

  // --- Pencegahan spam: batas laporan per jam berdasarkan hash identitas ---
  const hash = pelaporHash(auth.id);
  const recent = await pool.query(
    `SELECT COUNT(*)::int AS n FROM laporan
      WHERE pelapor_hash = $1 AND created_at > NOW() - INTERVAL '1 hour'`,
    [hash]
  );
  if (recent.rows[0].n >= MAX_REPORTS_PER_HOUR) {
    throw httpError(
      `Batas ${MAX_REPORTS_PER_HOUR} laporan per jam tercapai. Silakan coba lagi nanti.`,
      429
    );
  }

  // --- Penggabungan laporan: cari laporan aktif dalam radius ---
  const dLat = 0.0006; // ~67 m
  const dLng = dLat / Math.cos((lat * Math.PI) / 180);
  const near = await pool.query(
    `SELECT id, lat, lng FROM laporan
      WHERE tahap < 4 AND lat BETWEEN $1 AND $2 AND lng BETWEEN $3 AND $4`,
    [lat - dLat, lat + dLat, lng - dLng, lng + dLng]
  );

  let nearestId = null;
  let nearestDist = Infinity;
  for (const row of near.rows) {
    const dist = haversineMeters(lat, lng, Number(row.lat), Number(row.lng));
    if (dist <= DUPLICATE_RADIUS_M && dist < nearestDist) {
      nearestDist = dist;
      nearestId = row.id;
    }
  }

  if (nearestId) {
    const ins = await pool.query(
      `INSERT INTO laporan_votes (laporan_id, user_id, tipe)
       VALUES ($1, $2, 'masih') ON CONFLICT DO NOTHING RETURNING 1`,
      [nearestId, auth.id]
    );
    if (ins.rowCount > 0) {
      await pool.query("UPDATE laporan SET vote_masih = vote_masih + 1 WHERE id = $1", [nearestId]);
    }
    return {
      merged: true,
      alreadyConfirmed: ins.rowCount === 0,
      data: await fetchOne(pool, nearestId, auth.id)
    };
  }

  // --- Anonimisasi & penyamaran lokasi ---
  const isAnonim = anonim === "true" || anonim === true;
  let pelaporLabel = `Warga Anonim #${Math.floor(100 + Math.random() * 900)}`;
  if (!isAnonim) {
    const u = await pool.query("SELECT nama FROM users WHERE id = $1", [auth.id]);
    pelaporLabel = u.rows[0]?.nama || "Warga Medan";
  }

  const samarkan = samarkanLokasi === "true" || samarkanLokasi === true;
  const stored = samarkan ? obfuscate(lat, lng) : { lat, lng };

  const { tanggal, waktu } = formatWaktuIndonesia();
  const noteAwal = "Laporan diterima sistem dan menunggu peninjauan Admin/Petugas.";

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    let newReportId = null;

    for (let attempt = 0; attempt < 5 && !newReportId; attempt++) {
      const candidate = newId("#PK");
      try {
        await client.query("SAVEPOINT ins");
        await client.query(
          `INSERT INTO laporan (
             id, jalan, kecamatan, kategori, keparahan, tanggal, waktu, status, tahap,
             dieskalasi, catatan_admin, pelapor, pelapor_hash, sensor_aktif, koordinat_disamarkan,
             deskripsi, foto, lat, lng, vote_masih, vote_surut
           ) VALUES (
             $1,$2,$3,$4,$5,$6,$7,'Menunggu Verifikasi',1,
             FALSE,$8,$9,$10,$11,$12,
             $13,$14,$15,$16,1,0
           )`,
          [
            candidate, String(jalan).trim(), kecamatan, kategori, sev, tanggal, waktu,
            noteAwal, pelaporLabel, hash,
            sensorAktif === "true" || sensorAktif === true,
            samarkan, String(deskripsi).trim(), fotoUrl, stored.lat, stored.lng
          ]
        );
        newReportId = candidate;
      } catch (err) {
        if (err.code !== "23505") throw err;
        await client.query("ROLLBACK TO SAVEPOINT ins");
      }
    }
    if (!newReportId) throw httpError("Gagal membuat ID laporan, coba lagi.", 500);

    // Pelapor otomatis tercatat sebagai pemberi konfirmasi "masih" (vote_masih awal = 1)
    await client.query(
      `INSERT INTO laporan_votes (laporan_id, user_id, tipe) VALUES ($1, $2, 'masih')`,
      [newReportId, auth.id]
    );
    await client.query(
      `INSERT INTO laporan_status_log (laporan_id, tahap, status, catatan, waktu)
       VALUES ($1, 1, 'Menunggu Verifikasi', $2, $3)`,
      [newReportId, noteAwal, waktu]
    );
    await client.query("COMMIT");

    return { merged: false, data: await fetchOne(pool, newReportId, auth.id) };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

/* ---------- Validasi komunitas ---------- */
async function voteLaporan(id, userId, tipe) {
  if (!userId) throw httpError("Silakan login terlebih dahulu untuk memberikan validasi.", 401);
  if (tipe !== "masih" && tipe !== "surut") throw httpError("Pilihan validasi tidak valid.", 400);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const lapRes = await client.query("SELECT id FROM laporan WHERE id = $1 FOR UPDATE", [id]);
    if (lapRes.rows.length === 0) throw httpError("Laporan tidak ditemukan.", 404);

    const voteRes = await client.query(
      "SELECT tipe FROM laporan_votes WHERE laporan_id = $1 AND user_id = $2",
      [id, userId]
    );
    const prevVote = voteRes.rows.length > 0 ? voteRes.rows[0].tipe : null;
    let deltaMasih = 0;
    let deltaSurut = 0;

    if (prevVote === tipe) {
      await client.query("DELETE FROM laporan_votes WHERE laporan_id = $1 AND user_id = $2", [id, userId]);
      if (tipe === "masih") deltaMasih = -1;
      else deltaSurut = -1;
    } else if (prevVote === null) {
      await client.query(
        "INSERT INTO laporan_votes (laporan_id, user_id, tipe) VALUES ($1, $2, $3)",
        [id, userId, tipe]
      );
      if (tipe === "masih") deltaMasih = 1;
      else deltaSurut = 1;
    } else {
      await client.query(
        "UPDATE laporan_votes SET tipe = $1, updated_at = CURRENT_TIMESTAMP WHERE laporan_id = $2 AND user_id = $3",
        [tipe, id, userId]
      );
      deltaMasih = tipe === "masih" ? 1 : -1;
      deltaSurut = tipe === "surut" ? 1 : -1;
    }

    await client.query(
      `UPDATE laporan
          SET vote_masih = GREATEST(0, vote_masih + $1),
              vote_surut = GREATEST(0, vote_surut + $2)
        WHERE id = $3`,
      [deltaMasih, deltaSurut, id]
    );

    await client.query("COMMIT");
    return await fetchOne(pool, id, userId);
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

/* ---------- Tindak lanjut admin (state machine 4 tahap) ---------- */
async function updateAdminStage(id, { catatan } = {}, file = null) {
  const fotoSesudah = fileToDataUrl(file);
  const note = catatan ? String(catatan).trim() : "";
  if (note.length > 500) throw httpError("Catatan terlalu panjang (maks 500 karakter).", 400);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const existing = await client.query(
      "SELECT tahap, status, dieskalasi, catatan_admin FROM laporan WHERE id = $1 FOR UPDATE",
      [id]
    );
    if (existing.rows.length === 0) throw httpError("Laporan tidak ditemukan.", 404);

    const current = existing.rows[0];
    const currentTahap = Number(current.tahap);
    if (currentTahap >= 4) throw httpError("Kasus ini sudah selesai.", 409);

    let nextTahap = currentTahap + 1;
    let nextStatus;
    let nextEskalasi = current.dieskalasi;
    let defaultNote;

    if (nextTahap === 2) {
      nextStatus = "Sedang Ditangani";
      defaultNote = "Laporan diverifikasi dan petugas lapangan sedang menangani saluran drainase.";
    } else if (nextTahap === 3) {
      nextStatus = "Dieskalasi ke Dinas PU";
      nextEskalasi = true;
      defaultNote = "Kasus dieskalasi ke Dinas SDABMBK / PU Kota Medan untuk penanganan lanjutan.";
    } else {
      nextStatus = "Selesai";
      defaultNote = "Penanganan drainase selesai dan aliran air kembali normal.";
    }

    const finalNote = note || defaultNote;
    const { waktu } = formatWaktuIndonesia();

    await client.query(
      `UPDATE laporan
          SET tahap = $1, status = $2, dieskalasi = $3, catatan_admin = $4,
              foto_sesudah = COALESCE($5, foto_sesudah)
        WHERE id = $6`,
      [nextTahap, nextStatus, nextEskalasi, finalNote, fotoSesudah, id]
    );
    await client.query(
      `INSERT INTO laporan_status_log (laporan_id, tahap, status, catatan, waktu)
       VALUES ($1, $2, $3, $4, $5)`,
      [id, nextTahap, nextStatus, finalNote, waktu]
    );

    await client.query("COMMIT");
    return await fetchOne(pool, id);
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { getAllLaporan, createLaporan, voteLaporan, updateAdminStage, getFoto };
