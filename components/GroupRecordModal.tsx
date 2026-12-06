"use client";

import { useApp } from "./AppContext";

export default function GroupRecordModal() {
  const {
    groupRecordModalOpen, setGroupRecordModalOpen, data,
    groupRecordAnimalIds, setGroupRecordAnimalIds,
    groupRecordType, setGroupRecordType, groupRecordDate, setGroupRecordDate,
    groupRecordFollowUp, setGroupRecordFollowUp, groupRecordDetails, setGroupRecordDetails,
    recordTypeCategories, saveGroupRecord, setRecordTypeManagerOpen,
  } = useApp();
  if (!groupRecordModalOpen) return null;
  const toggleAnimal = (id: string) => setGroupRecordAnimalIds(groupRecordAnimalIds.includes(id)
    ? groupRecordAnimalIds.filter(current => current !== id)
    : [...groupRecordAnimalIds, id]);
  return (
    <div className="modal open" onClick={event => { if (event.target === event.currentTarget) setGroupRecordModalOpen(false); }}>
      <div className="modal-card">
        <div className="modal-head"><div><h3>Group Record</h3><p>Create the same record for multiple animals.</p></div><button className="btn" onClick={() => setGroupRecordModalOpen(false)}>Close</button></div>
        <div className="field"><label>Animals * ({groupRecordAnimalIds.length} selected)</label><div className="group-animal-list">{data.animals.map(animal => <label key={animal.id} className="checkbox-row"><input type="checkbox" checked={groupRecordAnimalIds.includes(animal.id)} onChange={() => toggleAnimal(animal.id)} />{animal.code || animal.name || animal.id}{animal.name && animal.code ? ` — ${animal.name}` : ""}</label>)}</div></div>
        <div className="field"><label>Record Type *</label><div className="record-type-picker"><select value={groupRecordType} onChange={event => setGroupRecordType(event.target.value)}>{recordTypeCategories.map(category => <option key={category.id} value={category.id}>{category.id === "weaning" ? "Weaned" : category.name}</option>)}</select><button className="btn" type="button" onClick={() => setRecordTypeManagerOpen(true)}>Manage Record Types</button></div></div>
        <div className="field"><label>Date *</label><input type="date" value={groupRecordDate} onChange={event => setGroupRecordDate(event.target.value)} /></div>
        <div className="field"><label>Follow-up Date</label><input type="date" value={groupRecordFollowUp} onChange={event => setGroupRecordFollowUp(event.target.value)} /></div>
        <div className="field"><label>Details</label><textarea rows={4} value={groupRecordDetails} onChange={event => setGroupRecordDetails(event.target.value)} /></div>
        <button className="btn primary" onClick={saveGroupRecord}>Save Group Record</button>
      </div>
    </div>
  );
}
