import React, { useEffect, useRef } from "react";
import UserDashboard from "../UserDashboard";
import ReportForm from "../ReportForm";
import ReportDetail from "../ReportDetail";
import HistoryTable from "../HistoryTable";
import EducationView from "../EducationView";

const NAV_TABS = [
  { id: "beranda", label: "Beranda & Peta" },
  { id: "lapor", label: "Buat Laporan" },
  { id: "detail", label: "Detail Laporan" },
  { id: "riwayat", label: "Riwayat" },
  { id: "edukasi", label: "Edukasi" },
];

export default function UserShell({
  currentUser,
  activeTab,
  onSwitchTab,
  laporanList,
  selectedReport,
  onSelectReport,
  onReportCreated,
  onReportUpdated,
  onLogout,
  onToast,
}) {
  const navRef = useRef(null);
  const gliderRef = useRef(null);

  const moveGlider = () => {
    const activeBtn = navRef.current?.querySelector(".nav-btn.active");
    const glider = gliderRef.current;
    if (!activeBtn || !glider) return;
    glider.style.width = `${activeBtn.offsetWidth}px`;
    glider.style.transform = `translateX(${activeBtn.offsetLeft - 5}px)`;
  };

  useEffect(() => {
    moveGlider();
    window.addEventListener("resize", moveGlider);
    return () => window.removeEventListener("resize", moveGlider);
  }, [activeTab, currentUser?.nama]);

  return (
    <div id="user-shell" className="app-shell">
      <header className="topbar">
        <div className="container topbar-inner">
          <a
            href="#beranda"
            className="brand"
            data-tab="beranda"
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
            <span className="nav-glider" id="nav-glider" ref={gliderRef} />
            {NAV_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`nav-btn ${activeTab === tab.id ? "active" : ""}`}
                data-tab={tab.id}
                onClick={() => onSwitchTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="topbar-actions">
            <div className="user-badge-pill">
              <strong id="nav-user-name">{currentUser?.nama || "Warga"}</strong>
            </div>
            <button type="button" className="btn btn-danger btn-sm js-logout" onClick={onLogout}>
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="container main-content">
        {activeTab === "beranda" && (
          <UserDashboard
            laporanList={laporanList}
            onSelectReport={onSelectReport}
            onSwitchTab={onSwitchTab}
          />
        )}

        {activeTab === "lapor" && (
          <ReportForm
            currentUser={currentUser}
            onReportCreated={onReportCreated}
            onToast={onToast}
          />
        )}

        {activeTab === "detail" && (
          <ReportDetail
            report={selectedReport}
            currentUser={currentUser}
            onSwitchTab={onSwitchTab}
            onReportUpdated={onReportUpdated}
            onToast={onToast}
          />
        )}

        {activeTab === "riwayat" && (
          <HistoryTable laporanList={laporanList} onSelectReport={onSelectReport} />
        )}

        {activeTab === "edukasi" && <EducationView onSwitchTab={onSwitchTab} />}
      </main>
    </div>
  );
}