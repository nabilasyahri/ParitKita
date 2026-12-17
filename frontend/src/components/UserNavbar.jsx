import React, { useEffect, useRef } from "react";

const TABS = [
  { id: "beranda", label: "Beranda & Peta" },
  { id: "lapor", label: "Buat Laporan" },
  { id: "detail", label: "Detail Laporan" },
  { id: "riwayat", label: "Riwayat" },
];

export default function UserNavbar({ activeTab, onSwitchTab, userName, onLogout }) {
  const navRef = useRef(null);
  const gliderRef = useRef(null);

  const syncGlider = () => {
    const activeBtn = navRef.current?.querySelector(".nav-btn.active");
    const glider = gliderRef.current;
    if (!activeBtn || !glider) return;
    glider.style.width = `${activeBtn.offsetWidth}px`;
    glider.style.transform = `translateX(${activeBtn.offsetLeft - 5}px)`;
  };

  useEffect(() => {
    syncGlider();
    window.addEventListener("resize", syncGlider);
    return () => window.removeEventListener("resize", syncGlider);
  }, [activeTab, userName]);

  return (
    <header className="topbar">
      <div className="container topbar-inner">
        <a
          href="#beranda"
          className="brand"
          onClick={(e) => {
            e.preventDefault();
            onSwitchTab("beranda");
          }}
        >
          <div className="brand-logo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M12 2L3 6v6c0 5.5 3.8 10.7 9 12 5.2-1.3 9-6.5 9-12V6l-9-4z" />
              <path d="M8 13c1.5-2 3-2 4.5 0s3 2 4.5 0" strokeLinecap="round" />
            </svg>
          </div>
          <div className="brand-text">
            <strong>ParitKita</strong>
            <span>Kota Medan</span>
          </div>
        </a>

        <nav className="nav-links" aria-label="Navigasi Utama Warga" ref={navRef}>
          <span className="nav-glider" ref={gliderRef} />
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`nav-btn ${activeTab === t.id ? "active" : ""}`}
              onClick={() => onSwitchTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="topbar-actions">
          <div className="user-badge-pill">
            <strong>{userName || "Warga"}</strong>
          </div>
          <button type="button" className="btn btn-danger btn-sm" onClick={onLogout}>
            Keluar
          </button>
        </div>
      </div>
    </header>
  );
}