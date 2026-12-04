import { AppData } from "./types";

export type BackupFormat = "plain-json" | "packaged-herdlook";

export interface BackupParseSuccess {
  ok: true;
  format: BackupFormat;
  version: string;
  data: AppData;
}

export interface BackupParseFailure {
  ok: false;
  format: string;
  version: string;
  reason: string;
}

export type BackupParseResult = BackupParseSuccess | BackupParseFailure;

const blankProfile: AppData["profile"] = {
  ownerName: "", farmName: "", ownerPhone: "", ownerEmail: "", farmAddress: "",
  farmType: "", vetInfo: "", farmNotes: "",
};

const blankSecurity: AppData["security"] = { pin: "" };

function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function unwrapData(value: unknown): Record<string, unknown> | null {
  if (!isObject(value)) return null;
  if (isObject(value.data)) return value.data;
  if (isObject(value.payload)) return value.payload;
  if (isObject(value.appData)) return value.appData;
  return value;
}

export function normalizeAppData(value: unknown): AppData | null {
  const source = unwrapData(value);
  if (!source || !Array.isArray(source.animals) || !Array.isArray(source.records)) return null;
  return {
    animals: source.animals as AppData["animals"],
    records: source.records as AppData["records"],
    documents: Array.isArray(source.documents) ? source.documents as AppData["documents"] : [],
    locations: Array.isArray(source.locations) ? source.locations as AppData["locations"] : [],
    profile: isObject(source.profile) ? { ...blankProfile, ...source.profile } : { ...blankProfile },
    security: isObject(source.security) ? { ...blankSecurity, ...source.security } : { ...blankSecurity },
    recordCategories: Array.isArray(source.recordCategories)
      ? source.recordCategories as AppData["recordCategories"]
      : [],
    groupRecords: Array.isArray(source.groupRecords)
      ? source.groupRecords
      : Array.isArray(source.groupRecord)
        ? source.groupRecord
        : [],
  };
}

function parseMaybeJson(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try { return JSON.parse(value); } catch { return null; }
}

function packageCandidates(root: Record<string, unknown>): unknown[] {
  const files = root.files;
  const candidates: unknown[] = [];
  if (isObject(files)) {
    for (const [name, value] of Object.entries(files)) {
      const parsed = parseMaybeJson(isObject(value) && "content" in value ? value.content : value);
      if (parsed !== null) candidates.push(parsed);
      if (/data|animal|record|backup|herdlook/i.test(name)) candidates.unshift(parsed);
    }
  } else if (Array.isArray(files)) {
    for (const entry of files) {
      if (!isObject(entry)) continue;
      const name = String(entry.path ?? entry.name ?? entry.fileName ?? "");
      const raw = entry.content ?? entry.data ?? entry.payload ?? entry.value;
      const parsed = parseMaybeJson(raw);
      if (parsed !== null) candidates.push(parsed);
      if (/data|animal|record|backup|herdlook/i.test(name)) candidates.unshift(parsed);
    }
  }
  if (isObject(root.manifest)) candidates.push(root.manifest);
  return candidates;
}

export function parseBackupText(text: string): BackupParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, format: "unknown", version: "unknown", reason: "The file is not valid JSON." };
  }
  if (!isObject(parsed)) {
    return { ok: false, format: "unknown", version: "unknown", reason: "The backup root must be an object." };
  }

  const version = String(parsed.version ?? (isObject(parsed.manifest) ? parsed.manifest.version : "unknown") ?? "unknown");
  const direct = normalizeAppData(parsed);
  if (direct) return { ok: true, format: "plain-json", version, data: direct };

  const isPackage = "manifest" in parsed || "files" in parsed;
  if (isPackage) {
    for (const candidate of packageCandidates(parsed)) {
      const data = normalizeAppData(candidate);
      if (data) return { ok: true, format: "packaged-herdlook", version, data };
    }
    return {
      ok: false,
      format: "packaged-herdlook",
      version,
      reason: "The package manifest/files were found, but no valid animals and records payload was found.",
    };
  }
  return { ok: false, format: "plain-json", version, reason: "No valid HerdLook animals and records payload was found." };
}

export interface DataCounts {
  animals: number;
  records: number;
  photos: number;
  documents: number;
  locations: number;
  customCategories: number;
  groupRecords: number;
}

export function countData(data: AppData | null): DataCounts {
  return {
    animals: data?.animals.length ?? 0,
    records: data?.records.length ?? 0,
    photos: data?.animals.reduce((count, animal) => count + (animal.photos?.length ?? 0), 0) ?? 0,
    documents: data?.documents.length ?? 0,
    locations: data?.locations.length ?? 0,
    customCategories: data?.recordCategories?.length ?? 0,
    groupRecords: data?.groupRecords?.length ?? 0,
  };
}

export function hasMeaningfulData(data: AppData | null): boolean {
  const counts = countData(data);
  return counts.animals > 0 || counts.records > 0 || counts.photos > 0 || counts.documents > 0 || counts.locations > 0 || counts.groupRecords > 0;
}

export interface RecoverySource {
  source: string;
  data: AppData | null;
}

export function selectLegacyRecovery(current: AppData | null, sources: RecoverySource[]): RecoverySource | null {
  if (hasMeaningfulData(current)) return null;
  return sources.find(source => hasMeaningfulData(source.data)) ?? null;
}
