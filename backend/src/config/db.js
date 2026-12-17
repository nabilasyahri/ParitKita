require("dotenv").config();
const { Pool } = require("pg");

const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
const isLocal = connectionString && /(localhost|127\.0\.0\.1)/.test(connectionString);

const pool = connectionString
  ? new Pool({
      connectionString,
      ssl: isLocal ? false : { rejectUnauthorized: false }
    })
  : new Pool({
      host: process.env.DB_HOST || "localhost",
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER || "postgres",
      password: process.env.DB_PASSWORD || "",
      database: process.env.DB_NAME || "paritkita_db"
    });

// Migrasi bersifat idempotent: aman dijalankan berulang kali pada database lama maupun baru.
async function initDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(20) PRIMARY KEY,
      nama VARCHAR(120) NOT NULL,
      email VARCHAR(120) UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'user',
      kecamatan VARCHAR(100) NOT NULL DEFAULT 'Kota Medan',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS laporan (
      id VARCHAR(20) PRIMARY KEY,
      jalan VARCHAR(200) NOT NULL,
      kecamatan VARCHAR(100) NOT NULL,
      kategori VARCHAR(80) NOT NULL,
      keparahan VARCHAR(30) NOT NULL DEFAULT 'Sedang',
      tanggal VARCHAR(30) NOT NULL,
      waktu VARCHAR(50) NOT NULL,
      status VARCHAR(60) NOT NULL,
      tahap INT NOT NULL DEFAULT 1,
      dieskalasi BOOLEAN NOT NULL DEFAULT FALSE,
      catatan_admin TEXT,
      pelapor VARCHAR(120) NOT NULL,
      sensor_aktif BOOLEAN NOT NULL DEFAULT TRUE,
      koordinat_disamarkan BOOLEAN NOT NULL DEFAULT TRUE,
      deskripsi TEXT NOT NULL,
      foto TEXT NOT NULL,
      map_x INT NOT NULL DEFAULT 50,
      map_y INT NOT NULL DEFAULT 50,
      vote_masih INT NOT NULL DEFAULT 1,
      vote_surut INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Kolom baru (koordinat nyata, hash pelapor, foto sesudah dibersihkan)
  await pool.query(`ALTER TABLE laporan ADD COLUMN IF NOT EXISTS lat DOUBLE PRECISION;`);
  await pool.query(`ALTER TABLE laporan ADD COLUMN IF NOT EXISTS lng DOUBLE PRECISION;`);
  await pool.query(`ALTER TABLE laporan ADD COLUMN IF NOT EXISTS pelapor_hash VARCHAR(64);`);
  await pool.query(`ALTER TABLE laporan ADD COLUMN IF NOT EXISTS foto_sesudah TEXT;`);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS laporan_votes (
      laporan_id VARCHAR(20) REFERENCES laporan(id) ON DELETE CASCADE,
      user_id VARCHAR(20) REFERENCES users(id) ON DELETE CASCADE,
      tipe VARCHAR(10) NOT NULL CHECK (tipe IN ('masih', 'surut')),
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (laporan_id, user_id)
    );
  `);

  // Riwayat status transparan: satu baris per perubahan tahap
  await pool.query(`
    CREATE TABLE IF NOT EXISTS laporan_status_log (
      id SERIAL PRIMARY KEY,
      laporan_id VARCHAR(20) NOT NULL REFERENCES laporan(id) ON DELETE CASCADE,
      tahap INT NOT NULL,
      status VARCHAR(60) NOT NULL,
      catatan TEXT,
      waktu VARCHAR(50) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await pool.query(`CREATE INDEX IF NOT EXISTS idx_laporan_geo ON laporan (lat, lng);`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_laporan_pelapor ON laporan (pelapor_hash, created_at);`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_status_log_laporan ON laporan_status_log (laporan_id);`);

  console.log("Database ParitKita siap (tabel & migrasi OK).");
}

module.exports = { pool, initDatabase };
