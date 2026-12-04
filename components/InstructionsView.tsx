"use client";

import { useApp } from "./AppContext";

export default function InstructionsView() {
  const { setView } = useApp();

  return (
    <>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>📱 Install as an App (Recommended)</h3>
        <p className="muted">
          Installing HerdLook on your device gives you a home-screen icon, full-screen mode, and the best offline experience. Pick your device below:
        </p>
      </div>

      <div className="card">
        <h3>🖥️ Mac (Safari)</h3>
        <ol style={{paddingLeft:20, lineHeight:1.8}}>
          <li>Open <strong>Safari</strong> and go to the app URL</li>
          <li>Click <strong>File → Add to Dock</strong> (macOS Sonoma and later)<br/>
            <span className="muted" style={{fontSize:'.85rem'}}>— or — Click the Share button <strong>⬆️</strong> in the toolbar, then <strong>Add to Dock</strong></span></li>
          <li>The app appears in your Dock and opens like a native app</li>
          <li>To remove: right-click the Dock icon → <strong>Options → Remove from Dock</strong></li>
        </ol>
      </div>

      <div className="card">
        <h3>🖥️ Windows PC (Chrome or Edge)</h3>
        <ol style={{paddingLeft:20, lineHeight:1.8}}>
          <li>Open <strong>Chrome</strong> or <strong>Edge</strong> and go to the app URL</li>
          <li>Click the <strong>install icon</strong> in the address bar (⊕ on Chrome, device icon on Edge)<br/>
            <span className="muted" style={{fontSize:'.85rem'}}>— or — Click <strong>⋮ menu → Install App</strong> (Chrome) / <strong>⋯ menu → Apps → Install this site as an app</strong> (Edge)</span></li>
          <li>Click <strong>Install</strong> in the confirmation dialog</li>
          <li>The app opens in its own window with a desktop shortcut</li>
        </ol>
      </div>

      <div className="card">
        <h3>📱 iPhone (Safari)</h3>
        <ol style={{paddingLeft:20, lineHeight:1.8}}>
          <li>Open <strong>Safari</strong> and go to the app URL</li>
          <li>Tap the <strong>Share button ⬆️</strong> at the bottom of the screen (square with arrow)</li>
          <li>Scroll down and tap <strong>Add to Home Screen</strong></li>
          <li>Tap <strong>Add</strong> in the top right corner</li>
          <li>The app icon appears on your home screen — tap it to open full-screen</li>
        </ol>
        <div className="notice">
          <strong>Note:</strong> This only works in Safari on iPhone. Chrome and other browsers on iOS don&apos;t support PWA installation.
        </div>
      </div>

      <div className="card">
        <h3>🤖 Android (Chrome)</h3>
        <ol style={{paddingLeft:20, lineHeight:1.8}}>
          <li>Open <strong>Chrome</strong> and go to the app URL</li>
          <li>Tap the <strong>⋮ menu</strong> (three dots, top right)</li>
          <li>Tap <strong>Install app</strong> or <strong>Add to Home Screen</strong></li>
          <li>Tap <strong>Install</strong> to confirm</li>
          <li>The app icon appears on your home screen and opens in its own window</li>
        </ol>
      </div>

      <div className="card">
        <h3>🔄 App Not Updating?</h3>
        <p className="muted">If you see an older version of the app, try these steps:</p>
        <ul style={{paddingLeft:20, lineHeight:1.8}}>
          <li><strong>iPhone/Safari:</strong> Open the app → tap URL bar → type the URL fresh, or clear Safari cache in <strong>Settings → Safari → Clear History</strong>, then re-open</li>
          <li><strong>Android/Chrome:</strong> Long-press the app icon → <strong>App info → Clear cache</strong>, or uninstall and re-install from the browser</li>
          <li><strong>Mac Safari:</strong> <strong>Develop → Empty Caches</strong>, then reload</li>
          <li><strong>Windows Chrome/Edge:</strong> Press <strong>Ctrl+Shift+Delete</strong> → clear cached images, then reload</li>
        </ul>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>📋 Getting Started</h3>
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
