// Minimal 8 karakter, ada huruf besar, huruf kecil, dan angka
export function isPasswordValid(password) {
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password);
}

export function getStatusClass(status) {
  if (status === "Selesai") return "status-ok";
  if (status.includes("Eskalasi")) return "status-eskalasi";
  if (status === "Sedang Ditangani") return "status-warn";
  return "status-danger";
}

export function getPinClass(status) {
  if (status === "Selesai") return "pin-ok";
  if (status === "Sedang Ditangani") return "pin-warn";
  return "pin-danger";
}