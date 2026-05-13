"use client";

import { useApp } from "./AppContext";

export default function ProfileView() {
  const {
    ownerName, setOwnerName,
    farmName, setFarmName,
    ownerPhone, setOwnerPhone,
    ownerEmail, setOwnerEmail,
    farmAddress, setFarmAddress,
    farmType, setFarmType,
    vetInfo, setVetInfo,
    farmNotes, setFarmNotes,
    saveOwner,
  } = useApp();

  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>Owner &amp; Farm Information</h3>
      <p className="muted">This information appears on reports and helps identify your operation.</p>

      <div className="grid two">
        <div className="field">
          <label>Owner / Manager Name</label>
          <input
            value={ownerName}
            onChange={e => setOwnerName(e.target.value)}
            placeholder="Your name"
          />
        </div>
        <div className="field">
          <label>Farm / Ranch Name</label>
          <input
            value={farmName}
            onChange={e => setFarmName(e.target.value)}
            placeholder="Farm or ranch name"
          />
        </div>
        <div className="field">
          <label>Phone</label>
          <input
            value={ownerPhone}
            onChange={e => setOwnerPhone(e.target.value)}
            placeholder="(555) 000-0000"
            type="tel"
          />
        </div>
        <div className="field">
          <label>Email</label>
          <input
            value={ownerEmail}
            onChange={e => setOwnerEmail(e.target.value)}
            placeholder="you@example.com"
            type="email"
          />
        </div>
      </div>

      <div className="field">
        <label>Farm / Ranch Address</label>
        <input
          value={farmAddress}
          onChange={e => setFarmAddress(e.target.value)}
          placeholder="Full mailing address"
        />
      </div>

      <div className="grid two">
        <div className="field">
          <label>Type of Operation</label>
          <select value={farmType} onChange={e => setFarmType(e.target.value)}>
            <option value="">— Select —</option>
            <option>Cattle</option>
            <option>Horse</option>
            <option>Goat</option>
            <option>Sheep</option>
            <option>Poultry</option>
            <option>Swine</option>
            <option>Mixed livestock</option>
            <option>Dairy</option>
            <option>Other</option>
          </select>
        </div>
        <div className="field">
          <label>Vet / Emergency Contact</label>
          <input
            value={vetInfo}
            onChange={e => setVetInfo(e.target.value)}
            placeholder="Vet name and phone"
          />
        </div>
      </div>

      <div className="field">
        <label>Farm Notes</label>
        <textarea
          value={farmNotes}
          onChange={e => setFarmNotes(e.target.value)}
          rows={4}
          placeholder="Additional notes about your operation"
        />
      </div>

      <button className="btn primary" onClick={saveOwner}>
        Save Owner / Farm Info
      </button>
    </div>
  );
}