const fs = require("fs");
const path = require("path");

const ROOT_DIR = path.resolve(__dirname, "../../");
const DATA_DIR = path.join(ROOT_DIR, "data");
const UPLOAD_DIR = path.join(ROOT_DIR, "uploads");
const LAPORAN_FILE = path.join(DATA_DIR, "laporan.json");
const USERS_FILE = path.join(DATA_DIR, "users.json");

function ensureDirectories() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

function readJson(filePath, defaultData) {
  ensureDirectories();
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(defaultData, null, 2), "utf-8");
    return defaultData;
  }
  return JSON.parse(fs.readFileSync(filePath, "utf-8"));
}

function writeJson(filePath, data) {
  ensureDirectories();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
}

module.exports = {
  UPLOAD_DIR,
  LAPORAN_FILE,
  USERS_FILE,
  ensureDirectories,
  readJson,
  writeJson
};
