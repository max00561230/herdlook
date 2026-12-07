"use client";

import { useApp } from "./AppContext";
import { estimateBackupSize, exportBackup, formatBytes } from "@/lib/db";
import { BackupPhotoMode } from "@/lib/recovery";
import { useEffect, useState } from "react";

const PHOTO_MODES: BackupPhotoMode[] = ["original", "mobile-optimized", "compact"];

function reductionPercent(full: number | null, value: number | null): string {
  if (!full || value === null || value >= full) return "0% reduction";
  return `${Math.round((1 - value / full) * 100)}% reduction`;
}

export default function PrivacyView() {
  const { data, handleImportBackup, importFileRef } = useApp();
  const [mode, setMode] = useState<BackupPhotoMode>("mobile-optimized");
  const [estimates, setEstimates] = useState<Record<string, number | null>>({});
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  useEffect(() => {
    // estimateBackupSize is now a fast calculation (no cloning, no photo processing)
    // so it's safe to run for all modes on page load.
    let active = true;
    (async () => {
      const next: Record<string, number | null> = {};
      for (const photoMode of PHOTO_MODES) {
        next[photoMode] = await estimateBackupSize(data, photoMode);
        if (active) setEstimates({ ...next });
      }
    })();
    return () => { active = false; };
  }, [data]);
  const exportSelected = async () => {
    if (busy) return; // Prevent duplicate operations
    setBusy(true);
    setProgress("Preparing backup…");
    try {
      const result = await exportBackup(data, mode, (msg: string) => setProgress(msg));
      const stats = result.photoStats;
      const alertLines: string[] = [
        mode === "none" ? "DATA BACKUP READY" : "MOBILE BACKUP READY",
        "",
        `Filename: ${result.filename}`,
        `Date: ${new Date().toLocaleString()}`,
        `File size: ${formatBytes(result.bytes)}`,
        `Animals: ${data.animals.length}`,
        `Records: ${data.records.length}`,
        "",
        "Photograph details:",
        `  Photo references found: ${stats.totalEntries}`,
        `  Valid photo payloads: ${stats.validPayloads}`,
        `  Missing/invalid payloads: ${stats.missingPayloads}`,
      ];
      if (mode !== "none" && stats.validPayloads > 0) {
        alertLines.push(
          `  Photos optimized: ${stats.optimized}`,
          `  Photos kept as original: ${stats.fallbackToOriginal}`,
        );
      }
      alertLines.push(
        `Photo mode: ${mode}`,
        "",
        mode === "none"
          ? "Validation: PASS — data-only backup complete. Photograph image payloads are intentionally excluded. Animal and record data are fully included."
          : stats.missingPayloads === 0
            ? "Validation: PASS — all photographs included"
            : `Validation: INCOMPLETE — ${stats.missingPayloads} photograph(s) missing image data`,
      );
      if (stats.missingPayloads > 0) {
        alertLines.push("", "Missing photograph details:");
        for (const m of stats.missingDetails.slice(0, 10)) {
          alertLines.push(`  Animal ${m.animalTag} (ID: ${m.animalId}), Photo ID: ${m.photoId}`);
          alertLines.push(`    Reason: ${m.reason}`);
        }
        if (stats.missingDetails.length > 10) {
          alertLines.push(`  ...and ${stats.missingDetails.length - 10} more`);
        }
        alertLines.push("", "To recover missing photographs:");
        alertLines.push("- Use 'Recover Missing Data' with the Complete Recovery file");
        alertLines.push("  or the 6 original-quality photo batch files from iCloud Drive.");
      }
      alertLines.push(
        "",
        "The file has been sent to your browser's download.",
        "Check your Downloads folder or the download bar.",
      );
      alert(alertLines.join("\n"));
    } catch (err) {
      const errMsg = (err as Error).message || String(err);
      const isUndefined = errMsg.includes("undefined") || errMsg.includes("startsWith");
      alert([
        "BACKUP FAILED",
        "",
        `Error: ${errMsg}`,
        "",
        "No backup file was created.",
        "Your data has not been changed.",
        "",
        isUndefined
          ? "This error indicates a photograph data issue, not a memory problem."
          : "If this was a memory error, try:",
        ...(isUndefined ? [] : [
          "- Data Only backup (no photos) first",
          "- Then try a Compact or Mobile-Optimized backup",
          "- Close other browser tabs to free memory",
        ]),
      ].join("\n"));
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };
  const validPhotoCount = data.animals.reduce((n, a) => n + (a.photos?.filter(p => typeof p.src === "string" && p.src.length > 0).length || 0), 0);
  const totalPhotoEntries = data.animals.reduce((n, a) => n + (a.photos?.length || 0), 0);
  const counts = `${data.animals.length} animals, ${data.records.length} records, ${validPhotoCount} photos${totalPhotoEntries !== validPhotoCount ? ` (${totalPhotoEntries - validPhotoCount} missing image data)` : ""}`;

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
          All three portable photo backups use the same HerdLook package format and can be restored on
          desktop, iPhone, iPad, Android, or an installed PWA. {counts}.
        </p>
        <div className="field"><label>Backup type</label>
          <select value={mode} onChange={e => setMode(e.target.value as BackupPhotoMode)}>
            <option value="original">Full Backup — Original Photos</option>
            <option value="mobile-optimized">Mobile Backup — Optimized Photos</option>
            <option value="compact">Compact Backup — Smaller Photos</option>
            <option value="none">Data Only — No Photos</option>
          </select>
        </div>
        <p className="muted">{mode === "none" ? "Photos are intentionally excluded." : "All photos are included. Photo encoding and resolution may be reduced to decrease backup size."}</p>
        <ul className="muted" style={{ margin: "8px 0", paddingLeft: 20 }}>
          <li>Full Backup — Original Photos: {estimates.original == null ? "Calculating…" : formatBytes(estimates.original)}{estimates.original ? ` (${reductionPercent(estimates.original, estimates.original)})` : ""}</li>
          <li>Mobile Backup — Optimized Photos: {estimates["mobile-optimized"] == null ? "Calculating…" : formatBytes(estimates["mobile-optimized"])}{estimates["mobile-optimized"] ? ` (${reductionPercent(estimates.original ?? null, estimates["mobile-optimized"])})` : ""}</li>
          <li>Compact Backup — Smaller Photos: {estimates.compact == null ? "Calculating…" : formatBytes(estimates.compact)}{estimates.compact ? ` (${reductionPercent(estimates.original ?? null, estimates.compact)})` : ""}</li>
        </ul>
        {estimates[mode] && estimates[mode]! > 50 * 1024 * 1024 && <div className="notice">This backup may be large for a mobile device. Mobile Backup — Optimized Photos is recommended. All animals, records, and photos will still be included.</div>}
        <button className="btn primary" disabled={busy} onClick={exportSelected}>{busy ? (progress || "Preparing backup…") : "Create Selected Backup (.herdlook)"}</button>
        {busy && <p className="muted" style={{ marginTop: 8 }}>Please wait — processing photographs one at a time. This may take a minute for large herds.</p>}
      </div>

      <div className="card">
        <h3>Import Backup</h3>
        <p>
          Recover missing data from a previously exported backup file. Existing data is preserved;
          only missing animals, records, photos, documents, locations, and categories are added.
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
          Recover Missing Data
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
