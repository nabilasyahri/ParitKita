// 21 kecamatan Kota Medan + titik pusat PERKIRAAN (lat, lng).
// Dipakai sebagai cadangan lokasi untuk laporan lama yang belum punya koordinat.
const KECAMATAN = {
  "Medan Tuntungan": { lat: 3.5100, lng: 98.6150 },
  "Medan Johor": { lat: 3.5300, lng: 98.6800 },
  "Medan Amplas": { lat: 3.5380, lng: 98.7150 },
  "Medan Denai": { lat: 3.5660, lng: 98.7200 },
  "Medan Area": { lat: 3.5830, lng: 98.6970 },
  "Medan Kota": { lat: 3.5720, lng: 98.6840 },
  "Medan Maimun": { lat: 3.5750, lng: 98.6800 },
  "Medan Polonia": { lat: 3.5600, lng: 98.6740 },
  "Medan Baru": { lat: 3.5700, lng: 98.6560 },
  "Medan Selayang": { lat: 3.5300, lng: 98.6500 },
  "Medan Sunggal": { lat: 3.5840, lng: 98.6120 },
  "Medan Helvetia": { lat: 3.6141, lng: 98.6389 },
  "Medan Petisah": { lat: 3.5900, lng: 98.6560 },
  "Medan Barat": { lat: 3.5953, lng: 98.6481 },
  "Medan Timur": { lat: 3.6050, lng: 98.6990 },
  "Medan Perjuangan": { lat: 3.6000, lng: 98.7100 },
  "Medan Tembung": { lat: 3.6150, lng: 98.7250 },
  "Medan Deli": { lat: 3.6950, lng: 98.6900 },
  "Medan Labuhan": { lat: 3.7200, lng: 98.6900 },
  "Medan Marelan": { lat: 3.6850, lng: 98.6450 },
  "Medan Belawan": { lat: 3.7800, lng: 98.6900 }
};

// Kotak batas kasar wilayah Kota Medan (untuk menolak titik di luar kota).
const MEDAN_BOUNDS = { minLat: 3.45, maxLat: 3.85, minLng: 98.55, maxLng: 98.80 };

function inMedan(lat, lng) {
  return (
    lat >= MEDAN_BOUNDS.minLat && lat <= MEDAN_BOUNDS.maxLat &&
    lng >= MEDAN_BOUNDS.minLng && lng <= MEDAN_BOUNDS.maxLng
  );
}

module.exports = { KECAMATAN, MEDAN_BOUNDS, inMedan };
