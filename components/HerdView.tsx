'use client';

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
  } = useApp();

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
      <div className="animal-list">
        {filteredAnimals.map((a) => (
          <article key={a.id} className="card animal-card">
            <div className="animal-photo">
              {primaryPhoto(a) ? <img src={primaryPhoto(a)} alt="" /> : 'No photo'}
            </div>
            <div className="animal-body">
              <div className="row">
                <div>
                  <strong>{escapeHtml(animalLabel(a))}</strong>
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
              </div>
            </div>
          </article>
        ))}
        {filteredAnimals.length === 0 && <div className="empty">No matching animals.</div>}
      </div>
        </>
      )}
    </>
  );
}
