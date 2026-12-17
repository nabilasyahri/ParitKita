
import React, { useState } from "react";
import AdminWorkspace from "../AdminWorkspace";

export default function AdminShell({
  currentUser,
  laporanList,
  onLogout,
  onToast,
  onRefresh,
  onReportUpdated,
}) {
  const [selectedReportId, setSelectedReportId] = useState(null);

  return (
    <AdminWorkspace
      currentUser={currentUser}
      laporanList={laporanList}
      selectedReportId={selectedReportId}
      onSelectReportId={setSelectedReportId}
      onRefresh={onRefresh}
      onReportUpdated={onReportUpdated}
      onLogout={onLogout}
      onToast={onToast}
    />
  );
}
