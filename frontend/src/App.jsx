
import { useEffect, useState } from "react";
import AuthView from "./components/AuthView";
import UserShell from "./components/layout/UserShell";
import AdminShell from "./components/layout/AdminShell";
import Toast from "./components/Toast";
import { API_LAPORAN, authHeaders } from "./services/api";

function App() {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("paritkita_user");
      const parsed = savedUser ? JSON.parse(savedUser) : null;
      // Sesi lama tanpa token tidak valid lagi: minta login ulang
      return parsed && parsed.token ? parsed : null;
    } catch {
      return null;
    }
  });

  const [laporanList, setLaporanList] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [activeTab, setActiveTab] = useState("beranda");
  const [toastMessage, setToastMessage] = useState("");
  const [loading, setLoading] = useState(false);

  function showToast(message) {
    setToastMessage(message);

    setTimeout(() => {
      setToastMessage("");
    }, 3000);
  }

  function handleAuthSuccess(loggedInUser) {
    localStorage.setItem(
      "paritkita_user",
      JSON.stringify(loggedInUser)
    );

    setUser(loggedInUser);
    setActiveTab("beranda");
  }

  function handleLogout() {
    localStorage.removeItem("paritkita_user");
    setUser(null);
    setLaporanList([]);
    setSelectedReport(null);
    setActiveTab("beranda");
  }

  async function fetchLaporan() {
    try {
      setLoading(true);

      const response = await fetch(API_LAPORAN, { headers: authHeaders(user) });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal mengambil laporan.");
      }

      setLaporanList(Array.isArray(result.data) ? result.data : []);
    } catch (error) {
      showToast(error.message || "Gagal terhubung ke server laporan.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user) {
      fetchLaporan();
    }
  }, [user]);

  // Sesi tidak valid (token kedaluwarsa / tidak cocok): keluar otomatis agar login ulang
  useEffect(() => {
    const onExpired = () => {
      handleLogout();
      showToast("Sesi login berakhir. Silakan masuk kembali.");
    };
    window.addEventListener("paritkita:session-expired", onExpired);
    return () => window.removeEventListener("paritkita:session-expired", onExpired);
  }, []);

  function handleSelectReport(reportId) {
    const report = laporanList.find(
      (item) => item.id === reportId
    );

    if (report) {
      setSelectedReport(report);
      setActiveTab("detail");
    }
  }

  function handleReportCreated(newReport) {
    setLaporanList((previous) => [
      newReport,
      ...previous.filter((item) => item.id !== newReport.id),
    ]);

    setSelectedReport(newReport);
    setActiveTab("detail");
  }

  function handleReportUpdated(updatedReport) {
    setLaporanList((previous) =>
      previous.map((item) =>
        item.id === updatedReport.id ? updatedReport : item
      )
    );

    setSelectedReport(updatedReport);
  }

  if (!user) {
    return (
      <>
        <AuthView
          onAuthSuccess={handleAuthSuccess}
          onToast={showToast}
        />
        <Toast message={toastMessage} />
      </>
    );
  }

  return (
    <>
      {user.role === "admin" ? (
        <AdminShell
          currentUser={user}
          laporanList={laporanList}
          onLogout={handleLogout}
          onToast={showToast}
          onRefresh={fetchLaporan}
          onReportUpdated={handleReportUpdated}
        />
      ) : (
        <UserShell
          currentUser={user}
          activeTab={activeTab}
          onSwitchTab={setActiveTab}
          laporanList={laporanList}
          selectedReport={selectedReport}
          onSelectReport={handleSelectReport}
          onReportCreated={handleReportCreated}
          onReportUpdated={handleReportUpdated}
          onLogout={handleLogout}
          onToast={showToast}
        />
      )}

      {loading && (
        <div className="loading-indicator">
          Memuat data laporan...
        </div>
      )}

      <Toast message={toastMessage} />
    </>
  );
}

export default App;
