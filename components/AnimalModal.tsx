"use client";

import { useApp } from "./AppContext";

export default function AnimalModal() {
  const {
    animalModalOpen,
    setAnimalModalOpen,
    editAnimalId,
    animalCode, setAnimalCode,
    animalName, setAnimalName,
    animalSpecies, setAnimalSpecies,
    animalBreed, setAnimalBreed,
    animalSex, setAnimalSex,
    animalDob, setAnimalDob,
    animalTag, setAnimalTag,
    animalLocation, setAnimalLocation,
    animalMarkings, setAnimalMarkings,
    tempPhotos, setTempPhotos,
    photoInputRef,
    handlePhotoUpload,
    saveAnimal,
    deleteAnimal,
  } = useApp();

  if (!animalModalOpen) return null;

  const isEdit = !!editAnimalId;

  return (
    <div className="modal open" onClick={e => { if (e.target === e.currentTarget) setAnimalModalOpen(false); }}>
      <div className="modal-card">
        <div className="modal-head">
          <div>
            <h3>{isEdit ? "Edit Animal" : "Add Animal"}</h3>
            <p>{isEdit ? "Update animal information" : "Register a new animal in your herd"}</p>
          </div>
          <button className="btn" onClick={() => setAnimalModalOpen(false)}>Close</button>
        </div>

        <div className="field">
          <label>Code / ID *</label>
          <input value={animalCode} onChange={e => setAnimalCode(e.target.value)} placeholder="e.g. Cow #17" />
        </div>

        <div className="field">
          <label>Name</label>
          <input value={animalName} onChange={e => setAnimalName(e.target.value)} placeholder="e.g. Maple" />
        </div>

        <div className="field">
          <label>Species</label>
          <select value={animalSpecies} onChange={e => setAnimalSpecies(e.target.value)}>
            <option>Cattle</option>
            <option>Horse</option>
            <option>Goat</option>
            <option>Sheep</option>
            <option>Other</option>
          </select>
        </div>

        <div className="field">
          <label>Breed</label>
          <input value={animalBreed} onChange={e => setAnimalBreed(e.target.value)} placeholder="e.g. Angus Cross" />
        </div>

        <div className="field">
          <label>Sex</label>
          <select value={animalSex} onChange={e => setAnimalSex(e.target.value)}>
            <option value="">Select</option>
            <option>Female</option>
            <option>Male</option>
            <option>Mare</option>
            <option>Gelding</option>
            <option>Stallion</option>
            <option>Bull</option>
            <option>Steer</option>
            <option>Heifer</option>
            <option>Cow</option>
            <option>Ewe</option>
            <option>Ram</option>
            <option>Wether</option>
            <option>Buck</option>
            <option>Doe</option>
          </select>
        </div>

        <div className="field">
          <label>Date of Birth</label>
          <input type="date" value={animalDob} onChange={e => setAnimalDob(e.target.value)} />
        </div>

        <div className="field">
          <label>Tag / RFID</label>
          <input value={animalTag} onChange={e => setAnimalTag(e.target.value)} placeholder="e.g. RFID-0017" />
        </div>

        <div className="field">
          <label>Location</label>
          <input value={animalLocation} onChange={e => setAnimalLocation(e.target.value)} placeholder="e.g. North Pasture" />
        </div>

        <div className="field">
          <label>Markings / Description</label>
          <textarea value={animalMarkings} onChange={e => setAnimalMarkings(e.target.value)} placeholder="Describe distinguishing features" rows={3} />
        </div>

        <div className="field">
          <label>Photos</label>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={e => handlePhotoUpload(e.target.files)}
          />
        </div>

        {tempPhotos.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
            {tempPhotos.map((p, i) => (
              <div key={p.id} style={{ position: "relative", width: 80, height: 80 }}>
                <img
                  src={p.src}
                  alt=""
                  style={{ width: 80, height: 80, objectFit: "cover", borderRadius: 8 }}
                />
                <button
                  className="btn danger"
                  style={{ position: "absolute", top: -6, right: -6, padding: "2px 6px", fontSize: 11, lineHeight: 1 }}
                  onClick={() => setTempPhotos(tempPhotos.filter((_, idx) => idx !== i))}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
          <button className="btn primary" onClick={saveAnimal}>
            {isEdit ? "Save Changes" : "Add Animal"}
          </button>
          {isEdit && (
            <button className="btn danger" onClick={() => deleteAnimal(editAnimalId)}>
              Delete Animal
            </button>
          )}
        </div>
      </div>
    </div>
  );
}