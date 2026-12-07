import { Animal, AppData } from "./types";
import { countData, normalizeAppData, parseBackupText, BackupParseResult, DataCounts, BackupPhotoMode, BackupManifest, hasMeaningfulData, selectLegacyRecovery, mergeMissingData } from "./recovery";
import { APP_VERSION, BUILD_ID } from "./version";

const DB_NAME = "herdlook_db";
const DB_VERSION = 1;
const STORE_NAME = "appdata";
const DATA_KEY = "main";

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export const blankData: AppData = {
  animals: [],
  records: [],
  documents: [],
  locations: [],
  profile: {
    ownerName: "",
    farmName: "",
    ownerPhone: "",
    ownerEmail: "",
    farmAddress: "",
    farmType: "",
    vetInfo: "",
    farmNotes: "",
  },
  security: { pin: "" },
  groupRecords: [],
};

export async function loadData(): Promise<AppData> {
  let current: AppData | null;
  try {
    current = await readCurrentData();
  } catch (err) {
    // Storage access FAILED — do NOT return blankData (would overwrite on next save).
    // Re-throw so the caller knows storage is unavailable and can block data-changing operations.
    throw err;
  }
  if (hasMeaningfulData(current)) return current!;

  // A missing/empty modern store must not hide a real legacy herd. Migrate only
  // when the current store is empty; never merge over a partially populated
  // current store and never delete the legacy source after migration.
  const candidate = selectLegacyRecovery(current, await discoverLegacyData());
  if (candidate?.data) {
    try {
      await saveData(candidate.data);
    } catch {
      // Migration save failed — still return the data so the app is usable;
      // the user will see a save error if they make changes.
    }
    return candidate.data;
  }
  return current || { ...blankData };
}

/** Distinguish between "no data exists" and "storage access failed". */
export interface StorageCheckResult {
  accessible: boolean;
  error?: string;
}

/** Check whether IndexedDB is accessible without reading data. */
export async function checkStorageAccess(): Promise<StorageCheckResult> {
  if (typeof indexedDB === "undefined") {
    return { accessible: false, error: "This browser does not support local storage (IndexedDB)." };
  }
  try {
    const db = await openDB();
    return new Promise<StorageCheckResult>((resolve) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.getKey(DATA_KEY);
      req.onsuccess = () => { db.close(); resolve({ accessible: true }); };
      req.onerror = () => { db.close(); resolve({ accessible: false, error: "Storage transaction failed." }); };
      tx.onerror = () => { db.close(); resolve({ accessible: false, error: tx.error?.message || "Storage transaction failed." }); };
    });
  } catch (err) {
    return { accessible: false, error: (err as Error)?.message || "Could not open local storage." };
  }
}

async function readCurrentData(): Promise<AppData | null> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const request = store.get(DATA_KEY);
      request.onsuccess = () => {
        const data = request.result;
        db.close();
        // null means "no data stored" (key doesn't exist) — distinct from an error
        resolve(data === undefined ? null : normalizeAppData(data));
      };
      request.onerror = () => {
        db.close();
        reject(request.error);
      };
    });
  } catch (err) {
    // Re-throw so callers can distinguish "storage error" from "no data"
    throw new Error(`Storage access failed: ${(err as Error)?.message || "unknown error"}`);
  }
}

export interface LegacyDataSource {
  source: string;
  data: AppData | null;
  counts: DataCounts;
}

const LEGACY_LOCAL_STORAGE_KEYS = ["herdlook_mobile_ux_beta_v1", "herdlook_beta_v1"];
const LEGACY_INDEXED_DATABASES = [
  { name: "HerdLookFullLocalDB", store: "herdlook_state", key: "herdlook_full_state" },
  { name: "herdlook", store: "", key: "" },
];

export async function discoverLegacyData(): Promise<LegacyDataSource[]> {
  const sources: LegacyDataSource[] = [];
  if (typeof localStorage !== "undefined") {
    for (const key of LEGACY_LOCAL_STORAGE_KEYS) {
      const raw = localStorage.getItem(key);
      let data: AppData | null = null;
      if (raw) {
        try { data = normalizeAppData(JSON.parse(raw)); } catch { data = null; }
      }
      sources.push({ source: `localStorage:${key}`, data, counts: countData(data) });
    }
  }
  sources.push(...await readLegacyIndexedDB());
  return sources;
}

async function readLegacyIndexedDB(): Promise<LegacyDataSource[]> {
  if (typeof indexedDB === "undefined") return [];
  // Do not call indexedDB.open() unless the database is already present: opening
  // an unknown name creates a blank database and can mask the user's old data.
  const catalog = (indexedDB as IDBFactory & { databases?: () => Promise<IDBDatabaseInfo[]> }).databases;
  if (!catalog) return [];
  let databases: IDBDatabaseInfo[];
  try { databases = await catalog.call(indexedDB); } catch { return []; }
  const sources: LegacyDataSource[] = [];
  for (const config of LEGACY_INDEXED_DATABASES) {
    if (!databases.some(database => database.name === config.name)) continue;
    const data = await readLegacyDatabase(config);
    sources.push({ source: `IndexedDB:${config.name}`, data, counts: countData(data) });
  }
  return sources;
}

function readLegacyDatabase(config: { name: string; store: string; key: string }): Promise<AppData | null> {
  return new Promise(resolve => {
    const request = indexedDB.open(config.name);
    request.onerror = () => resolve(null);
    request.onsuccess = () => {
      const db = request.result;
      const names = Array.from(db.objectStoreNames);
      if (!names.length) { db.close(); resolve(null); return; }
      const storeNames = config.store && names.includes(config.store) ? [config.store] : names;
      const tx = db.transaction(storeNames, "readonly");
      const values: unknown[] = [];
      for (const name of storeNames) {
        const store = tx.objectStore(name);
        const result = config.key && name === config.store ? store.get(config.key) : store.getAll();
        result.onsuccess = () => {
          if (Array.isArray(result.result)) values.push(...result.result);
          else if (result.result !== undefined) values.push(result.result);
        };
      }
      tx.oncomplete = () => {
        db.close();
        const candidates = values.flatMap(value => value && typeof value === "object" && "data" in value
          ? [(value as { data: unknown }).data]
          : [value]);
        resolve(candidates.map(normalizeAppData).find(Boolean) || null);
      };
      tx.onerror = () => { db.close(); resolve(null); };
    };
  });
}

export async function saveData(data: AppData): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const request = store.put(data, DATA_KEY);
    request.onsuccess = () => {
      db.close();
      resolve();
    };
    request.onerror = () => {
      db.close();
      reject(request.error);
    };
    // Also catch transaction-level errors (quota exceeded, abort, etc.)
    tx.onerror = () => {
      db.close();
      reject(tx.error || request.error || new Error("IndexedDB transaction failed"));
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error || new Error("IndexedDB transaction was aborted (possibly storage quota exceeded)"));
    };
  });
}

/** Verify that data was actually persisted by reading it back from IndexedDB. */
export async function verifyPersisted(expected: AppData): Promise<boolean> {
  try {
    const stored = await readCurrentData();
    if (!stored) return false;
    // Verify animal count
    if (stored.animals.length !== expected.animals.length) return false;
    // Verify record count
    if (stored.records.length !== expected.records.length) return false;
    // Verify photo count (photos with actual image data)
    const expectedPhotoCount = expected.animals.reduce((n, a) => n + (a.photos?.filter(p => p.src && p.src.length > 100).length || 0), 0);
    const storedPhotoCount = stored.animals.reduce((n, a) => n + (a.photos?.filter(p => p.src && p.src.length > 100).length || 0), 0);
    if (storedPhotoCount !== expectedPhotoCount) return false;
    // Verify record IDs match (catches dropped or reordered records)
    const expectedRecordIds = new Set(expected.records.map(r => r.id));
    const storedRecordIds = new Set(stored.records.map(r => r.id));
    if (expectedRecordIds.size !== storedRecordIds.size) return false;
    for (const id of expectedRecordIds) {
      if (!storedRecordIds.has(id)) return false;
    }
    // Verify Weaned records specifically (the critical historical records)
    const expectedWeaned = expected.records.filter(r => r.type === "Weaned").length;
    const storedWeaned = stored.records.filter(r => r.type === "Weaned").length;
    if (expectedWeaned !== storedWeaned) return false;
    // Verify photo IDs match (catches dropped or mismatched photos)
    const expectedPhotoIds = new Set(expected.animals.flatMap(a => (a.photos || []).map(p => p.id)));
    const storedPhotoIds = new Set(stored.animals.flatMap(a => (a.photos || []).map(p => p.id)));
    if (expectedPhotoIds.size !== storedPhotoIds.size) return false;
    for (const id of expectedPhotoIds) {
      if (!storedPhotoIds.has(id)) return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function uid(): string {
  return crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + "-" + String(Math.random()).slice(2);
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function animalLabel(a: Animal): string {
  return [a.code, a.name].filter(Boolean).join(" — ") || "Unnamed animal";
}

export function escapeHtml(s: string = ""): string {
  return String(s).replace(/[&<>"']/g, (m: string) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;",
  }[m]!));
}

const PHOTO_PRESETS: Record<Exclude<BackupPhotoMode, "original" | "none">, { longEdge: number; quality: number }> = {
  "mobile-optimized": { longEdge: 1800, quality: 0.82 },
  compact: { longEdge: 1280, quality: 0.62 },
};

function photoCount(data: AppData): number { return data.animals.reduce((n, a) => n + (a.photos?.length || 0), 0); }

async function optimizePhoto(src: string, preset: { longEdge: number; quality: number }): Promise<string> {
  // Guard against undefined/null/empty src — legacy photos may have metadata
  // (photoId, thumbnailPath, fullPath) but no inline src payload.
  if (!src || typeof src !== "string" || !src.startsWith("data:image/")) return src;
  return new Promise(resolve => {
    let settled = false;
    const finish = (value: string) => { if (!settled) { settled = true; resolve(value); } };
    // Timeout: 5s per photo. If Image.onload never fires (memory pressure,
    // corrupted data URL, Safari tab throttling), fall back to original.
    const timer = setTimeout(() => finish(src), 5000);
    const img = new Image();
    img.onload = () => {
      clearTimeout(timer);
      try {
        const scale = Math.min(1, preset.longEdge / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
        canvas.height = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) { finish(src); return; }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const candidate = canvas.toDataURL("image/jpeg", preset.quality);
        const encodedBytes = (value: string): number => {
          const comma = value.indexOf(",");
          return comma < 0 ? value.length : Math.ceil((value.length - comma - 1) * 3 / 4);
        };
        finish(encodedBytes(candidate) < encodedBytes(src) ? candidate : src);
        // Release canvas memory immediately
        canvas.width = 1; canvas.height = 1;
      } catch {
        // If canvas operations throw (memory exhaustion, security error),
        // fall back to the original photo instead of crashing the export
        finish(src);
      }
    };
    img.onerror = () => { clearTimeout(timer); finish(src); };
    img.src = src;
  });
}

async function prepareBackupData(data: AppData, mode: BackupPhotoMode, onProgress?: (msg: string) => void): Promise<AppData> {
  // Avoid structuredClone of the entire dataset (72MB+ of photo data URLs).
  // Build a shallow copy with only the fields we need to modify (photo.src).
  const copy: AppData = {
    ...data,
    animals: data.animals.map(a => ({
      ...a,
      photos: (a.photos || []).map(p => ({ ...p }))
    })),
  };
  if (mode === "none") {
    copy.animals = copy.animals.map(animal => ({ ...animal, photos: [] }));
    return copy;
  }
  const preset = mode === "original" ? null : PHOTO_PRESETS[mode];
  if (!preset) return copy;
  // Process one photo at a time with yield points so the browser can
  // garbage-collect and the UI stays responsive.
  let photoIndex = 0;
  const totalPhotos = photoCount(copy);
  for (const animal of copy.animals) {
    for (const photo of animal.photos || []) {
      photoIndex++;
      if (onProgress && photoIndex % 3 === 0) {
        onProgress(`Processing photo ${photoIndex} of ${totalPhotos}…`);
      }
      // Yield to the event loop every 5 photos so Safari doesn't kill the tab
      if (photoIndex % 5 === 0) {
        await new Promise(r => setTimeout(r, 0));
      }
      // Guard: legacy photos may have undefined/null src (metadata-only entries
      // with photoId/thumbnailPath/fullPath). Pass them through unchanged.
      const currentSrc = typeof photo.src === "string" ? photo.src : "";
      const optimized = await optimizePhoto(currentSrc, preset);
      if (photo.src !== undefined) {
        photo.src = optimized;
      }
    }
  }
  return copy;
}

function makeManifest(data: AppData, mode: BackupPhotoMode, packageSize?: number): BackupManifest {
  return {
    format: "herdlook", formatVersion: 2, backupType: mode === "none" ? "data-only" : "full",
    createdAt: new Date().toISOString(), appVersion: APP_VERSION, build: BUILD_ID,
    photoMode: mode, photoCount: mode === "none" ? 0 : photoCount(data),
    animalCount: data.animals.length, recordCount: data.records.length, packageSize,
  };
}

async function saveBackupFile(text: string, filename: string): Promise<void> {
  const blob = new Blob([text], { type: "application/json;charset=utf-8" });
  const picker = (window as Window & { showSaveFilePicker?: (options?: unknown) => Promise<{ createWritable: () => Promise<{ write: (data: Blob) => Promise<void>; close: () => Promise<void> }> }> }).showSaveFilePicker;
  if (picker) {
    try {
      const handle = await picker({ suggestedName: filename, types: [{ description: "HerdLook backup", accept: { "application/octet-stream": [".herdlook"] } }] });
      const writable = await handle.createWritable(); await writable.write(blob); await writable.close(); return;
    } catch (error) {
      if ((error as DOMException)?.name === "AbortError") throw new Error("Save cancelled by user");
      // Fall through to download fallback on other errors
    }
  }
  const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export interface PhotoStats {
  totalEntries: number;      // All photo entries (including metadata-only)
  validPayloads: number;     // Photos with actual image data (data:image/ src)
  missingPayloads: number;   // Photos with undefined/null/empty src
  optimized: number;         // Photos successfully optimized (smaller than original)
  fallbackToOriginal: number; // Photos where optimization didn't help, kept original
  missingDetails: { animalId: string; animalTag: string; photoId: string; reason: string }[];
}

export function analyzePhotos(data: AppData): PhotoStats {
  const missingDetails: { animalId: string; animalTag: string; photoId: string; reason: string }[] = [];
  let totalEntries = 0;
  let validPayloads = 0;
  let missingPayloads = 0;

  for (const animal of data.animals) {
    for (const photo of animal.photos || []) {
      totalEntries++;
      const src = photo.src;
      if (typeof src === "string" && src.length > 0) {
        if (src.startsWith("data:image/")) {
          validPayloads++;
        } else {
          missingPayloads++;
          missingDetails.push({
            animalId: animal.id,
            animalTag: animal.tag || animal.code || animal.id,
            photoId: photo.id || "unknown",
            reason: `src is non-data-URL string: "${src.substring(0, 50)}"`,
          });
        }
      } else {
        missingPayloads++;
        const reason = src === undefined ? "src is undefined (metadata-only entry)" :
                       src === null ? "src is null" :
                       "src is empty string";
        missingDetails.push({
          animalId: animal.id,
          animalTag: animal.tag || animal.code || animal.id,
          photoId: photo.id || "unknown",
          reason,
        });
      }
    }
  }

  return { totalEntries, validPayloads, missingPayloads, optimized: 0, fallbackToOriginal: 0, missingDetails };
}

export interface BackupExportResult { manifest: BackupManifest; bytes: number; filename: string; photoStats: PhotoStats; }

export async function estimateBackupSize(data: AppData, mode: BackupPhotoMode): Promise<number> {
  // Fast estimation without cloning or processing photos.
  // Calculate based on data structure size + photo count × average compression ratio.
  if (mode === "none") {
    // Strip photos from the estimate
    const stripped = { ...data, animals: data.animals.map(a => ({ ...a, photos: [] })) };
    return new Blob([JSON.stringify({ manifest: makeManifest(stripped, mode), data: stripped })]).size;
  }
  // Estimate: data payload + photos at expected compression
  // For original: use actual src sizes. For optimized/compact: estimate ~60% of original.
  const dataWithoutPhotoSrcs = {
    ...data,
    animals: data.animals.map(a => ({
      ...a,
      photos: (a.photos || []).map(p => ({ ...p, src: "" }))
    }))
  };
  const baseSize = new Blob([JSON.stringify(dataWithoutPhotoSrcs)]).size;
  // Calculate actual photo src bytes
  let photoBytes = 0;
  for (const animal of data.animals) {
    for (const photo of animal.photos || []) {
      const src = typeof photo.src === "string" ? photo.src : "";
      if (src && src.startsWith("data:image/")) {
        const comma = src.indexOf(",");
        photoBytes += comma < 0 ? src.length : Math.ceil((src.length - comma - 1) * 3 / 4);
      }
    }
  }
  // Original mode: full size. Optimized: ~60%. Compact: ~35%.
  const ratio = mode === "original" ? 1.0 : mode === "mobile-optimized" ? 0.6 : 0.35;
  return Math.round(baseSize + photoBytes * ratio);
}

export async function exportBackup(data: AppData, mode: BackupPhotoMode, onProgress?: (msg: string) => void): Promise<BackupExportResult> {
  // Analyze photos before processing to identify any with missing payloads
  const photoStats = analyzePhotos(data);
  onProgress?.("Preparing data…");
  const prepared = await prepareBackupData(data, mode, onProgress);
  // Update stats with optimization results
  if (mode !== "none") {
    const afterStats = analyzePhotos(prepared);
    photoStats.optimized = afterStats.validPayloads < photoStats.validPayloads
      ? 0 // Can't easily track per-photo, but validPayloads should stay the same
      : 0;
    // Count how many photos kept their original size (fallback)
    let optCount = 0;
    let fallbackCount = 0;
    for (const animal of data.animals) {
      for (const photo of animal.photos || []) {
        const origSrc = typeof photo.src === "string" ? photo.src : "";
        if (!origSrc.startsWith("data:image/")) continue;
        const prepAnimal = prepared.animals.find(a => a.id === animal.id);
        const prepPhoto = prepAnimal?.photos?.find(p => p.id === photo.id);
        if (prepPhoto && typeof prepPhoto.src === "string") {
          if (prepPhoto.src === origSrc) {
            fallbackCount++; // Optimization didn't help (or mode is original)
          } else {
            optCount++;
          }
        }
      }
    }
    photoStats.optimized = optCount;
    photoStats.fallbackToOriginal = fallbackCount;
  }
  onProgress?.("Serializing backup…");
  // Yield before the heavy JSON.stringify so the UI can update
  await new Promise(r => setTimeout(r, 0));
  const stamp = new Date().toISOString().slice(0, 10);
  const draft = { manifest: makeManifest(prepared, mode), data: prepared };
  const text = JSON.stringify(draft);
  const manifest = { ...draft.manifest, packageSize: new Blob([text]).size };
  const finalText = JSON.stringify({ manifest, data: prepared });
  const filename = `HerdLook-${mode === "original" ? "Full-Original" : mode === "none" ? "Data-Only" : mode === "mobile-optimized" ? "Mobile-Optimized" : "Compact"}-${stamp}.herdlook`;
  onProgress?.("Creating download…");
  await new Promise(r => setTimeout(r, 0));
  await saveBackupFile(finalText, filename);
  return { manifest, bytes: new Blob([finalText]).size, filename, photoStats };
}

export async function importBackup(file: File): Promise<AppData | null> {
  let text: string;
  try {
    text = await file.text();
  } catch (err) {
    alert(`Could not read this backup file.\nThe file may be too large for this device's memory, or the file may be corrupted.\nError: ${(err as Error).message}\n\nNo data was changed.`);
    return null;
  }
  let result: BackupParseResult;
  try {
    result = parseBackupText(text);
  } catch (err) {
    alert(`Could not parse this backup file.\nThe file may be corrupted or in an unrecognized format.\nError: ${(err as Error).message}\n\nNo data was changed.`);
    return null;
  }
  if (!result.ok) {
    alert(`This HerdLook backup could not be read.\nFormat: ${result.format}\nVersion: ${result.version}\nReason: ${result.reason}`);
    return null;
  }
  const counts = countData(result.data);
  const manifest = result.manifest;
  if (manifest && (manifest.animalCount !== counts.animals || manifest.recordCount !== counts.records || (manifest.photoMode !== "none" && manifest.photoCount !== counts.photos))) {
    alert("This backup failed manifest validation: its declared counts do not match its data. No data was changed.");
    return null;
  }
  alert([
    "HERDLOOK BACKUP VALIDATION",
    `Filename: ${file.name}`,
    `Format: ${result.format}`,
    `Backup version: ${result.version}`,
    "",
    `Animals: ${counts.animals}`,
    `Records: ${counts.records}`,
    `Photos: ${counts.photos}`,
    ...(manifest ? [`Photo mode: ${manifest.photoMode}`, `Backup size: ${formatBytes(manifest.packageSize || 0)}`] : []),
    `Documents: ${counts.documents}`,
    `Locations: ${counts.locations}`,
    `Custom categories: ${counts.customCategories}`,
    `Group records: ${counts.groupRecords}`,
    "",
    "Validation: PASS",
  ].join("\n"));
  if (!confirm("Import this validated backup? It will replace the current local HerdLook data.")) return null;
  return result.data;
}

export async function importBackupForMerge(file: File, current: AppData): Promise<AppData | null> {
  let text: string;
  try {
    text = await file.text();
  } catch (err) {
    alert(`Could not read this backup file.\nThe file may be too large for this device's memory, or the file may be corrupted.\nError: ${(err as Error).message}\n\nNo data was changed.`);
    return null;
  }
  let result: BackupParseResult;
  try {
    result = parseBackupText(text);
  } catch (err) {
    alert(`Could not parse this backup file.\nThe file may be corrupted or in an unrecognized format.\nError: ${(err as Error).message}\n\nNo data was changed.`);
    return null;
  }
  if (!result.ok) {
    alert(`This HerdLook backup could not be read.\nFormat: ${result.format}\nVersion: ${result.version}\nReason: ${result.reason}`);
    return null;
  }
  const merged = mergeMissingData(current, result.data);
  const before = countData(current);
  const after = countData(merged);
  alert(["HERDLOOK RECOVERY VALIDATION", `Current: ${before.animals} animals, ${before.records} records, ${before.photos} photos`, `Recovered: ${after.animals - before.animals} animals, ${after.records - before.records} records, ${after.photos - before.photos} photos`, `Result: ${after.animals} animals, ${after.records} records, ${after.photos} photos`, "Existing rows are preserved; only missing rows and photo payloads will be added.", "Validation: PASS"].join("\n"));
  if (!confirm("Merge only missing data from this validated backup? Existing data will be preserved.")) return null;
  return merged;
}

export function formatBytes(bytes: number): string {
  if (!bytes) return "Not recorded";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function csvDownload(filename: string, rows: string[][]): void {
  const csv = rows.map(row => row.map(v => {
    const s = String(v ?? "");
    return `"${s.replace(/"/g, '""')}"`;
  }).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Image signature for camera lookup
export function imageToCanvas(src: string, size: number = 32): Promise<{ canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      const ctx = c.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(img, 0, 0, size, size);
      resolve({ canvas: c, ctx });
    };
    img.onerror = reject;
    img.src = src;
  });
}

export async function buildImageSignature(src: string): Promise<{ hash: string; hist: number[] }> {
  const { ctx } = await imageToCanvas(src, 32);
  const data = ctx.getImageData(0, 0, 32, 32).data;
  const gray: number[] = [];
  let sum = 0;
  const hist = new Array(24).fill(0);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const y = r * 0.299 + g * 0.587 + b * 0.114;
    gray.push(y);
    sum += y;
    hist[Math.min(7, Math.floor(r / 32))]++;
    hist[8 + Math.min(7, Math.floor(g / 32))]++;
    hist[16 + Math.min(7, Math.floor(b / 32))]++;
  }
  const avg = sum / gray.length;
  const hash = gray.map(v => v >= avg ? "1" : "0").join("");
  const total = gray.length;
  const histNorm = hist.map(v => v / total);
  return { hash, hist: histNorm };
}

export function compareSignatures(
  a: { hash: string; hist: number[] } | null,
  b: { hash: string; hist: number[] } | null
): number {
  if (!a || !b || !a.hash || !b.hash) return 0;
  let same = 0;
  const n = Math.min(a.hash.length, b.hash.length);
  for (let i = 0; i < n; i++) if (a.hash[i] === b.hash[i]) same++;
  const hashScore = same / n;
  let dist = 0;
  for (let i = 0; i < Math.min(a.hist.length, b.hist.length); i++) {
    dist += Math.abs(a.hist[i] - b.hist[i]);
  }
  const histScore = Math.max(0, 1 - dist / 6);
  return Math.round((hashScore * 0.65 + histScore * 0.35) * 100);
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}
