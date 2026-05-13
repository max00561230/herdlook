'use client';

import { useApp } from './AppContext';

export default function DocumentsView() {
  const {
    data,
    documentTitle,
    setDocumentTitle,
    documentType,
    setDocumentType,
    documentAnimalId,
    setDocumentAnimalId,
    documentNotes,
    setDocumentNotes,
    docFileRef,
    saveDocument,
    deleteDocument,
    animalLabel,
    escapeHtml,
  } = useApp();

  return (
    <div className="grid two">
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Add Document</h3>
        <p className="muted">
          Store copies of vet papers, bills of sale, registration papers, test results, receipts,
          or pasture documents.
        </p>
        <div className="field">
          <label>Document title *</label>
          <input
            value={documentTitle}
            onChange={(e) => setDocumentTitle(e.target.value)}
            placeholder="Vaccine receipt, Coggins test, bill of sale"
          />
        </div>
        <div className="field">
          <label>Document type</label>
          <select value={documentType} onChange={(e) => setDocumentType(e.target.value)}>
            <option>Vet / Health</option>
            <option>Registration</option>
            <option>Bill of Sale</option>
            <option>Receipt</option>
            <option>Lab / Test Result</option>
            <option>Pasture / Land</option>
            <option>Other</option>
          </select>
        </div>
        <div className="field">
          <label>Attach to animal</label>
          <select value={documentAnimalId} onChange={(e) => setDocumentAnimalId(e.target.value)}>
            <option value="">— None —</option>
            {data.animals.map((a) => (
              <option key={a.id} value={a.id}>
                {animalLabel(a)}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Upload file *</label>
          <input ref={docFileRef} type="file" />
        </div>
        <div className="field">
          <label>Notes</label>
          <textarea
            value={documentNotes}
            onChange={(e) => setDocumentNotes(e.target.value)}
            rows={3}
            placeholder="Optional notes about this document"
          />
        </div>
        <button className="btn primary" onClick={saveDocument}>
          Save Document
        </button>
      </div>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Saved Documents</h3>
        <div className="records">
          {data.documents
            .slice()
            .reverse()
            .map((d) => {
              const a = data.animals.find((x) => x.id === d.animalId);
              return (
                <div key={d.id} className="record">
                  <div className="row">
                    <div>
                      <strong>{escapeHtml(d.title)}</strong>
                      <small>
                        {escapeHtml(d.type)}
                        {a ? ' — ' + escapeHtml(animalLabel(a)) : ''} • {escapeHtml(d.fileName)}
                      </small>
                    </div>
                    <button className="btn danger" onClick={() => deleteDocument(d.id)}>
                      Delete
                    </button>
                  </div>
                  {d.notes && <p>{escapeHtml(d.notes)}</p>}
                </div>
              );
            })}
          {data.documents.length === 0 && <div className="empty">No documents saved yet.</div>}
        </div>
      </div>
    </div>
  );
}