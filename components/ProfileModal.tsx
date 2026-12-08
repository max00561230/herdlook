"use client";

import { useApp } from "./AppContext";

export default function ProfileModal() {
  const {
    profileModalOpen,
    setProfileModalOpen,
    profileTab,
    setProfileTab,
    selectedAnimal,
    animalLabel,
    escapeHtml,
    data,
    openEditAnimal,
    deleteAnimal,
    openRecordModal,
    deleteRecord,
    setView,
  } = useApp();

  if (!profileModalOpen || !selectedAnimal) return null;

  const animal = selectedAnimal;
  const animalRecords = data.records.filter(r => r.animalId === animal.id);
  const inHerd = animal.inHerd !== false;

  const handleClose = () => setProfileModalOpen(false);

  const fieldRow = (label: string, value: string) => (
    <div style={{ display: "flex", gap: 8, padding: "6px 0", borderBottom: "1px solid var(--border)" }}>
      <strong style={{ minWidth: 130, color: "var(--muted)" }}>{label}</strong>
      <span>{escapeHtml(value || "—")}</span>
    </div>
  );

  return (
    <div className="modal open" onClick={e => { if (e.target === e.currentTarget) handleClose(); }}>
      <div className="modal-card">
        <div className="modal-head">
          <div>
            <h3>{escapeHtml(animalLabel(animal))}</h3>
            <p>{escapeHtml(animal.species)}{animal.breed ? ` • ${escapeHtml(animal.breed)}` : ""}</p>
          </div>
          <button className="btn" onClick={handleClose}>Close</button>
        </div>

        {/* Tab bar */}
        <div style={{ display: "flex", gap: 0, borderBottom: "2px solid var(--border)", marginBottom: 16 }}>
          {[
            { key: "overview", label: "Overview" },
            { key: "photos", label: "Photos" },
            { key: "records", label: "Records" },
          ].map(tab => (
            <button
              key={tab.key}
              className={`btn${profileTab === tab.key ? " primary" : ""}`}
              style={{ borderRadius: 0, borderBottom: profileTab === tab.key ? "2px solid var(--primary)" : "2px solid transparent", marginBottom: -2 }}
              onClick={() => setProfileTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {profileTab === "overview" && (
          <>
            {animal.photos?.[0]?.src && (
              <div style={{ marginBottom: 12, textAlign: "center" }}>
                <img src={animal.photos[0].src} alt="" style={{ maxHeight: 200, borderRadius: 12, objectFit: "cover" }} />
              </div>
            )}
            {fieldRow("Code / ID", animal.code)}
            {fieldRow("Name", animal.name)}
            {fieldRow("Species", animal.species)}
            {fieldRow("Breed", animal.breed)}
            {fieldRow("Sex", animal.sex)}
            {fieldRow("Date of Birth", animal.dob)}
            {fieldRow("Tag / RFID", animal.tag)}
            {fieldRow("Location", animal.location)}
            {fieldRow("Markings", animal.markings)}
            {fieldRow("Inventory Status", inHerd ? "Active in Herd" : "Removed from Herd")}
            {animal.herdEntryDate && fieldRow("Date Added to Herd", animal.herdEntryDate)}
            {animal.herdExitDate && fieldRow("Date Removed", animal.herdExitDate)}

            <div style={{ display: "flex", gap: 8, marginTop: 16, flexWrap: "wrap" }}>
              <button className="btn primary" onClick={() => { openEditAnimal(animal.id); handleClose(); }}>Edit Animal</button>
              <button className="btn" onClick={() => { openRecordModal(animal.id); handleClose(); }}>Add Record</button>
              {!inHerd && (
                <button className="btn" onClick={() => { setProfileModalOpen(false); setView("herd"); }}>
                  Return to Herd (from Herd page)
                </button>
              )}
            </div>
          </>
        )}

        {/* PHOTOS TAB */}
        {profileTab === "photos" && (
          <>
            {animal.photos && animal.photos.length > 0 ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 12 }}>
                {animal.photos.map(p => (
                  <div key={p.id} style={{ borderRadius: 8, overflow: "hidden" }}>
                    <img
                      src={p.src}
                      alt=""
                      style={{ width: "100%", height: 140, objectFit: "cover" }}
                    />
                    <div style={{ padding: "4px 8px", fontSize: 12, color: "var(--muted)" }}>
                      {escapeHtml(p.angle || "Reference")}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty">No photos yet. Add photos by editing this animal.</div>
            )}
            <div style={{ marginTop: 16 }}>
              <button className="btn primary" onClick={() => { openEditAnimal(animal.id); handleClose(); }}>Edit to Add Photos</button>
            </div>
          </>
        )}

        {/* RECORDS TAB */}
        {profileTab === "records" && (
          <>
            <div style={{ marginBottom: 12 }}>
              <button className="btn primary" onClick={() => { openRecordModal(animal.id); handleClose(); }}>+ Add Record</button>
            </div>
            {animalRecords.length > 0 ? (
              <div className="records">
                {animalRecords.slice().reverse().map(r => (
                  <div key={r.id} className="record">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div>
                        <strong>{escapeHtml(r.type)}</strong>
                        <small style={{ display: "block", marginTop: 2 }}>
                          {escapeHtml(r.date)}{r.followUp ? ` • Follow-up: ${escapeHtml(r.followUp)}` : ""}
                        </small>
                      </div>
                      <button className="btn danger" style={{ fontSize: 12 }} onClick={() => deleteRecord(r.id)}>Delete</button>
                    </div>
                    {r.details && <p style={{ marginTop: 4, marginBottom: 0 }}>{escapeHtml(r.details)}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty">No records for this animal yet.</div>
            )}
          </>
        )}
      </div>
    </div>
  );
}