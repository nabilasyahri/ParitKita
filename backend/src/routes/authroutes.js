const express = require("express");
const router = express.Router();
const authService = require("../services/authservice");

function send(res, err) {
  res.status(err.statusCode || 500).json({ success: false, message: err.message });
}

router.post("/register", async (req, res) => {
  try {
    const user = await authService.registerUser(req.body);
    res.status(201).json({
      success: true,
      message: `Pendaftaran berhasil! Selamat datang di ParitKita, ${user.nama}.`,
      user
    });
  } catch (err) {
    send(res, err);
  }
});

router.post("/login", async (req, res) => {
  try {
    const user = await authService.loginUser(req.body);
    res.json({ success: true, message: `Selamat datang, ${user.nama}!`, user });
  } catch (err) {
    send(res, err);
  }
});

router.post("/reset-password", async (req, res) => {
  try {
    const result = await authService.resetPassword(req.body);
    res.json({
      success: true,
      message: `Password untuk ${result.email} berhasil diperbarui! Silakan masuk.`
    });
  } catch (err) {
    send(res, err);
  }
});

module.exports = router;
