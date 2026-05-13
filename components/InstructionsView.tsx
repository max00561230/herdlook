"use client";

import { useApp } from "./AppContext";

export default function InstructionsView() {
  const { setView } = useApp();

  return (
    <>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Getting Started with HerdLook</h3>
        <p className="muted">
          HerdLook lets you manage animal profiles, take reference photos, use camera-assisted
          lookup, track records, store documents, and export data — all stored locally on your device.
        </p>
      </div>

      <div className="card">
        <h3>1. Add Animals</h3>
        <p>
          Go to the <button className="btn" onClick={() => setView("herd")}>Herd</button> view
          and tap <strong>+ Add Animal</strong>. Fill in the animal&apos;s code or ID, name, species,
          breed, sex, date of birth, tag/RFID, location, and distinguishing markings. Photos can be
          added now or later by editing the animal.
        </p>
      </div>

      <div className="card">
        <h3>2. Take Reference Photos</h3>
        <p>
          When adding or editing an animal, use the photo upload tool to capture or attach reference
          photos. These photos are stored locally and are used by Camera Lookup to suggest matches.
          Clear, well-lit photos of each animal&apos;s face or unique markings produce the best results.
        </p>
      </div>

      <div className="card">
        <h3>3. Use Camera Lookup</h3>
        <p>
          From the <button className="btn" onClick={() => setView("lookup")}>Camera Lookup</button> view,
          take or upload a photo of an animal. HerdLook compares it against your saved reference
          photos and suggests possible matches with a confidence score.
        </p>
        <div className="notice">
          <strong>Important:</strong> Always manually confirm a suggested match before treating it as
          correct. Camera Lookup is an assistive tool, not a replacement for official ID methods.
        </div>
      </div>

      <div className="card">
        <h3>4. Add Records</h3>
        <p>
          From the <button className="btn" onClick={() => setView("records")}>Records</button> view or
          an animal&apos;s profile, add health events, weight entries, breeding notes, movement logs,
          or sale/transfer records. Each record is tied to a specific animal and can include a follow-up
          date for reminders.
        </p>
      </div>

      <div className="card">
        <h3>5. Store Documents</h3>
        <p>
          Use the <button className="btn" onClick={() => setView("documents")}>Documents</button> view
          to store vet papers, bills of sale, registration documents, lab/test results, receipts, or
          pasture/land records. Documents are saved locally on this device.
        </p>
      </div>

      <div className="card">
        <h3>6. Backup &amp; Restore</h3>
        <p>
          All data lives in your browser. To protect against loss, regularly export a backup from the
          Data/Privacy view. You can also import a previously exported backup file to restore your data.
        </p>
        <p>
          <button className="btn" onClick={() => setView("privacy")}>Go to Data/Privacy</button>
        </p>
      </div>
    </>
  );
}