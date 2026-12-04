import { Animal, AppData } from "./types";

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
};

export async function loadData(): Promise<AppData> {
  // Migrate from localStorage if present
  const lsKey = "herdlook_beta_v1";
  const lsData = localStorage.getItem(lsKey);
  if (lsData) {
    try {
      const parsed = JSON.parse(lsData);
      const migrated: AppData = {
        animals: Array.isArray(parsed.animals) ? parsed.animals : [],
        records: Array.isArray(parsed.records) ? parsed.records : [],
        documents: Array.isArray(parsed.documents) ? parsed.documents : [],
        locations: Array.isArray(parsed.locations) ? parsed.locations : [],
        profile: parsed.profile && typeof parsed.profile === "object" ? parsed.profile : blankData.profile,
        security: parsed.security && typeof parsed.security === "object" ? parsed.security : blankData.security,
        recordCategories: Array.isArray(parsed.recordCategories) ? parsed.recordCategories : [],
      };
      // Save to IndexedDB and remove localStorage
      await saveData(migrated);
      localStorage.removeItem(lsKey);
      return migrated;
    } catch {
      // Migration failed, continue to IndexedDB
    }
  }

  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const request = store.get(DATA_KEY);
      request.onsuccess = () => {
        const data = request.result;
        db.close();
        if (data && typeof data === "object" && Array.isArray(data.animals)) {
          resolve(data);
        } else {
          resolve({ ...blankData });
        }
      };
      request.onerror = () => {
        db.close();
        reject(request.error);
      };
    });
  } catch {
    return { ...blankData };
  }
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

export function exportBackup(data: AppData): void {
  const stamp = new Date().toISOString().slice(0, 10);
  const backup = JSON.stringify({
    app: "HerdLook",
    version: "1.0.0",
    exportedAt: new Date().toISOString(),
    storageMode: "local-only",
    cloudStorage: false,
    note: "HerdLook backup — store this file safely.",
    data,
  }, null, 2);
  const blob = new Blob([backup], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `herdlook-backup-${stamp}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importBackup(file: File): Promise<AppData | null> {
  const text = await file.text();
  let parsed: { data?: unknown; animals?: unknown; records?: unknown; documents?: unknown; locations?: unknown; profile?: unknown; security?: unknown; recordCategories?: unknown };
  try {
    parsed = JSON.parse(text) as typeof parsed;
  } catch {
    alert("This does not look like a valid JSON backup file.");
    return null;
  }
  const data = (parsed.data && typeof parsed.data === "object" ? parsed.data : parsed) as {
    animals?: unknown;
    records?: unknown;
    documents?: unknown;
    locations?: unknown;
    profile?: unknown;
    security?: unknown;
    recordCategories?: unknown;
  };
  if (!Array.isArray(data.animals) || !Array.isArray(data.records)) {
    alert("This does not look like a HerdLook backup file.");
    return null;
  }
  if (!confirm("Import this backup? It will replace the current local HerdLook data.")) return null;
  return {
    animals: Array.isArray(data.animals) ? data.animals : [],
    records: Array.isArray(data.records) ? data.records : [],
    documents: Array.isArray(data.documents) ? data.documents : [],
    locations: Array.isArray(data.locations) ? data.locations : [],
    profile: data.profile && typeof data.profile === "object" ? { ...blankData.profile, ...(data.profile as Partial<AppData["profile"]>) } : blankData.profile,
    security: data.security && typeof data.security === "object" ? { ...blankData.security, ...(data.security as Partial<AppData["security"]>) } : blankData.security,
    recordCategories: Array.isArray(data.recordCategories) ? data.recordCategories : [],
  };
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
