import { AppData } from "./types";

export type BackupFormat = "plain-json" | "packaged-herdlook";

export interface BackupParseSuccess {
  ok: true;
  format: BackupFormat;
  version: string;
  data: AppData;
  manifest?: BackupManifest;
}

export interface BackupParseFailure {
  ok: false;
  format: string;
  version: string;
  reason: string;
}

export type BackupParseResult = BackupParseSuccess | BackupParseFailure;

export type BackupPhotoMode = "original" | "mobile-optimized" | "compact" | "none";

export interface BackupManifest {
  format: "herdlook";
  formatVersion: number;
  version?: string;
  backupType: "full" | "data-only";
  createdAt: string;
  appVersion?: string;
  build?: string;
  photoMode: BackupPhotoMode;
  photoCount: number;
  animalCount: number;
  recordCount: number;
  packageSize?: number;
}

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
  const rawProfile = isObject(source.profile)
    ? source.profile
    : isObject(source.owner)
      ? source.owner
      : isObject(source.farm)
        ? source.farm
        : {};
  // Legacy HerdLook packages store owner/farm fields under settings.owner,
  // while the current app persists them as data.profile. Accept both shapes.
  const profileSource = isObject(rawProfile.owner) ? rawProfile.owner : rawProfile;
  const rawCategories = Array.isArray(source.recordCategories)
    ? source.recordCategories
    : Array.isArray(source.customRecordCategories)
      ? source.customRecordCategories
      : Array.isArray(rawProfile.customRecordCategories)
        ? rawProfile.customRecordCategories
      : [];

  const animals = source.animals as AppData["animals"];

  // Hydrate photo payloads from a separate photos dict if present.
  // Legacy v1 backups and some IndexedDB snapshots store image bytes in a
  // top-level photos map keyed by photoId, with animal photo entries
  // containing only metadata (id, photoId, thumbnailPath, fullPath) and NO
  // inline src. Without this step, migrating such data permanently loses all
  // image data — the root cause of the 2026-12 photo-loss incident.
  const legacyPhotos = isObject(source.photos) ? source.photos : null;
  if (legacyPhotos) {
    for (const animal of animals) {
      if (!Array.isArray(animal.photos)) continue;
      animal.photos = animal.photos.map(photo => {
        if (!isObject(photo) || (typeof photo.src === "string" && photo.src)) return photo;
        const photoId = String(photo.photoId ?? photo.id ?? "");
        const payload = isObject(legacyPhotos[photoId]) ? legacyPhotos[photoId] : null;
        const src = payload && typeof payload.full === "string" ? payload.full : undefined;
        if (!src) return photo;
        return { ...photo, id: photoId, src, angle: String(photo.angle ?? "Reference"), signature: null, createdAt: String(photo.createdAt ?? new Date().toISOString()) };
      });
    }
  }

  return {
    animals,
    records: source.records as AppData["records"],
    documents: Array.isArray(source.documents)
      ? source.documents as AppData["documents"]
      : Array.isArray(source.docs)
        ? source.docs as AppData["documents"]
        : [],
    locations: Array.isArray(source.locations) ? source.locations as AppData["locations"] : [],
    profile: { ...blankProfile, ...profileSource },
    security: isObject(source.security)
      ? { ...blankSecurity, ...source.security }
      : typeof source.pin === "string"
        ? { pin: source.pin }
        : { ...blankSecurity },
    recordCategories: rawCategories as AppData["recordCategories"],
    groupRecords: Array.isArray(source.groupRecords)
      ? source.groupRecords
      : Array.isArray(source.groupRecord)
        ? source.groupRecord
        : [],
  };
}

// Preserve inventory status fields on animals during normalization.
// This runs after the base normalizeAppData to ensure inHerd, herdEntryDate,
// and herdExitDate survive backup/restore cycles.
export function normalizeAnimalInventory(animals: AppData["animals"]): AppData["animals"] {
  return animals.map(a => ({
    ...a,
    inHerd: typeof a.inHerd === "boolean" ? a.inHerd : true,
    herdEntryDate: a.herdEntryDate,
    herdExitDate: a.herdExitDate,
  }));
}

function parseMaybeJson(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try { return JSON.parse(value); } catch { return null; }
}

interface PackageFile {
  name: string;
  value: unknown;
}

function packageFiles(root: Record<string, unknown>): PackageFile[] {
  const files = root.files;
  const entries: PackageFile[] = [];
  if (isObject(files)) {
    for (const [name, value] of Object.entries(files)) {
      const raw = isObject(value) && "content" in value ? value.content : value;
      const parsed = parseMaybeJson(raw);
      if (parsed !== null) entries.push({ name, value: parsed });
    }
  } else if (Array.isArray(files)) {
    for (const entry of files) {
      if (!isObject(entry)) continue;
      const name = String(entry.path ?? entry.name ?? entry.fileName ?? "");
      const raw = entry.content ?? entry.data ?? entry.payload ?? entry.value;
      const parsed = parseMaybeJson(raw);
      if (parsed !== null) entries.push({ name, value: parsed });
    }
  }
  return entries;
}

function packageCandidates(root: Record<string, unknown>): unknown[] {
  const files = packageFiles(root);
  const candidates: unknown[] = files.map(file => file.value);
  const byName = (pattern: RegExp): unknown | null => files.find(file => pattern.test(file.name))?.value ?? null;
  const animalsFile = byName(/(^|\/)(animals?|animal-profiles?)\.json$/i);
  const recordsFile = byName(/(^|\/)(records?|animal-records?)\.json$/i);

  // HerdLook full/merged backups keep the collections in separate files. Older
  // package variants keep one combined data file, so both paths remain valid.
  const animals = Array.isArray(animalsFile)
    ? animalsFile
    : isObject(animalsFile) && Array.isArray(animalsFile.animals) ? animalsFile.animals : null;
  const records = Array.isArray(recordsFile)
    ? recordsFile
    : isObject(recordsFile) && Array.isArray(recordsFile.records) ? recordsFile.records : null;
  if (animals && records) {
    const photoFile = byName(/(^|\/)(photos?|photo-payload)($|\.json$)/i);
    const photoMap = isObject(photoFile) ? photoFile : {};
    // Older production packages keep photo bytes in a top-level photos map and
    // keep only IDs/paths on each animal. Convert that portable representation
    // to the current local data-url shape during import.
    const hydratedAnimals = animals.map(raw => {
      if (!isObject(raw) || !Array.isArray(raw.photos)) return raw;
      const hydratedPhotos = raw.photos.map(rawPhoto => {
        if (!isObject(rawPhoto)) return rawPhoto;
        const photoId = String(rawPhoto.photoId ?? rawPhoto.id ?? "");
        const payload = isObject(photoMap[photoId]) ? photoMap[photoId] : null;
        const src = payload && typeof payload.full === "string" ? payload.full : undefined;
        return src ? { ...rawPhoto, id: photoId, src, angle: String(rawPhoto.angle ?? "Reference"), signature: null, createdAt: String(rawPhoto.createdAt ?? new Date().toISOString()) } : rawPhoto;
      });
      return { ...raw, photos: hydratedPhotos };
    });
    const combined: Record<string, unknown> = { animals: hydratedAnimals, records };
    const auxiliaryFiles: Array<[string, RegExp]> = [
      ["documents", /(^|\/)(documents?|docs?)\.json$/i],
      ["locations", /(^|\/)(locations?|places?)\.json$/i],
      ["profile", /(^|\/)(settings?|profile)\.json$/i],
      ["recordCategories", /(^|\/)(record-categories|categories)\.json$/i],
      ["groupRecords", /(^|\/)(group-records?|groups?)\.json$/i],
    ];
    for (const [key, pattern] of auxiliaryFiles) {
      const value = byName(pattern);
      if (value === null) continue;
      const unwrapped = unwrapData(value);
      const candidate = isObject(unwrapped) && key in unwrapped ? unwrapped[key] : value;
      if (key === "profile") combined[key] = candidate;
      else if (Array.isArray(candidate)) combined[key] = candidate;
    }
    candidates.unshift(combined);
  }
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

  const manifest = isObject(parsed.manifest) ? parsed.manifest as unknown as BackupManifest : undefined;
  const version = String(parsed.version ?? manifest?.version ?? manifest?.formatVersion ?? manifest?.appVersion ?? "unknown");
  const direct = normalizeAppData(parsed);
  if (direct) return { ok: true, format: manifest ? "packaged-herdlook" : "plain-json", version, data: direct, manifest };

  const isPackage = "manifest" in parsed || "files" in parsed;
  if (isPackage) {
    for (const candidate of packageCandidates(parsed)) {
      const data = normalizeAppData(candidate);
      if (data) return { ok: true, format: "packaged-herdlook", version, data, manifest };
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
    // Count only photos with actual image data — metadata-only entries
    // (id, photoId, thumbnailPath, fullPath without src) do not represent
    // viewable photographs and must not inflate the count.
    photos: data?.animals.reduce((count, animal) => count + (animal.photos?.filter(photo => typeof photo.src === "string" && photo.src.length > 0).length ?? 0), 0) ?? 0,
    documents: data?.documents.length ?? 0,
    locations: data?.locations.length ?? 0,
    customCategories: data?.recordCategories?.length ?? 0,
    groupRecords: data?.groupRecords?.length ?? 0,
  };
}

export function hasMeaningfulData(data: AppData | null): boolean {
  const counts = countData(data);
  const profile = data?.profile;
  const hasProfile = !!profile && Object.values(profile).some(value => String(value ?? "").trim() !== "");
  return counts.animals > 0 || counts.records > 0 || counts.photos > 0 || counts.documents > 0 || counts.locations > 0 || counts.customCategories > 0 || counts.groupRecords > 0 || hasProfile;
}

export interface RecoverySource {
  source: string;
  data: AppData | null;
}

export function selectLegacyRecovery(current: AppData | null, sources: RecoverySource[]): RecoverySource | null {
  if (hasMeaningfulData(current)) return null;
  return sources.find(source => hasMeaningfulData(source.data)) ?? null;
}

const normalizedIdentity = (value: unknown) => String(value ?? "").trim().toLowerCase();

/** Add only absent rows and photo payloads; existing current rows always win. */
export function mergeMissingData(current: AppData, incoming: AppData): AppData {
  const animals = [...current.animals];
  const byId = new Map(animals.map(animal => [animal.id, animal]));
  const byIdentity = new Map<string, typeof animals[number]>();
  animals.forEach(animal => {
    const identity = normalizedIdentity(animal.tag) || normalizedIdentity(animal.code);
    if (identity) byIdentity.set(identity, animal);
  });
  const animalIdMap = new Map<string, string>();
  incoming.animals.forEach(source => {
    const identity = normalizedIdentity(source.tag) || normalizedIdentity(source.code);
    const existing = byId.get(source.id) || byIdentity.get(identity);
    if (!existing) {
      animals.push(source); byId.set(source.id, source); if (identity) byIdentity.set(identity, source);
      animalIdMap.set(source.id, source.id); return;
    }
    animalIdMap.set(source.id, existing.id);
    // Preserve inventory status: if the current animal has been explicitly
    // removed (inHerd: false), an incoming older backup must NOT reactivate it.
    // Only update inHerd if the current animal doesn't have an explicit status.
    const inHerd = typeof existing.inHerd === "boolean"
      ? existing.inHerd
      : typeof source.inHerd === "boolean"
        ? source.inHerd
        : true;
    const herdEntryDate = existing.herdEntryDate || source.herdEntryDate;
    const herdExitDate = existing.herdExitDate || source.herdExitDate;
    const photos = [...(existing.photos || [])];
    const photoIndexes = new Map(photos.map((photo, index) => [photo.id, index]));
    let photosChanged = false;
    (source.photos || []).forEach(photo => {
      const index = photoIndexes.get(photo.id);
      if (index === undefined) {
        // New photo not in current data — add it
        photos.push(photo); photosChanged = true;
      } else if (!photos[index].src && photo.src) {
        // Hydrate a photo that has no image data (same photo ID, same animal)
        photos[index] = { ...photos[index], src: photo.src, signature: photo.signature || null };
        photosChanged = true;
      } else if (photo.src && photos[index].src && photo.src.length > photos[index].src.length * 1.5) {
        // Upgrade to a higher-quality version ONLY when:
        // 1. The photo ID matches exactly (same photo, not a different one)
        // 2. The incoming photo is significantly larger (>1.5x) — indicating higher resolution
        // 3. The photo belongs to the same animal (guaranteed by the outer matching loop)
        // The photo ID match at line 308 (photoIndexes.get) ensures this is the SAME photo,
        // just at a different quality. We do NOT replace photos with different IDs.
        photos[index] = { ...photos[index], src: photo.src, signature: photo.signature || photos[index].signature || null };
        photosChanged = true;
      }
      // If photo.src exists but is smaller than current, keep current (no downgrade)
      // If photo IDs don't match, the photo is either new (added above) or belongs to a different animal (not processed here)
    });
    if (photosChanged) {
      const index = animals.findIndex(animal => animal.id === existing.id);
      animals[index] = { ...existing, photos, inHerd, herdEntryDate, herdExitDate };
      byId.set(existing.id, animals[index]);
    }
  });

  const records = [...current.records];
  const recordIds = new Set(records.map(record => record.id));
  const recordKeys = new Set(records.map(record => [record.animalId, record.type, record.date, record.details].join("\u0000")));
  incoming.records.forEach(record => {
    const animalId = animalIdMap.get(record.animalId) || record.animalId;
    const key = [animalId, record.type, record.date, record.details].join("\u0000");
    if (!recordIds.has(record.id) && !recordKeys.has(key)) {
      records.push({ ...record, animalId }); recordIds.add(record.id); recordKeys.add(key);
    }
  });
  const mergeById = <T extends { id: string }>(existing: T[], additions: T[] | undefined): T[] => {
    const result = [...existing]; const ids = new Set(result.map(item => item.id));
    (additions || []).forEach(item => { if (!ids.has(item.id)) { result.push(item); ids.add(item.id); } });
    return result;
  };
  const profile = { ...current.profile };
  (Object.keys(incoming.profile) as Array<keyof typeof incoming.profile>).forEach(key => {
    if (!String(profile[key] ?? "").trim() && incoming.profile[key] !== undefined) profile[key] = incoming.profile[key] as never;
  });
  return {
    ...current, animals, records, profile,
    documents: mergeById(current.documents, incoming.documents),
    locations: mergeById(current.locations, incoming.locations),
    recordCategories: mergeById(current.recordCategories || [], incoming.recordCategories),
    groupRecords: mergeById(current.groupRecords || [], incoming.groupRecords),
  };
}
