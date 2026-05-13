'use client';

import { useApp } from './AppContext';

export default function LookupView() {
  const {
    lookupPreview,
    matchResults,
    handleLookup,
    lookupFileRef,
    primaryPhoto,
    animalLabel,
    escapeHtml,
    setSelectedAnimalId,
    setProfileTab,
    setProfileModalOpen,
    setView,
  } = useApp();

  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>Camera Lookup</h3>
      <p className="muted">
        Take or upload a photo. HerdLook will compare it against saved reference photos.
      </p>
      <div className="notice">
        <strong>Manual confirmation required:</strong> Always confirm the suggested match.
      </div>
      <div className="grid two">
        <div>
          <div className="field">
            <label>Take or upload animal photo</label>
            <input
              ref={lookupFileRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => {
                if (e.target.files?.[0]) handleLookup(e.target.files[0]);
              }}
            />
          </div>
          <div className="animal-photo" style={{ borderRadius: 18, height: 280 }}>
            {lookupPreview ? (
              <img src={lookupPreview} alt="" />
            ) : (
              'No lookup photo selected'
            )}
          </div>
        </div>
        <div>
          <h4 style={{ marginTop: 0 }}>Suggested matches</h4>
          <div className="records">
            {matchResults.length > 0 ? (
              matchResults.map((m) => (
                <div key={m.animal.id} className="match-card">
                  {primaryPhoto(m.animal) ? (
                    <img src={primaryPhoto(m.animal)} alt="" />
                  ) : (
                    <div className="animal-photo">No photo</div>
                  )}
                  <div>
                    <strong>{escapeHtml(animalLabel(m.animal))}</strong>
                    <div className="muted">
                      {escapeHtml(m.animal.species)} •{' '}
                      {escapeHtml(m.animal.location || 'No location')}
                    </div>
                    <div className="progress">
                      <span style={{ width: `${m.score}%` }}></span>
                    </div>
                    <small className="muted">{m.score}% match</small>
                  </div>
                  <button
                    className="btn primary"
                    onClick={() => {
                      setSelectedAnimalId(m.animal.id);
                      setProfileTab('overview');
                      setProfileModalOpen(true);
                      setView('herd');
                    }}
                  >
                    Confirm
                  </button>
                </div>
              ))
            ) : (
              <div className="empty">
                {lookupPreview
                  ? 'No reference photos found.'
                  : 'Upload a photo to see matches.'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}