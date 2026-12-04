"use client";

const photoTips = [
  ["1", "Front face"],
  ["2", "Left side full body"],
  ["3", "Right side full body"],
  ["4", "Rear view"],
  ["5", "Tag / brand / ID close-up"],
  ["6", "Unique marking, muzzle/nose, blaze, scar, or leg marking close-up"],
];

export default function PhotoGuideView() {
  return (
    <div className="card photo-guide">
      <h3 style={{ marginTop: 0 }}>Reference Photo Best Practice</h3>
      <p className="muted">Capture several clear angles for each animal. HerdLook uses these photos to suggest possible camera matches; always confirm the animal manually.</p>
      <div className="photo-guide-list">
        {photoTips.map(([number, label]) => (
          <div className="photo-guide-item" key={number}>
            <span>{number}</span>
            <strong>{label}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
