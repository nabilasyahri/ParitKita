// 21 kecamatan Kota Medan + titik pusat PERKIRAAN (dipakai untuk memusatkan peta saat memilih kecamatan)
export const KECAMATAN = [
  { nama: "Medan Tuntungan", lat: 3.51, lng: 98.615 },
  { nama: "Medan Johor", lat: 3.53, lng: 98.68 },
  { nama: "Medan Amplas", lat: 3.538, lng: 98.715 },
  { nama: "Medan Denai", lat: 3.566, lng: 98.72 },
  { nama: "Medan Area", lat: 3.583, lng: 98.697 },
  { nama: "Medan Kota", lat: 3.572, lng: 98.684 },
  { nama: "Medan Maimun", lat: 3.575, lng: 98.68 },
  { nama: "Medan Polonia", lat: 3.56, lng: 98.674 },
  { nama: "Medan Baru", lat: 3.57, lng: 98.656 },
  { nama: "Medan Selayang", lat: 3.53, lng: 98.65 },
  { nama: "Medan Sunggal", lat: 3.584, lng: 98.612 },
  { nama: "Medan Helvetia", lat: 3.6141, lng: 98.6389 },
  { nama: "Medan Petisah", lat: 3.59, lng: 98.656 },
  { nama: "Medan Barat", lat: 3.5953, lng: 98.6481 },
  { nama: "Medan Timur", lat: 3.605, lng: 98.699 },
  { nama: "Medan Perjuangan", lat: 3.6, lng: 98.71 },
  { nama: "Medan Tembung", lat: 3.615, lng: 98.725 },
  { nama: "Medan Deli", lat: 3.695, lng: 98.69 },
  { nama: "Medan Labuhan", lat: 3.72, lng: 98.69 },
  { nama: "Medan Marelan", lat: 3.685, lng: 98.645 },
  { nama: "Medan Belawan", lat: 3.78, lng: 98.69 },
];

export const MEDAN_CENTER = [3.5952, 98.6722];
const B = { minLat: 3.45, maxLat: 3.85, minLng: 98.55, maxLng: 98.8 };

export function inMedan(lat, lng) {
  return lat >= B.minLat && lat <= B.maxLat && lng >= B.minLng && lng <= B.maxLng;
}
