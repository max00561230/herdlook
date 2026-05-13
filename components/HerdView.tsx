'use client';

import { useApp } from './AppContext';

export default function HerdView() {
  const {
    data,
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
  } = useApp();

  return (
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
  );
}