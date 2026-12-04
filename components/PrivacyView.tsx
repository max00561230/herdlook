"use client";

import { useApp } from "./AppContext";
import { exportBackup } from "@/lib/db";

export default function PrivacyView() {
  const { data, handleImportBackup, importFileRef } = useApp();

  return (
    <>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Local-Only Data Storage</h3>
        <p>
          HerdLook stores <strong>all data locally on this device</strong> using your browser&apos;s
          IndexedDB. Nothing is uploaded to any cloud database, server, or third-party service. Your
          animal records, photos, documents, and profile information never leave your device unless
          you explicitly export them.
        </p>
        <div className="notice">
          <strong>Important:</strong> Local-only means clearing your browser data or switching devices
          will erase your HerdLook data. Back up regularly.
        </div>
      </div>

      <div className="card">
        <h3>What Data Is Stored</h3>
        <ul style={{ margin: "8px 0", paddingLeft: 20 }}>
          <li>Animal profiles (ID, name, species, breed, markings, etc.)</li>
          <li>Reference photos (stored as data URLs on this device)</li>
          <li>Health, weight, breeding, movement, and other records</li>
          <li>Uploaded documents (vet papers, receipts, registrations, etc.)</li>
          <li>Owner/farm profile information</li>
          <li>Location/pasture data</li>
          <li>PIN lock hash (if set)</li>
        </ul>
        <p className="muted">
          No analytics, tracking, or telemetry are collected by HerdLook.
        </p>
      </div>

      <div className="card">
        <h3>Export Backup</h3>
        <p>
          Download a complete backup of all your HerdLook data as a JSON file. Store this file safely
          — it contains all your records, photos, and documents.
        </p>
        <button className="btn primary" onClick={() => exportBackup(data)}>
          Export Full Backup (.json)
        </button>
      </div>

      <div className="card">
        <h3>Import Backup</h3>
        <p>
          Restore your data from a previously exported backup file. <strong>This will replace all
          current data</strong> on this device.
        </p>
        <div className="field">
          <label>Choose backup file</label>
          <input
            ref={importFileRef}
            type="file"
            accept=".json,.herdlook,application/json,application/octet-stream"
          />
        </div>
        <button className="btn primary" onClick={handleImportBackup}>
          Import Backup
        </button>
      </div>

      <div className="card">
        <h3>Clear All Data</h3>
        <div className="notice" style={{ background: "var(--danger-bg, #fde8e8)", borderColor: "var(--danger, #c0392b)" }}>
          <strong>Warning:</strong> Clearing data will permanently erase all animals, records,
          documents, photos, and profile information stored on this device. This cannot be undone.
          Make sure you have exported a backup first.
        </div>
      </div>
    </>
  );
}
