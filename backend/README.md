# ParitKita Backend (Express + PostgreSQL)

## Menjalankan lokal
1. `npm install`
2. Salin `.env.example` menjadi `.env`, isi `DATABASE_URL`, `AUTH_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
3. `npm start` (atau `npm run dev`). Tabel dan migrasi dibuat otomatis saat server start (idempotent, aman untuk database lama).

## Akun admin
Saat start, jika `ADMIN_EMAIL` + `ADMIN_PASSWORD` diisi:
- email belum ada -> akun admin dibuat,
- email sudah ada (akun warga) -> dipromosikan menjadi admin (password tidak diubah).

## Database (3 tabel inti + 1 riwayat)
- `users` : akun (password di-hash scrypt + salt; akun lama SHA-256 di-upgrade otomatis saat login)
- `laporan` : laporan (lat/lng, `pelapor_hash` hanya hash HMAC, foto sebelum/sesudah)
- `laporan_votes` : validasi warga (PK laporan_id + user_id)
- `laporan_status_log` : riwayat tiap perubahan tahap beserta catatan & waktu

## Endpoint
| Method | Path | Akses |
|---|---|---|
| POST | /api/auth/register, /login, /reset-password | publik |
| GET | /api/laporan | publik (token opsional agar userVote ikut) |
| GET | /api/laporan/:id/foto/:jenis (sebelum/sesudah) | publik |
| POST | /api/laporan | login |
| PATCH | /api/laporan/:id/vote | login |
| PATCH | /api/laporan/:id/admin-action | admin (dicek di server ke DB) |

## Deploy ke Vercel
`vercel.json` sudah disediakan. Isi Environment Variables di Vercel: `DATABASE_URL`, `AUTH_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `FRONTEND_ORIGIN` (alamat frontend). Jangan pernah meng-commit file `.env`.
