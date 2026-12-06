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
    openEditRecord,
    openGroupRecordModal,
    deleteRecord,
    recordTypeCategories,
    setRecordTypeManagerOpen,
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
          {recordTypeCategories.map(category => (
            <option key={category.id} value={category.id}>{category.id === "weaning" ? "Weaned" : category.name}</option>
          ))}
        </select>
        <button className="btn" onClick={() => setRecordTypeManagerOpen(true)}>Manage Record Types</button>
        <button className="btn primary" onClick={() => openRecordModal()}>
          + Add Record
        </button>
        <button className="btn" onClick={openGroupRecordModal}>Group Record</button>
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
                  <span className="record-actions">
                    <button className="btn" onClick={() => openEditRecord(r.id)}>Edit</button>
                    <button className="btn danger" onClick={() => deleteRecord(r.id)}>Delete</button>
                  </span>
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
