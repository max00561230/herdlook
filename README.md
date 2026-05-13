# HerdLook — Camera-Assisted Herd Management PWA

HerdLook is a **local-only, offline-first** Progressive Web App for managing livestock herds. It provides camera-assisted animal recognition, record-keeping, and document storage — all running in the browser with no cloud backend required.

## Features

- **🐂 Herd Management** — Add, edit, and track animals with species, breed, tag, location, and markings
- **📷 Camera Lookup** — Take or upload a photo and HerdLook suggests potential matches using perceptual image hashing
- **🩺 Health Records** — Track health, weight, breeding, movement, and sale records with follow-up reminders
- **🗂️ Documents** — Store vet papers, receipts, registration documents, and test results
- **🗺️ Locations** — Track pastures, barns, pens, gates, and water points
- **📄 Reports** — Export CSV files and print herd reports
- **🔒 PIN Lock** — Optional device-level PIN/password protection
- **💾 Backup/Restore** — Export and import JSON backups for data portability
- **🌙 Dark Mode** — Full dark mode support with system preference detection
- **📱 PWA** — Installable as a standalone app on any device; works offline

## Tech Stack

- **Next.js 16** (static export)
- **React 19** with TypeScript
- **IndexedDB** for local data persistence
- **Service Worker** for offline support
- **Perceptual Image Hashing** for camera-assisted animal matching

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Build

```bash
npm run build
```

Static export is generated in the `out/` directory.

## Deployment

This app is configured for static export (`output: "export"` in `next.config.ts`), making it compatible with any static hosting platform:

- **Vercel** — Push to GitHub and import the project
- **Netlify** — Set build command `npm run build` and publish directory `out`
- **Any static host** — Deploy the `out/` directory

## Data & Privacy

HerdLook stores all data locally in the browser's IndexedDB. No data is sent to any server. The camera lookup feature processes photos entirely on-device using perceptual hashing — no images leave your browser.

## License

JRT — Jade Rose Technology