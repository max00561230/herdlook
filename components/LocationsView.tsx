'use client';

import { useApp } from './AppContext';

export default function LocationsView() {
  const {
    data,
    locationName,
    setLocationName,
    locationType,
    setLocationType,
    locationLat,
    setLocationLat,
    locationLng,
    setLocationLng,
    locationNotes,
    setLocationNotes,
    saveLocation,
    deleteLocation,
    escapeHtml,
  } = useApp();

  return (
    <div className="grid two">
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Add Location</h3>
        <p className="muted">
          Track pastures, barns, pens, gates, water points, and other locations on your property.
        </p>
        <div className="field">
          <label>Location name *</label>
          <input
            value={locationName}
            onChange={(e) => setLocationName(e.target.value)}
            placeholder="North Pasture, Barn 2, Lot 5"
          />
        </div>
        <div className="field">
          <label>Type</label>
          <select value={locationType} onChange={(e) => setLocationType(e.target.value)}>
            <option>Pasture</option>
            <option>Barn</option>
            <option>Pen</option>
            <option>Gate</option>
            <option>Water Point</option>
            <option>Other</option>
          </select>
        </div>
        <div className="grid two">
          <div className="field">
            <label>Latitude</label>
            <input
              value={locationLat}
              onChange={(e) => setLocationLat(e.target.value)}
              placeholder="35.1234"
            />
          </div>
          <div className="field">
            <label>Longitude</label>
            <input
              value={locationLng}
              onChange={(e) => setLocationLng(e.target.value)}
              placeholder="-80.5678"
            />
          </div>
        </div>
        <div className="field">
          <label>Notes</label>
          <textarea
            value={locationNotes}
            onChange={(e) => setLocationNotes(e.target.value)}
            rows={3}
            placeholder="Description, acreage, fencing, water source..."
          />
        </div>
        <button className="btn primary" onClick={saveLocation}>
          Save Location
        </button>
      </div>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Saved Locations</h3>
        <div className="records">
          {data.locations
            .slice()
            .reverse()
            .map((l) => (
              <div key={l.id} className="record">
                <div className="row">
                  <div>
                    <strong>{escapeHtml(l.name)}</strong>
                    <small>
                      {escapeHtml(l.type)}
                      {l.lat && l.lng ? ` • ${l.lat}, ${l.lng}` : ''}
                    </small>
                  </div>
                  <button className="btn danger" onClick={() => deleteLocation(l.id)}>
                    Delete
                  </button>
                </div>
                {l.notes && <p>{escapeHtml(l.notes)}</p>}
              </div>
            ))}
          {data.locations.length === 0 && <div className="empty">No locations saved yet.</div>}
        </div>
      </div>
    </div>
  );
}