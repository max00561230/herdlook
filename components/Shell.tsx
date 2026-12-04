"use client";

import { useState } from "react";
import { ViewName } from "@/lib/types";
import { APP_VERSION } from "@/lib/version";

const navItems: [ViewName, string][] = [
    ["dashboard", "🏠 Dashboard"],
    ["herd", "🐂 Herd"],
    ["lookup", "📷 Camera Lookup"],
    ["photoGuide", "✅ Photo Guide"],
    ["records", "🩺 Records"],
    ["documents", "🗂️ Documents"],
    ["locations", "🗺️ Map/Locations"],
    ["profile", "👤 Owner/Farm"],
    ["instructions", "❔ How To"],
    ["privacy", "🔒 Data/Privacy"],
    ["reports", "📄 Reports"],
    ["settings", "⚙️ Settings"],
  ];

export default function Shell({ view, setView, children }: {
  view: ViewName;
  setView: (v: ViewName) => void;
  children: React.ReactNode;
}) {
  const [mobileNav, setMobileNav] = useState(false);

  const titles: Record<string, [string, string]> = {
    dashboard: ["Dashboard", "Manage animal profiles, photos, camera lookup, and herd records."],
    herd: ["Herd", "Search, edit, and review all animal profiles."],
    lookup: ["Camera Lookup", "Take or upload a photo and confirm the suggested animal."],
    photoGuide: ["Photo Guide", "Capture reference photos that make camera lookup more useful."],
    records: ["Records", "Health, weight, breeding, movement, notes, and sale history."],
    documents: ["Documents", "Store vet papers, receipts, registration, test results, and other files."],
    locations: ["Map/Locations", "Track pastures, barns, pens, gates, and water points."],
    profile: ["Owner/Farm", "Owner, farm, ranch, vet, and emergency operation information."],
    instructions: ["How To", "Step-by-step instructions for using HerdLook."],
    privacy: ["Data/Privacy", "Local-only storage, backup, restore, and privacy information."],
    reports: ["Reports", "Export CSV files and print a herd report."],
    settings: ["Settings", "Manage data, PIN lock, and next build steps."],
  };

  const [title, subtitle] = titles[view] || ["HerdLook", ""];

  return (
    <div className="app">
      {/* Mobile header */}
      <header className="mobile-header">
        <div className="mobile-brand">
          <div className="mobile-brand-mark">🐄</div>
          <div>
            <strong>HerdLook</strong>
            <small>{APP_VERSION}</small>
          </div>
        </div>
        <button
          className={`mobile-menu-btn${mobileNav ? " open" : ""}`}
          aria-label={mobileNav ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileNav}
          aria-controls="herdlook-sidebar"
          onClick={() => setMobileNav(!mobileNav)}
        >☰</button>
      </header>

      <div
        className={`mobile-overlay${mobileNav ? " open" : ""}`}
        aria-hidden={!mobileNav}
        onClick={() => setMobileNav(false)}
      />

      <aside id="herdlook-sidebar" className={mobileNav ? "open" : ""} aria-label="Primary navigation">
        <div className="brand">
          <div className="brand-mark">🐄</div>
          <div>
            <h1>HerdLook</h1>
            <p>Camera-assisted herd records <small style={{opacity:.6}}>{APP_VERSION}</small></p>
          </div>
        </div>

        <nav className="nav">
          {navItems.map(([v, label]) => (
            <button key={v} className={view === v ? "active" : ""} onClick={() => { setView(v); setMobileNav(false); }}>{label}</button>
          ))}
        </nav>

        <div className="side-card">
          <strong>Beta PWA plan</strong>
          <p>Use this beta inside the started PWA for user reviews. Keep data local-only. Move to the full version after beta feedback.</p>
        </div>

        <div className="side-card">
          <strong>Local-only beta</strong>
          <p>HerdLook stores data on this device/browser by default. No cloud database, no server account, and no automatic upload.</p>
        </div>

        <div className="side-card">
          <strong>Recognition rule</strong>
          <p>HerdLook suggests possible matches only. The user must confirm before opening or updating animal records.</p>
        </div>
      </aside>

      <main>
        <header className="topbar">
          <div>
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>
        </header>
        {children}
        <p className="footer-note">HerdLook {APP_VERSION} — camera-assisted animal recognition and herd management.</p>
      </main>
    </div>
  );
}
