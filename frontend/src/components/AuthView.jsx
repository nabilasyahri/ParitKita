import React, { useState } from "react";
import { API_AUTH } from "../services/api";
import { isPasswordValid } from "../utils/validators";

const PASSWORD_HINT_DEFAULT =
  "Wajib minimal 8 karakter, terdiri dari huruf besar, huruf kecil, dan angka.";

export default function AuthView({ onAuthSuccess, onToast }) {
  const [view, setView] = useState("login"); // "login" | "register" | "forgot"

  // Login state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register state
  const [regNama, setRegNama] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");

  // Forgot password state
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotNama, setForgotNama] = useState("");
  const [forgotNewPassword, setForgotNewPassword] = useState("");

  const renderPwHint = (value) => {
    if (!value) {
      return <small style={{ display: "block", marginTop: "5px", fontSize: "0.76rem", color: "#4a6282" }}>{PASSWORD_HINT_DEFAULT}</small>;
    }
    if (isPasswordValid(value)) {
      return <small style={{ display: "block", marginTop: "5px", fontSize: "0.76rem", color: "#15803d" }}>✓.</small>;
    }
    return <small style={{ display: "block", marginTop: "5px", fontSize: "0.76rem", color: "#b91c1c" }}>Belum memenuhi kriteria.</small>;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_AUTH}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      });
      const json = await res.json();
      if (!json.success) {
        onToast(json.message);
        return;
      }
      onToast(json.message);
      onAuthSuccess(json.user);
    } catch {
      onToast("Gagal terhubung ke server backend. Pastikan backend berjalan dan VITE_API_URL benar.");
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!isPasswordValid(regPassword)) {
      onToast("Password minimal 8 karakter dan wajib ada huruf besar, huruf kecil, serta angka.");
      return;
    }
    try {
      const res = await fetch(`${API_AUTH}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama: regNama.trim(), email: regEmail.trim(), password: regPassword }),
      });
      const json = await res.json();
      if (!json.success) {
        onToast(json.message);
        return;
      }
      onToast(json.message);
      onAuthSuccess(json.user);
    } catch {
      onToast("Gagal mendaftarkan akun ke server.");
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    if (!isPasswordValid(forgotNewPassword)) {
      onToast("Password baru minimal 8 karakter dan wajib ada huruf besar, huruf kecil, serta angka.");
      return;
    }
    try {
      const res = await fetch(`${API_AUTH}/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail.trim(), nama: forgotNama.trim(), newPassword: forgotNewPassword }),
      });
      const json = await res.json();
      if (!json.success) {
        onToast(json.message);
        return;
      }
      onToast(json.message);
      setLoginEmail(forgotEmail.trim());
      setForgotEmail("");
      setForgotNama("");
      setForgotNewPassword("");
      setView("login");
    } catch {
      onToast("Gagal mengatur ulang password.");
    }
  };

  return (
    <section id="auth-screen" className="auth-screen">
      <div className="auth-card">
        <form id="login-form" className={`auth-form ${view === "login" ? "active" : ""}`} onSubmit={handleLogin}>
          <div className="auth-header">
            <div className="brand-logo auth-logo">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M12 2L3 6v6c0 5.5 3.8 10.7 9 12 5.2-1.3 9-6.5 9-12V6l-9-4z" />
              </svg>
            </div>
            <h1>ParitKita</h1>
            <span className="sub">Kota Medan</span>
            <h2>Masuk ke Portal Layanan</h2>
            <p className="auth-desc">Silakan masuk menggunakan email dan password Anda untuk mengakses layanan drainase.</p>
          </div>

          <div className="auth-field">
            <label htmlFor="login-email">Alamat Email</label>
            <input
              type="email"
              id="login-email"
              placeholder="nama@email.com"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="login-password">Password</label>
            <input
              type="password"
              id="login-password"
              placeholder="Masukkan password Anda"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              required
            />
          </div>

          <div className="auth-row-between">
            <button type="button" className="link-btn" onClick={() => setView("forgot")}>
              Lupa password?
            </button>
          </div>

          <button type="submit" className="btn btn-primary btn-full">Masuk</button>

          <p className="auth-switch">
            Belum punya akun?{" "}
            <button type="button" className="link-btn" onClick={() => setView("register")}>
              Daftar sekarang
            </button>
          </p>
        </form>

        <form id="register-form" className={`auth-form ${view === "register" ? "active" : ""}`} onSubmit={handleRegister}>
          <div className="auth-header">
            <div className="brand-logo auth-logo">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M12 2L3 6v6c0 5.5 3.8 10.7 9 12 5.2-1.3 9-6.5 9-12V6l-9-4z" />
              </svg>
            </div>
            <h1>ParitKita</h1>
            <span className="sub">Kota Medan</span>
            <h2>Daftar Akun Baru</h2>
            <p className="auth-desc">Buat akun warga untuk melaporkan dan memantau kondisi drainase di sekitar Anda.</p>
          </div>

          <div className="auth-field">
            <label htmlFor="reg-nama">Nama Lengkap</label>
            <input
              type="text"
              id="reg-nama"
              placeholder="Masukkan nama lengkap Anda"
              value={regNama}
              onChange={(e) => setRegNama(e.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="reg-email">Alamat Email</label>
            <input
              type="email"
              id="reg-email"
              placeholder="nama@email.com"
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="reg-password">Password</label>
            <input
              type="password"
              id="reg-password"
              placeholder="Minimal 8 karakter"
              value={regPassword}
              onChange={(e) => setRegPassword(e.target.value)}
              required
            />
            {renderPwHint(regPassword)}
          </div>

          <button type="submit" className="btn btn-primary btn-full" style={{ marginTop: "8px" }}>
            Daftar
          </button>

          <p className="auth-switch">
            Sudah punya akun?{" "}
            <button type="button" className="link-btn" onClick={() => setView("login")}>
              Masuk
            </button>
          </p>
        </form>

        <form id="forgot-form" className={`auth-form ${view === "forgot" ? "active" : ""}`} onSubmit={handleForgot}>
          <div className="auth-header">
            <div className="brand-logo auth-logo">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M12 2L3 6v6c0 5.5 3.8 10.7 9 12 5.2-1.3 9-6.5 9-12V6l-9-4z" />
              </svg>
            </div>
            <h1>ParitKita</h1>
            <span className="sub">Kota Medan</span>
            <h2>Atur Ulang Password</h2>
            <p className="auth-desc">Masukkan email dan nama lengkap yang terdaftar untuk membuat password baru.</p>
          </div>

          <div className="auth-field">
            <label htmlFor="forgot-email">Email Terdaftar</label>
            <input
              type="email"
              id="forgot-email"
              placeholder="nama@email.com"
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="forgot-nama">Nama Lengkap Terdaftar</label>
            <input
              type="text"
              id="forgot-nama"
              placeholder="Sesuai nama saat mendaftar"
              value={forgotNama}
              onChange={(e) => setForgotNama(e.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="forgot-new-password">Password Baru</label>
            <input
              type="password"
              id="forgot-new-password"
              placeholder="Minimal 8 karakter"
              value={forgotNewPassword}
              onChange={(e) => setForgotNewPassword(e.target.value)}
              required
            />
            {renderPwHint(forgotNewPassword)}
          </div>

          <button type="submit" className="btn btn-primary btn-full">Simpan Password Baru</button>

          <p className="auth-switch">
            Ingat password Anda?{" "}
            <button type="button" className="link-btn" onClick={() => setView("login")}>
              Kembali ke Masuk
            </button>
          </p>
        </form>
      </div>
    </section>
  );
}