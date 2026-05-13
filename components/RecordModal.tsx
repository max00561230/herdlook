"use client";

import { useApp } from "./AppContext";

export default function RecordModal() {
  const {
    recordModalOpen,
    setRecordModalOpen,
    data,
    recordAnimalId, setRecordAnimalId,
    recordType, setRecordType,
    recordDate, setRecordDate,
    recordFollowUp, setRecordFollowUp,
    recordDetails, setRecordDetails,
    saveRecord,
  } = useApp();

  if (!recordModalOpen) return null;

  return (
    <div className="modal open" onClick={e => { if (e.target === e.currentTarget) setRecordModalOpen(false); }}>
      <div className="modal-card">
        <div className="modal-head">
          <div>
            <h3>Add Record</h3>
            <p>Create a health, weight, breeding, movement, or other record</p>
          </div>
          <button className="btn" onClick={() => setRecordModalOpen(false)}>Close</button>
        </div>

        <div className="field">
          <label>Animal *</label>
          <select value={recordAnimalId} onChange={e => setRecordAnimalId(e.target.value)}>
            {data.animals.map(a => (
              <option key={a.id} value={a.id}>
                {a.code || a.name || a.id}
                {a.name && a.code ? ` — ${a.name}` : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Type *</label>
          <select value={recordType} onChange={e => setRecordType(e.target.value)}>
            <option>Health</option>
            <option>Weight</option>
            <option>Breeding</option>
            <option>Movement</option>
            <option>Note</option>
            <option>Sale</option>
            <option>Transfer</option>
          </select>
        </div>

        <div className="field">
          <label>Date *</label>
          <input type="date" value={recordDate} onChange={e => setRecordDate(e.target.value)} />
        </div>

        <div className="field">
          <label>Follow-up Date</label>
          <input type="date" value={recordFollowUp} onChange={e => setRecordFollowUp(e.target.value)} />
        </div>

        <div className="field">
          <label>Details</label>
          <textarea
            value={recordDetails}
            onChange={e => setRecordDetails(e.target.value)}
            placeholder="Describe what happened, observations, treatment given..."
            rows={5}
          />
        </div>

        <div style={{ marginTop: 16 }}>
          <button className="btn primary" onClick={saveRecord}>
            Save Record
          </button>
        </div>
      </div>
    </div>
  );
}