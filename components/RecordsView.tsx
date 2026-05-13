'use client';

import { useApp } from './AppContext';

export default function RecordsView() {
  const {
    data,
    recordSearch,
    setRecordSearch,
    recordTypeFilter,
    setRecordTypeFilter,
    filteredRecords,
    animalLabel,
    escapeHtml,
    openRecordModal,
    deleteRecord,
  } = useApp();

  return (
    <>
      <div className="toolbar">
        <input
          placeholder="Search records..."
          value={recordSearch}
          onChange={(e) => setRecordSearch(e.target.value)}
        />
        <select
          value={recordTypeFilter}
          onChange={(e) => setRecordTypeFilter(e.target.value)}
        >
          <option value="">All types</option>
          <option>Health</option>
          <option>Weight</option>
          <option>Breeding</option>
          <option>Movement</option>
          <option>Note</option>
          <option>Sale/Transfer</option>
        </select>
        <button className="btn primary" onClick={() => openRecordModal()}>
          + Add Record
        </button>
      </div>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Herd Records</h3>
        <div className="records">
          {filteredRecords.map((r) => {
            const a = data.animals.find((x) => x.id === r.animalId);
            return (
              <div key={r.id} className="record">
                <div className="row">
                  <div>
                    <strong>
                      {escapeHtml(r.type)} — {escapeHtml(a ? animalLabel(a) : 'Unknown')}
                    </strong>
                    <small>
                      {escapeHtml(r.date)}
                      {r.followUp ? ' • Follow-up: ' + escapeHtml(r.followUp) : ''}
                    </small>
                  </div>
                  <button className="btn danger" onClick={() => deleteRecord(r.id)}>
                    Delete
                  </button>
                </div>
                <p>{escapeHtml(r.details)}</p>
              </div>
            );
          })}
          {filteredRecords.length === 0 && <div className="empty">No records found.</div>}
        </div>
      </div>
    </>
  );
}