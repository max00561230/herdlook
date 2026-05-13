'use client';

import { useApp } from './AppContext';

export default function DashboardView() {
  const { data, setView, escapeHtml, animalLabel, photoCount, dueSoon } = useApp();

  return (
    <>
      <div className="notice">
        <strong>Local-only data mode:</strong> HerdLook stores data in this browser/device by default. Nothing is uploaded to a cloud database.
      </div>
      <div className="notice">
        <strong>Camera-assisted lookup:</strong> Uses photo similarity and manual confirmation. Not a replacement for RFID, ear tags, or official animal ID.
      </div>
      <div className="grid cards">
        <div className="card stat">
          <small>Total Animals</small>
          <strong>{data.animals.length}</strong>
          <span>Active herd profiles</span>
        </div>
        <div className="card stat">
          <small>Reference Photos</small>
          <strong>{photoCount}</strong>
          <span>Saved for camera lookup</span>
        </div>
        <div className="card stat">
          <small>Records</small>
          <strong>{data.records.length}</strong>
          <span>Health, weight, breeding, movement</span>
        </div>
        <div className="card stat">
          <small>Due Soon</small>
          <strong>{dueSoon}</strong>
          <span>Follow-ups within 14 days</span>
        </div>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <div className="row">
          <div>
            <h3 style={{ margin: 0 }}>Owner / Farm Summary</h3>
          </div>
          <button className="btn" onClick={() => setView('profile')}>
            Edit Info
          </button>
        </div>
        <div className="owner-summary" style={{ marginTop: 12 }}>
          <div className="summary-box">
            <small>Owner</small>
            {escapeHtml(data.profile?.ownerName || 'Not set')}
          </div>
          <div className="summary-box">
            <small>Farm/Ranch</small>
            {escapeHtml(data.profile?.farmName || 'Not set')}
          </div>
          <div className="summary-box">
            <small>Contact</small>
            {escapeHtml(
              [data.profile?.ownerPhone, data.profile?.ownerEmail].filter(Boolean).join(' • ') ||
                'Not set'
            )}
          </div>
          <div className="summary-box">
            <small>Vet / Emergency</small>
            {escapeHtml(data.profile?.vetInfo || 'Not set')}
          </div>
        </div>
      </div>
      <div className="grid two" style={{ marginTop: 16 }}>
        <div className="card">
          <div className="row">
            <h3 style={{ margin: 0 }}>Recent Animals</h3>
            <button className="btn" onClick={() => setView('herd')}>
              View Herd
            </button>
          </div>
          <div className="records">
            {data.animals
              .slice(-5)
              .reverse()
              .map((a) => (
                <div key={a.id} className="record">
                  <strong>{escapeHtml(animalLabel(a))}</strong>
                  <small>
                    {escapeHtml(a.species)} • {escapeHtml(a.location || 'No location')}
                  </small>
                </div>
              ))}
            {data.animals.length === 0 && <div className="empty">No animals yet.</div>}
          </div>
        </div>
        <div className="card">
          <div className="row">
            <h3 style={{ margin: 0 }}>Recent Records</h3>
            <button className="btn" onClick={() => setView('records')}>
              View Records
            </button>
          </div>
          <div className="records">
            {data.records
              .slice(-5)
              .reverse()
              .map((r) => {
                const a = data.animals.find((x) => x.id === r.animalId);
                return (
                  <div key={r.id} className="record">
                    <strong>
                      {escapeHtml(r.type)} — {escapeHtml(a ? animalLabel(a) : 'Unknown')}
                    </strong>
                    <small>
                      {escapeHtml(r.date)}
                      {r.followUp ? ' • Follow-up: ' + escapeHtml(r.followUp) : ''}
                    </small>
                  </div>
                );
              })}
            {data.records.length === 0 && <div className="empty">No records yet.</div>}
          </div>
        </div>
      </div>
    </>
  );
}