"use client";

import { useApp } from "./AppContext";
import { APP_VERSION } from "@/lib/version";

export default function SettingsView() {
  const {
    seedDemo,
    clearData,
    newPin, setNewPin,
    confirmPin, setConfirmPin,
    savePin,
    data,
    recoverySources,
    recoverLegacyHerd,
  } = useApp();
  return (
    <>
      <div className="card notice">
          <h3 style={{ marginTop: 0 }}>Legacy Herd Recovery (read-only discovery)</h3>
          <p>HerdLook checks older local storage without changing it. Recovery is offered only when the current herd is empty.</p>
          <p><strong>Current data:</strong> {data.animals.length} animals, {data.records.length} records, {data.animals.reduce((n, a) => n + (a.photos?.length || 0), 0)} photos</p>
          {recoverySources.map(source => (
            <p key={source.source}>
              <strong>{source.source}</strong>: {source.counts.animals} animals, {source.counts.records} records, {source.counts.photos} photos — {source.counts.animals || source.counts.records ? "Recovery available" : "No herd data found"}
            </p>
          ))}
          {recoverySources.some(source => source.counts.animals || source.counts.records) && !data.animals.length && !data.records.length && (
            <button className="btn primary" onClick={recoverLegacyHerd}>Recover Legacy Herd</button>
          )}
          {data.animals.length || data.records.length ? <p><strong>Automatic legacy recovery is disabled because current herd data exists.</strong></p> : null}
      </div>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Demo Data</h3>
        <p className="muted">
          Load sample animals and records to explore HerdLook. This adds demo data to your existing
          herd — it does not replace current data.
        </p>
        <button className="btn" onClick={seedDemo}>
          Seed Demo Data
        </button>
      </div>

      <div className="card">
        <h3>Clear All Data</h3>
        <p className="muted">
          Permanently erase all animals, records, documents, photos, and profile information from this
          device. This cannot be undone.
        </p>
        <button className="btn danger" onClick={clearData}>
          Clear All Data
        </button>
      </div>

      <div className="card">
        <h3>PIN Lock</h3>
        <p className="muted">
          Set a PIN or password to protect access to HerdLook on this device. You&apos;ll be asked for it
          each time you open the app. Leave both fields blank to remove an existing PIN.
        </p>
        {data.security?.pin && (
          <div className="notice">
            <strong>PIN lock is active.</strong> Enter the current PIN to unlock the app, or set a new
            one below to change it.
          </div>
        )}
        <div className="grid two">
          <div className="field">
            <label>New PIN / Password</label>
            <input
              type="password"
              value={newPin}
              onChange={e => setNewPin(e.target.value)}
              placeholder="At least 4 characters"
            />
          </div>
          <div className="field">
            <label>Confirm PIN / Password</label>
            <input
              type="password"
              value={confirmPin}
              onChange={e => setConfirmPin(e.target.value)}
              placeholder="Re-enter to confirm"
            />
          </div>
        </div>
        <button className="btn primary" onClick={savePin}>
          Save PIN
        </button>
      </div>

      <div className="card">
        <h3>About HerdLook</h3>
        <div className="grid two">
          <div><small className="muted">Version</small><p>{APP_VERSION}</p></div>
          <div><small className="muted">Storage</small><p>IndexedDB (local only)</p></div>
          <div><small className="muted">Animals</small><p>{data.animals.length}</p></div>
          <div><small className="muted">Records</small><p>{data.records.length}</p></div>
        </div>
        <p className="muted" style={{ marginTop: 12 }}>
          HerdLook is camera-assisted animal recognition and herd management software. Data is stored
          only on this device. No cloud sync, no accounts, no tracking.
        </p>
      </div>
    </>
  );
}
