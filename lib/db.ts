import { Animal, AppData } from "./types";
import { countData, normalizeAppData, parseBackupText, BackupParseResult, DataCounts, BackupPhotoMode, BackupManifest } from "./recovery";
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
  const current = await readCurrentData();
  // Startup is discovery-only. Legacy data is never copied without an explicit
  // recovery action from Settings, so an owner can review the source first.
  return current || { ...blankData };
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
        resolve(normalizeAppData(data) || { ...blankData });
      };
      request.onerror = () => {
        db.close();
        reject(request.error);
      };
    });
  } catch {
    return null;
  }
}

export interface LegacyDataSource {
  source: string;
  data: AppData | null;
  counts: DataCounts;
}

const LEGACY_LOCAL_STORAGE_KEYS = ["herdlook_mobile_ux_beta_v1", "herdlook_beta_v1"];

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
  const indexed = await readLegacyIndexedDB();
  sources.push({ source: "IndexedDB:herdlook", data: indexed, counts: countData(indexed) });
  return sources;
}

async function readLegacyIndexedDB(): Promise<AppData | null> {
  if (typeof indexedDB === "undefined") return null;
  return new Promise(resolve => {
    const inspect = () => {
      const request = indexedDB.open("herdlook");
      request.onerror = () => resolve(null);
      request.onsuccess = () => {
        const db = request.result;
        const names = Array.from(db.objectStoreNames);
        if (!names.length) { db.close(); resolve(null); return; }
        const tx = db.transaction(names, "readonly");
        const values: unknown[] = [];
        for (const name of names) {
          const req = tx.objectStore(name).getAll();
          req.onsuccess = () => values.push(...req.result);
        }
        tx.oncomplete = () => {
          db.close();
          const direct = values.map(normalizeAppData).find(Boolean) || null;
          if (direct) { resolve(direct); return; }
          const aggregate = values.find(value => typeof value === "object" && value !== null && (Array.isArray((value as Record<string, unknown>).animals) || Array.isArray((value as Record<string, unknown>).records)));
          resolve(normalizeAppData(aggregate));
        };
        tx.onerror = () => { db.close(); resolve(null); };
      };
    };
    // databases() lets discovery remain read-only. If the browser cannot enumerate
    // databases, do not open a possibly missing name because open() would create it.
    const catalog = (indexedDB as IDBFactory & { databases?: () => Promise<IDBDatabaseInfo[]> }).databases;
    if (!catalog) { resolve(null); return; }
    catalog.call(indexedDB).then(dbs => {
      if (dbs.some(db => db.name === "herdlook")) inspect();
      else resolve(null);
    }).catch(() => resolve(null));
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
  });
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
  if (!src.startsWith("data:image/")) return src;
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, preset.longEdge / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
      canvas.height = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) { resolve(src); return; }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      // Dimensions alone are not a reliable proxy for backup size. Many of the
      // real owner photos are already under the long-edge limit but still carry
      // large JPEG payloads. Always try a fresh encoding, then keep the source
      // when the browser cannot make it smaller. Every export starts from the
      // stored source because prepareBackupData clones the original data.
      const candidate = canvas.toDataURL("image/jpeg", preset.quality);
      const encodedBytes = (value: string): number => {
        const comma = value.indexOf(",");
        return comma < 0 ? value.length : Math.ceil((value.length - comma - 1) * 3 / 4);
      };
      resolve(encodedBytes(candidate) < encodedBytes(src) ? candidate : src);
      canvas.width = 1; canvas.height = 1;
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

async function prepareBackupData(data: AppData, mode: BackupPhotoMode): Promise<AppData> {
  const copy = structuredClone(data) as AppData;
  if (mode === "none") {
    copy.animals = copy.animals.map(animal => ({ ...animal, photos: [] }));
    return copy;
  }
  const preset = mode === "original" ? null : PHOTO_PRESETS[mode];
  if (!preset) return copy;
  // Process one photo at a time so original and compressed buffers are not
  // retained as a second complete herd-sized collection.
  for (const animal of copy.animals) {
    for (const photo of animal.photos || []) photo.src = await optimizePhoto(photo.src, preset);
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
    } catch (error) { if ((error as DOMException)?.name === "AbortError") return; }
  }
  const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface BackupExportResult { manifest: BackupManifest; bytes: number; filename: string; }

export async function estimateBackupSize(data: AppData, mode: BackupPhotoMode): Promise<number> {
  const prepared = await prepareBackupData(data, mode);
  const manifest = makeManifest(prepared, mode);
  return new Blob([JSON.stringify({ manifest, data: prepared })]).size;
}

export async function exportBackup(data: AppData, mode: BackupPhotoMode): Promise<BackupExportResult> {
  const prepared = await prepareBackupData(data, mode);
  const stamp = new Date().toISOString().slice(0, 10);
  const draft = { manifest: makeManifest(prepared, mode), data: prepared };
  const text = JSON.stringify(draft);
  const manifest = { ...draft.manifest, packageSize: new Blob([text]).size };
  const finalText = JSON.stringify({ manifest, data: prepared });
  const filename = `HerdLook-${mode === "original" ? "Full-Original" : mode === "none" ? "Data-Only" : mode === "mobile-optimized" ? "Mobile-Optimized" : "Compact"}-${stamp}.herdlook`;
  await saveBackupFile(finalText, filename);
  return { manifest, bytes: new Blob([finalText]).size, filename };
}

export async function importBackup(file: File): Promise<AppData | null> {
  const text = await file.text();
  const result: BackupParseResult = parseBackupText(text);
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
