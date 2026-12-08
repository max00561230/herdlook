'use client';

import { useState } from 'react';
import { useApp } from './AppContext';
import { normalizeRecordEventDate, recordCategoryName } from '@/lib/recordLookup';

export default function HerdView() {
  const {
    herdSearch,
    setHerdSearch,
    speciesFilter,
    setSpeciesFilter,
    filteredAnimals,
    primaryPhoto,
    animalLabel,
    escapeHtml,
    setSelectedAnimalId,
    setProfileTab,
    setProfileModalOpen,
    resetAnimalForm,
    setAnimalModalOpen,
    openEditAnimal,
    openRecordModal,
    quickLookupMode,
    setQuickLookupMode,
    recordLookupCategory,
    setRecordLookupCategory,
    recordLookupFrom,
    setRecordLookupFrom,
    recordLookupTo,
    setRecordLookupTo,
    recordLookupResults,
    recordLookupCategories,
    recordLookupError,
    clearRecordLookup,
    data,
    inventoryFilter,
    setInventoryFilter,
    removeFromHerd,
    returnToHerd,
    removeReason, setRemoveReason,
    removeCustomReason, setRemoveCustomReason,
    removeDate, setRemoveDate,
    removeNotes, setRemoveNotes,
    returnDate, setReturnDate,
    returnReason, setReturnReason,
    returnCustomReason, setReturnCustomReason,
    returnNotes, setReturnNotes,
    ambiguousInventory,
  } = useApp();

  const [removeModalAnimal, setRemoveModalAnimal] = useState<string | null>(null);
  const [returnModalAnimal, setReturnModalAnimal] = useState<string | null>(null);

  return (
    <>
      <div className="card quick-lookup-card">
        <div className="row">
          <div>
            <h3 style={{ margin: 0 }}>Quick Lookup</h3>
            <p className="muted" style={{ marginBottom: 0 }}>Find animals by their profile or attached records.</p>
          </div>
          <div className="lookup-mode" role="group" aria-label="Quick Lookup type">
            <button className={quickLookupMode === 'animal' ? 'btn primary' : 'btn'} onClick={() => setQuickLookupMode('animal')}>Animal</button>
            <button className={quickLookupMode === 'record' ? 'btn primary' : 'btn'} onClick={() => setQuickLookupMode('record')}>Record</button>
          </div>
        </div>
      </div>
      {quickLookupMode === 'record' ? (
        <div className="card">
          <div className="grid three lookup-filters">
            <div className="field">
              <label htmlFor="record-lookup-category">Record Type / Category</label>
              <select id="record-lookup-category" value={recordLookupCategory} onChange={e => setRecordLookupCategory(e.target.value)}>
                <option value="">Choose a record category</option>
                {recordLookupCategories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="record-lookup-from">Record Date — From</label>
              <input id="record-lookup-from" type="date" value={recordLookupFrom} onChange={e => setRecordLookupFrom(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="record-lookup-to">Record Date — To</label>
              <input id="record-lookup-to" type="date" value={recordLookupTo} onChange={e => setRecordLookupTo(e.target.value)} />
            </div>
          </div>
          <div className="actions" style={{ justifyContent: 'flex-start', marginTop: 8 }}>
            <button className="btn" onClick={clearRecordLookup}>Clear</button>
          </div>
          {recordLookupError && <div className="notice" role="alert">{recordLookupError}</div>}
          {recordLookupCategory && !recordLookupError && (
            <div className="record-lookup-results">
              <div className="row lookup-summary">
                <strong>Animals Found: {recordLookupResults.length}</strong>
                <span className="muted">Matching Records: {recordLookupResults.reduce((count, result) => count + result.records.length, 0)}</span>
              </div>
              {recordLookupResults.map(result => (
                <button
                  key={result.animal.id}
                  className="record lookup-result"
                  onClick={() => {
                    setSelectedAnimalId(result.animal.id);
                    setProfileTab('overview');
                    setProfileModalOpen(true);
                  }}
                >
                  <span>
                    <strong>{escapeHtml(animalLabel(result.animal))}</strong>
                    <small>{escapeHtml(result.animal.species)} • {escapeHtml(result.animal.sex || 'Sex not set')} • {escapeHtml(result.animal.location || 'No location')}</small>
                  </span>
                  <span className="lookup-record-detail">
                    <strong>{result.records.length > 1 ? `Matching records: ${result.records.length}` : recordCategoryName(result.records[0])}</strong>
                    <small>{result.records.length === 1 ? normalizeRecordEventDate(result.records[0]) || 'Date not set' : result.records.map(record => normalizeRecordEventDate(record) || 'Date not set').join(', ')}</small>
                    {result.records.length === 1 && result.records[0].details && <small>{escapeHtml(result.records[0].details)}</small>}
                  </span>
                </button>
              ))}
              {recordLookupResults.length === 0 && <div className="empty">No animals found with this record for the selected date range.</div>}
            </div>
          )}
        </div>
      ) : (
        <>
      <div className="toolbar">
        <input
          placeholder="Search by name, ID, tag, breed..."
          value={herdSearch}
          onChange={(e) => setHerdSearch(e.target.value)}
        />
        <select value={speciesFilter} onChange={(e) => setSpeciesFilter(e.target.value)}>
          <option value="">All species</option>
          <option>Cattle</option>
          <option>Horse</option>
          <option>Goat</option>
          <option>Sheep</option>
          <option>Other</option>
        </select>
        <select value={inventoryFilter} onChange={(e) => setInventoryFilter(e.target.value as "active" | "removed" | "all")}>
          <option value="active">Active Animals</option>
          <option value="removed">Removed Animals</option>
          <option value="all">All Animals</option>
        </select>
        <button
          className="btn primary"
          onClick={() => {
            resetAnimalForm();
            setAnimalModalOpen(true);
          }}
        >
          + Add Animal
        </button>
      </div>

      {ambiguousInventory.length > 0 && (
        <div className="notice" role="alert">
          <strong>⚠️ Inventory Review Needed:</strong> {ambiguousInventory.length} animal{ambiguousInventory.length !== 1 ? 's' : ''} have ambiguous inventory status based on historical records. Please review these animals and set their inventory status manually.
        </div>
      )}

      <div className="animal-list">
        {filteredAnimals.map((a) => {
          const inHerd = a.inHerd !== false;
          return (
          <article key={a.id} className="card animal-card">
            <div className="animal-photo">
              {primaryPhoto(a) ? <img src={primaryPhoto(a)} alt="" /> : 'No photo'}
            </div>
            <div className="animal-body">
              <div className="row">
                <div>
                  <strong>{escapeHtml(animalLabel(a))}</strong>
                  {inHerd ? (
                    <span className="pill" style={{ marginLeft: 8, background: 'var(--primary)', color: '#fff' }}>Active</span>
                  ) : (
                    <span className="pill" style={{ marginLeft: 8, background: 'var(--danger)', color: '#fff' }}>Removed</span>
                  )}
                  <div className="muted">{escapeHtml(a.breed || 'Breed not set')}</div>
                </div>
                <span className="pill">{escapeHtml(a.species)}</span>
              </div>
              <p className="muted">
                {escapeHtml(a.location || 'No location')} • {escapeHtml(a.tag || 'No tag/RFID')}
              </p>
              <div className="actions">
                <button
                  className="btn"
                  onClick={() => {
                    setSelectedAnimalId(a.id);
                    setProfileTab('overview');
                    setProfileModalOpen(true);
                  }}
                >
                  Open
                </button>
                <button className="btn" onClick={() => openEditAnimal(a.id)}>
                  Edit
                </button>
                <button className="btn primary" onClick={() => openRecordModal(a.id)}>
                  Add Record
                </button>
                {inHerd && (
                  <button className="btn danger" onClick={() => setRemoveModalAnimal(a.id)}>
                    Remove from Herd
                  </button>
                )}
                {!inHerd && (
                  <button className="btn primary" onClick={() => setReturnModalAnimal(a.id)}>
                    Return to Herd
                  </button>
                )}
              </div>
            </div>
          </article>
          );
        })}
        {filteredAnimals.length === 0 && <div className="empty">No matching animals.</div>}
      </div>

      {/* Remove from Herd modal */}
      {removeModalAnimal && (
        <div className="modal open" onClick={e => { if (e.target === e.currentTarget) setRemoveModalAnimal(null); }}>
          <div className="modal-card">
            <div className="modal-head">
              <div>
                <h3>Remove from Herd</h3>
                <p>{escapeHtml(animalLabel(data.animals.find(a => a.id === removeModalAnimal) || data.animals[0]))}</p>
              </div>
              <button className="btn" onClick={() => setRemoveModalAnimal(null)}>Close</button>
            </div>
            <div className="field">
              <label>Reason for Removing Animal *</label>
              <select value={removeReason} onChange={e => setRemoveReason(e.target.value)}>
                <option value="">Select a reason</option>
                <option value="Sale">Sale</option>
                <option value="Death">Death</option>
                <option value="Transfer Out">Transfer Out</option>
                <option value="Move">Move</option>
                <option value="Removed from Herd">Removed from Herd</option>
                <option value="Other">Other</option>
              </select>
            </div>
            {removeReason === "Other" && (
              <div className="field">
                <label>Custom Reason *</label>
                <input value={removeCustomReason} onChange={e => setRemoveCustomReason(e.target.value)} placeholder="Enter the specific reason" />
              </div>
            )}
            <div className="field">
              <label>Date Removed from Herd</label>
              <input type="date" value={removeDate} onChange={e => setRemoveDate(e.target.value)} />
            </div>
            <div className="field">
              <label>Notes / Additional Information</label>
              <textarea value={removeNotes} onChange={e => setRemoveNotes(e.target.value)} placeholder="Optional notes about this removal" rows={2} />
            </div>
            <p className="muted" style={{ fontSize: 13 }}>
              The animal profile, photographs, records, and history are preserved. Only the active inventory status changes.
            </p>
            <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
              <button className="btn danger" onClick={() => { removeFromHerd(removeModalAnimal); setRemoveModalAnimal(null); }}>
                Confirm Removal
              </button>
              <button className="btn" onClick={() => setRemoveModalAnimal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Return to Herd modal */}
      {returnModalAnimal && (
        <div className="modal open" onClick={e => { if (e.target === e.currentTarget) setReturnModalAnimal(null); }}>
          <div className="modal-card">
            <div className="modal-head">
              <div>
                <h3>Return to Herd</h3>
                <p>{escapeHtml(animalLabel(data.animals.find(a => a.id === returnModalAnimal) || data.animals[0]))}</p>
              </div>
              <button className="btn" onClick={() => setReturnModalAnimal(null)}>Close</button>
            </div>
            <div className="field">
              <label>Reason for Returning *</label>
              <select value={returnReason} onChange={e => setReturnReason(e.target.value)}>
                <option value="Transfer In">Transfer In</option>
                <option value="Birth">Birth</option>
                <option value="Rental">Rental</option>
                <option value="Purchase">Purchase</option>
                <option value="Sale">Sale</option>
                <option value="Other">Other</option>
              </select>
            </div>
            {returnReason === "Other" && (
              <div className="field">
                <label>Custom Reason *</label>
                <input value={returnCustomReason} onChange={e => setReturnCustomReason(e.target.value)} placeholder="Enter the specific reason" />
              </div>
            )}
            <div className="field">
              <label>Return Date</label>
              <input type="date" value={returnDate} onChange={e => setReturnDate(e.target.value)} />
            </div>
            <div className="field">
              <label>Notes / Additional Information</label>
              <textarea value={returnNotes} onChange={e => setReturnNotes(e.target.value)} placeholder="Optional notes about this return" rows={2} />
            </div>
            <p className="muted" style={{ fontSize: 13 }}>
              The animal&apos;s existing profile, photographs, and complete history are preserved. A new &quot;Added to Herd&quot; record will be created.
            </p>
            <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
              <button className="btn primary" onClick={() => { returnToHerd(returnModalAnimal); setReturnModalAnimal(null); }}>
                Confirm Return
              </button>
              <button className="btn" onClick={() => setReturnModalAnimal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </>
  );
}
