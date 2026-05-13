"use client";

import { useApp } from "./AppContext";
import { csvDownload } from "@/lib/db";

export default function ReportsView() {
  const { data } = useApp();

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