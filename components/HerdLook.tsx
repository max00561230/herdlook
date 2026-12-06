"use client";

import { AppProvider, useApp } from "./AppContext";
import Shell from "./Shell";
import DashboardView from "./DashboardView";
import HerdView from "./HerdView";
import LookupView from "./LookupView";
import PhotoGuideView from "./PhotoGuideView";
import RecordsView from "./RecordsView";
import DocumentsView from "./DocumentsView";
import LocationsView from "./LocationsView";
import ProfileView from "./ProfileView";
import InstructionsView from "./InstructionsView";
import PrivacyView from "./PrivacyView";
import ReportsView from "./ReportsView";
import SettingsView from "./SettingsView";
import AnimalModal from "./AnimalModal";
import RecordModal from "./RecordModal";
import ProfileModal from "./ProfileModal";
import RecordTypeManager from "./RecordTypeManager";
import GroupRecordModal from "./GroupRecordModal";

function AppContent() {
  const { view, setView, toast, setToast, locked, setLocked, pinInput, setPinInput, pinError, setPinError, loading, data } = useApp();

  const tryUnlock = () => {
    if (pinInput === data.security.pin) { setLocked(false); setPinInput(""); setPinError(false); }
    else setPinError(true);
  };

  // Lock screen
  if (locked && data.security?.pin) {
    return (
      <div className="lock-screen active">
        <div className="lock-card">
          <div className="brand" style={{ color: "var(--ink)", marginBottom: 14 }}>
            <div className="brand-mark" style={{ background: "#eef5ef", borderColor: "#d6e4d9" }}>🐄</div>
            <div>
              <h1 style={{ margin: 0 }}>HerdLook</h1>
              <p style={{ color: "var(--muted)", margin: "2px 0 0" }}>Locked herd records</p>
            </div>
          </div>
          <h2>Enter PIN</h2>
          <p className="muted">This lock protects access on this browser.</p>
          <div className="field">
            <label>PIN / password</label>
            <input type="password" value={pinInput} onChange={e => setPinInput(e.target.value)} onKeyDown={e => { if (e.key === "Enter") tryUnlock(); }} />
          </div>
          <button className="btn primary" style={{ width: "100%" }} onClick={tryUnlock}>Unlock HerdLook</button>
          {pinError && <p style={{ color: "var(--danger)", marginTop: 8 }}>Incorrect PIN/password.</p>}
        </div>
      </div>
    );
  }

  if (loading) return <div style={{ padding: 40, textAlign: "center" }}>Loading HerdLook...</div>;

  const viewMap: Record<string, React.ReactNode> = {
    dashboard: <DashboardView />,
    herd: <HerdView />,
    lookup: <LookupView />,
    photoGuide: <PhotoGuideView />,
    records: <RecordsView />,
    documents: <DocumentsView />,
    locations: <LocationsView />,
    profile: <ProfileView />,
    instructions: <InstructionsView />,
    privacy: <PrivacyView />,
    reports: <ReportsView />,
    settings: <SettingsView />,
  };

  return (
    <Shell view={view} setView={setView}>
      {toast && <div className="toast" onClick={() => setToast("")}>{toast}</div>}
      {viewMap[view] || <DashboardView />}
      <AnimalModal />
      <RecordModal />
      <ProfileModal />
      <RecordTypeManager />
      <GroupRecordModal />
    </Shell>
  );
}

export default function HerdLook() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
