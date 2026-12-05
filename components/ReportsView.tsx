"use client";

import { useState } from "react";
import { useApp } from "./AppContext";
import { csvDownload } from "@/lib/db";
import { lookupRecords, recordCategories, recordCategoryName } from "@/lib/recordLookup";

export default function ReportsView() {
  const {
    data,
    setSelectedAnimalId,
    setProfileTab,
    setProfileModalOpen,
  } = useApp();
  const [weaningFrom, setWeaningFrom] = useState("2026-11-21");
  const [weaningTo, setWeaningTo] = useState("2026-11-21");

  const weaningCategory = recordCategories(data.records, data.recordCategories || [])
    .find(category => category.name.trim().toLowerCase() === "weaned")
    || recordCategories(data.records, data.recordCategories || [])
      .find(category => category.name.trim().toLowerCase() === "weaning");
  const weaningError = weaningFrom && weaningTo && weaningFrom > weaningTo
    ? "The From date cannot be later than the To date."
    : "";
  const weaningResults = weaningError
    ? []
    : lookupRecords(data.animals, data.records, weaningCategory?.id || "weaning", weaningFrom, weaningTo);
  const weaningRecordCount = weaningResults.reduce((count, result) => count + result.records.length, 0);

  const handleExportAnimals = () => {
    const header = ["ID", "Code", "Name", "Species", "Breed", "Sex", "DOB", "Tag/RFID", "Location", "Markings", "Created"];
    const rows = data.animals.map(a => [
      a.id, a.code, a.name, a.species, a.breed, a.sex, a.dob, a.tag, a.location, a.markings, a.createdAt,
    ]);
    csvDownload("herdlook-animals.csv", [header, ...rows]);
  };

  const handleExportRecords = () => {
    const header = ["Record ID", "Animal ID", "Animal Name", "Type", "Date", "Follow-Up", "Details", "Created"];
    const rows = data.records.map(r => {
      const animal = data.animals.find(a => a.id === r.animalId);
      return [r.id, r.animalId, animal ? `${animal.code} — ${animal.name}` : "Unknown", r.type, r.date, r.followUp, r.details, r.createdAt];
    });
    csvDownload("herdlook-records.csv", [header, ...rows]);
  };

  const handlePrintHerdReport = () => {
    window.print();
  };

  return (
    <>
      <div className="card" data-testid="weaning-report">
        <h3 style={{ marginTop: 0 }}>Weaning Report</h3>
        <p className="muted">
          Review structured Weaning records by inclusive local date. Each animal appears once even
          when more than one matching record exists.
        </p>
        <div className="grid two">
          <div className="field">
            <label htmlFor="weaning-report-from">From</label>
            <input id="weaning-report-from" type="date" value={weaningFrom} onChange={e => setWeaningFrom(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="weaning-report-to">To</label>
            <input id="weaning-report-to" type="date" value={weaningTo} onChange={e => setWeaningTo(e.target.value)} />
          </div>
        </div>
        {weaningError && <div className="notice" role="alert">{weaningError}</div>}
        {!weaningError && (
          <>
            <div className="row lookup-summary" aria-live="polite">
              <strong>Animals Found: {weaningResults.length}</strong>
              <span className="muted">Matching Records: {weaningRecordCount}</span>
            </div>
            <div className="record-lookup-results">
              {weaningResults.map(result => (
                <button
                  key={result.animal.id}
                  className="record lookup-result"
                  onClick={() => {
                    setSelectedAnimalId(result.animal.id);
                    setProfileTab("overview");
                    setProfileModalOpen(true);
                  }}
                >
                  <span><strong>{result.animal.code || result.animal.name || "Unnamed animal"}</strong></span>
                  <span className="lookup-record-detail">
                    <strong>{recordCategoryName(result.records[0])}</strong>
                    <small>{result.records.length} matching record{result.records.length === 1 ? "" : "s"}</small>
                  </span>
                </button>
              ))}
              {weaningResults.length === 0 && <div className="empty">No structured Weaning records found for this date range.</div>}
            </div>
          </>
        )}
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Export Animal Data (CSV)</h3>
        <p className="muted">
          Download a spreadsheet of all your animal profiles. Opens in Excel, Google Sheets, or any
          CSV-compatible application.
        </p>
        <div className="grid two">
          <div>
            <p><strong>{data.animals.length}</strong> animal{data.animals.length !== 1 ? "s" : ""} in herd</p>
          </div>
          <div>
            <button className="btn primary" onClick={handleExportAnimals}>
              Export Animals CSV
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Export Records (CSV)</h3>
        <p className="muted">
          Download all health, weight, breeding, movement, and other records. Each row includes the
          associated animal name.
        </p>
        <div className="grid two">
          <div>
            <p><strong>{data.records.length}</strong> record{data.records.length !== 1 ? "s" : ""} total</p>
          </div>
          <div>
            <button className="btn primary" onClick={handleExportRecords}>
              Export Records CSV
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Print Herd Report</h3>
        <p className="muted">
          Use your browser&apos;s print dialog to generate a PDF or printed copy of the current view
          with your herd data.
        </p>
        <button className="btn" onClick={handlePrintHerdReport}>
          Print Herd Report
        </button>
      </div>
    </>
  );
}
