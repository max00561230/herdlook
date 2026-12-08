"use client";

import { useState } from "react";
import { useApp } from "./AppContext";
import { csvDownload } from "@/lib/db";
import { lookupRecords, recordCategories, recordCategoryName, normalizeRecordEventDate } from "@/lib/recordLookup";

export default function ReportsView() {
  const {
    data,
    setSelectedAnimalId,
    setProfileTab,
    setProfileModalOpen,
    animalLabel,
    escapeHtml,
  } = useApp();
  const [weaningFrom, setWeaningFrom] = useState("2026-11-21");
  const [weaningTo, setWeaningTo] = useState("2026-11-21");
  const [inventoryFrom, setInventoryFrom] = useState("");
  const [inventoryTo, setInventoryTo] = useState("");

  const weaningCategory = recordCategories(data.records, data.recordCategories || [])
    .find(category => category.id === "weaning");
  const weaningError = weaningFrom && weaningTo && weaningFrom > weaningTo
    ? "The From date cannot be later than the To date."
    : "";
  const weaningResults = weaningError
    ? []
    : lookupRecords(data.animals, data.records, weaningCategory?.id || "weaning", weaningFrom, weaningTo);
  const weaningRecordCount = weaningResults.reduce((count, result) => count + result.records.length, 0);

  // Inventory records for reports
  const addedToHerdRecords = data.records.filter(r => {
    const t = (r.type || "").toLowerCase();
    return t === "added to herd" || r.categoryId === "added-to-herd";
  });
  const removedFromHerdRecords = data.records.filter(r => {
    const t = (r.type || "").toLowerCase();
    return t === "removed from herd" || r.categoryId === "removed-from-herd";
  });

  // Filter by date range if specified
  const filterByDate = (records: typeof data.records, from: string, to: string) => {
    return records.filter(r => {
      const date = normalizeRecordEventDate(r);
      if (from && (!date || date < from)) return false;
      if (to && (!date || date > to)) return false;
      return true;
    });
  };

  const inventoryError = inventoryFrom && inventoryTo && inventoryFrom > inventoryTo
    ? "The From date cannot be later than the To date."
    : "";

  const filteredAdded = inventoryError ? [] : filterByDate(addedToHerdRecords, inventoryFrom, inventoryTo);
  const filteredRemoved = inventoryError ? [] : filterByDate(removedFromHerdRecords, inventoryFrom, inventoryTo);

  // Categorize removals by reason
  const removalsByReason = filteredRemoved.reduce((acc, r) => {
    const reason = r.reason || (r.details || "").match(/^Reason:\s*(.+?)(;|$)/)?.[1] || "Unknown";
    acc[reason] = (acc[reason] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const activeCount = data.animals.filter(a => a.inHerd !== false).length;
  const removedCount = data.animals.filter(a => a.inHerd === false).length;

  const handleExportAnimals = () => {
    const header = ["ID", "Code", "Name", "Species", "Breed", "Sex", "DOB", "Tag/RFID", "Location", "Markings", "In Herd", "Entry Date", "Exit Date", "Created"];
    const rows = data.animals.map(a => [
      a.id, a.code, a.name, a.species, a.breed, a.sex, a.dob, a.tag, a.location, a.markings,
      a.inHerd === false ? "No" : "Yes",
      a.herdEntryDate || "", a.herdExitDate || "",
      a.createdAt,
    ]);
    csvDownload("herdlook-animals.csv", [header, ...rows]);
  };

  const handleExportRecords = () => {
    const header = ["Record ID", "Animal ID", "Animal Name", "Type", "Date", "Reason", "Custom Reason", "Notes", "Follow-Up", "Details", "Created"];
    const rows = data.records.map(r => {
      const animal = data.animals.find(a => a.id === r.animalId);
      return [r.id, r.animalId, animal ? `${animal.code} — ${animal.name}` : "Unknown", r.type, r.date, r.reason || "", r.customReason || "", r.inventoryNotes || "", r.followUp, r.details, r.createdAt];
    });
    csvDownload("herdlook-records.csv", [header, ...rows]);
  };

  const handleExportInventory = () => {
    const header = ["Event", "Animal ID", "Animal Name", "Date", "Reason", "Custom Reason", "Notes", "Details"];
    const addedRows = filteredAdded.map(r => {
      const animal = data.animals.find(a => a.id === r.animalId);
      return ["Added to Herd", r.animalId, animal ? `${animal.code} — ${animal.name}` : "Unknown", r.date, r.reason || "", r.customReason || "", r.inventoryNotes || "", r.details];
    });
    const removedRows = filteredRemoved.map(r => {
      const animal = data.animals.find(a => a.id === r.animalId);
      return ["Removed from Herd", r.animalId, animal ? `${animal.code} — ${animal.name}` : "Unknown", r.date, r.reason || "", r.customReason || "", r.inventoryNotes || "", r.details];
    });
    csvDownload("herdlook-inventory.csv", [header, ...addedRows, ...removedRows]);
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

      {/* Inventory Report */}
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Inventory Report</h3>
        <p className="muted">
          Track animals added to and removed from the active herd. Filter by date range to see inventory changes over time.
        </p>
        <div className="grid two">
          <div className="field">
            <label htmlFor="inventory-from">From</label>
            <input id="inventory-from" type="date" value={inventoryFrom} onChange={e => setInventoryFrom(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="inventory-to">To</label>
            <input id="inventory-to" type="date" value={inventoryTo} onChange={e => setInventoryTo(e.target.value)} />
          </div>
        </div>
        {inventoryError && <div className="notice" role="alert">{inventoryError}</div>}
        {!inventoryError && (
          <>
            <div className="grid cards" style={{ marginTop: 12 }}>
              <div className="card stat">
                <small>Active Animals</small>
                <strong>{activeCount}</strong>
              </div>
              <div className="card stat">
                <small>Removed Animals</small>
                <strong>{removedCount}</strong>
              </div>
              <div className="card stat">
                <small>Added (in range)</small>
                <strong>{filteredAdded.length}</strong>
              </div>
              <div className="card stat">
                <small>Removed (in range)</small>
                <strong>{filteredRemoved.length}</strong>
              </div>
            </div>

            {Object.keys(removalsByReason).length > 0 && (
              <div style={{ marginTop: 12 }}>
                <strong>Removals by Reason:</strong>
                <ul style={{ margin: "4px 0", paddingLeft: 20 }}>
                  {Object.entries(removalsByReason).map(([reason, count]) => (
                    <li key={reason}>{escapeHtml(reason)}: {count}</li>
                  ))}
                </ul>
              </div>
            )}

            <div style={{ marginTop: 12 }}>
              <strong>Animals Added ({filteredAdded.length})</strong>
              <div className="records" style={{ marginTop: 4 }}>
                {filteredAdded.slice().reverse().map(r => {
                  const animal = data.animals.find(a => a.id === r.animalId);
                  return (
                    <div key={r.id} className="record">
                      <strong>{animal ? escapeHtml(animalLabel(animal)) : "Unknown"}</strong>
                      <small>{escapeHtml(r.date)} • Reason: {escapeHtml(r.reason || r.details || "Not specified")}</small>
                    </div>
                  );
                })}
                {filteredAdded.length === 0 && <div className="empty">No additions in this date range.</div>}
              </div>
            </div>

            <div style={{ marginTop: 12 }}>
              <strong>Animals Removed ({filteredRemoved.length})</strong>
              <div className="records" style={{ marginTop: 4 }}>
                {filteredRemoved.slice().reverse().map(r => {
                  const animal = data.animals.find(a => a.id === r.animalId);
                  return (
                    <div key={r.id} className="record">
                      <strong>{animal ? escapeHtml(animalLabel(animal)) : "Unknown"}</strong>
                      <small>{escapeHtml(r.date)} • Reason: {escapeHtml(r.reason || r.details || "Not specified")}</small>
                    </div>
                  );
                })}
                {filteredRemoved.length === 0 && <div className="empty">No removals in this date range.</div>}
              </div>
            </div>

            <div style={{ marginTop: 12 }}>
              <button className="btn primary" onClick={handleExportInventory}>
                Export Inventory CSV
              </button>
            </div>
          </>
        )}
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Export Animal Data (CSV)</h3>
        <p className="muted">
          Download a spreadsheet of all your animal profiles, including inventory status. Opens in Excel, Google Sheets, or any
          CSV-compatible application.
        </p>
        <div className="grid two">
          <div>
            <p><strong>{data.animals.length}</strong> animal{data.animals.length !== 1 ? "s" : ""} total ({activeCount} active, {removedCount} removed)</p>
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
          Download all health, weight, breeding, movement, inventory, and other records. Each row includes the
          associated animal name and structured reason where available.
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
