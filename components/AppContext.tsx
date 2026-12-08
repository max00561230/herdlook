"use client";

import { createContext, useContext, useState, useEffect, useRef, ReactNode } from "react";
import { AppData, Animal, Record, RecordCategory, ViewName, GroupRecord } from "@/lib/types";
import { blankData } from "@/lib/db";
import { uid, today, animalLabel, escapeHtml, importBackupForMerge, fileToDataUrl, buildImageSignature, compareSignatures, loadData, saveData, verifyPersisted, checkStorageAccess, discoverLegacyData, LegacyDataSource } from "@/lib/db";
import { activeRecordCategories, BUILT_IN_RECORD_CATEGORIES, lookupRecords, recordCategories, RecordLookupMatch } from "@/lib/recordLookup";
import { mergeMissingData } from "@/lib/recovery";

export interface AppContextType {
  data: AppData;
  view: ViewName;
  setView: (v: ViewName) => void;
  toast: string;
  setToast: (t: string) => void;
  storageError: string | null;
  // Helpers
  primaryPhoto: (a: Animal) => string;
  animalLabel: (a: Animal) => string;
  escapeHtml: (s: string) => string;
  // Animal CRUD
  animalModalOpen: boolean;
  setAnimalModalOpen: (v: boolean) => void;
  editAnimalId: string;
  animalCode: string; setAnimalCode: (v: string) => void;
  animalName: string; setAnimalName: (v: string) => void;
  animalSpecies: string; setAnimalSpecies: (v: string) => void;
  animalBreed: string; setAnimalBreed: (v: string) => void;
  animalSex: string; setAnimalSex: (v: string) => void;
  animalDob: string; setAnimalDob: (v: string) => void;
  animalTag: string; setAnimalTag: (v: string) => void;
  animalLocation: string; setAnimalLocation: (v: string) => void;
  animalMarkings: string; setAnimalMarkings: (v: string) => void;
  tempPhotos: Animal["photos"]; setTempPhotos: (v: Animal["photos"]) => void;
  photoInputRef: React.RefObject<HTMLInputElement | null>;
  lookupFileRef: React.RefObject<HTMLInputElement | null>;
  resetAnimalForm: () => void;
  openEditAnimal: (id: string) => void;
  saveAnimal: () => void;
  deleteAnimal: (id: string) => void;
  handlePhotoUpload: (files: FileList | null) => Promise<void>;
  // Inventory management
  addReason: string; setAddReason: (v: string) => void;
  addCustomReason: string; setAddCustomReason: (v: string) => void;
  addDate: string; setAddDate: (v: string) => void;
  addNotes: string; setAddNotes: (v: string) => void;
  removeReason: string; setRemoveReason: (v: string) => void;
  removeCustomReason: string; setRemoveCustomReason: (v: string) => void;
  removeDate: string; setRemoveDate: (v: string) => void;
  removeNotes: string; setRemoveNotes: (v: string) => void;
  returnDate: string; setReturnDate: (v: string) => void;
  returnReason: string; setReturnReason: (v: string) => void;
  returnCustomReason: string; setReturnCustomReason: (v: string) => void;
  returnNotes: string; setReturnNotes: (v: string) => void;
  removeFromHerd: (id: string) => void;
  returnToHerd: (id: string) => void;
  inventoryFilter: "active" | "removed" | "all"; setInventoryFilter: (v: "active" | "removed" | "all") => void;
  ambiguousInventory: string[];
  // Record CRUD
  recordModalOpen: boolean;
  setRecordModalOpen: (v: boolean) => void;
  recordAnimalId: string; setRecordAnimalId: (v: string) => void;
  recordType: string; setRecordType: (v: string) => void;
  recordDate: string; setRecordDate: (v: string) => void;
  recordFollowUp: string; setRecordFollowUp: (v: string) => void;
  recordDetails: string; setRecordDetails: (v: string) => void;
  recordTypeCategories: RecordCategory[];
  allRecordTypeCategories: RecordCategory[];
  recordTypeManagerOpen: boolean;
  setRecordTypeManagerOpen: (v: boolean) => void;
  createRecordCategory: () => void;
  renameRecordCategory: (id: string) => void;
  setRecordCategoryActive: (id: string, active: boolean) => void;
  openRecordModal: (aId?: string) => void;
  editRecordId: string;
  openEditRecord: (id: string) => void;
  saveRecord: () => void;
  deleteRecord: (id: string) => void;
  groupRecordModalOpen: boolean;
  setGroupRecordModalOpen: (v: boolean) => void;
  groupRecordAnimalIds: string[];
  setGroupRecordAnimalIds: (v: string[]) => void;
  groupRecordType: string; setGroupRecordType: (v: string) => void;
  groupRecordDate: string; setGroupRecordDate: (v: string) => void;
  groupRecordFollowUp: string; setGroupRecordFollowUp: (v: string) => void;
  groupRecordDetails: string; setGroupRecordDetails: (v: string) => void;
  openGroupRecordModal: () => void;
  saveGroupRecord: () => void;
  // Profile modal
  profileModalOpen: boolean;
  setProfileModalOpen: (v: boolean) => void;
  selectedAnimalId: string | null;
  setSelectedAnimalId: (v: string | null) => void;
  profileTab: string;
  setProfileTab: (v: string) => void;
  selectedAnimal: Animal | undefined;
  // Lookup
  lookupPreview: string;
  matchResults: { animal: Animal; score: number }[];
  handleLookup: (file: File) => Promise<void>;
  // Document
  documentTitle: string; setDocumentTitle: (v: string) => void;
  documentType: string; setDocumentType: (v: string) => void;
  documentAnimalId: string; setDocumentAnimalId: (v: string) => void;
  documentNotes: string; setDocumentNotes: (v: string) => void;
  docFileRef: React.RefObject<HTMLInputElement | null>;
  saveDocument: () => Promise<void>;
  deleteDocument: (id: string) => void;
  // Location
  locationName: string; setLocationName: (v: string) => void;
  locationType: string; setLocationType: (v: string) => void;
  locationLat: string; setLocationLat: (v: string) => void;
  locationLng: string; setLocationLng: (v: string) => void;
  locationNotes: string; setLocationNotes: (v: string) => void;
  saveLocation: () => void;
  deleteLocation: (id: string) => void;
  // Owner
  ownerName: string; setOwnerName: (v: string) => void;
  farmName: string; setFarmName: (v: string) => void;
  ownerPhone: string; setOwnerPhone: (v: string) => void;
  ownerEmail: string; setOwnerEmail: (v: string) => void;
  farmAddress: string; setFarmAddress: (v: string) => void;
  farmType: string; setFarmType: (v: string) => void;
  vetInfo: string; setVetInfo: (v: string) => void;
  farmNotes: string; setFarmNotes: (v: string) => void;
  saveOwner: () => void;
  // Settings
  newPin: string; setNewPin: (v: string) => void;
  confirmPin: string; setConfirmPin: (v: string) => void;
  savePin: () => void;
  seedDemo: () => void;
  clearData: () => void;
  handleImportBackup: () => Promise<void>;
  importFileRef: React.RefObject<HTMLInputElement | null>;
  // Herd search
  herdSearch: string; setHerdSearch: (v: string) => void;
  speciesFilter: string; setSpeciesFilter: (v: string) => void;
  filteredAnimals: Animal[];
  quickLookupMode: "animal" | "record"; setQuickLookupMode: (v: "animal" | "record") => void;
  recordLookupCategory: string; setRecordLookupCategory: (v: string) => void;
  recordLookupFrom: string; setRecordLookupFrom: (v: string) => void;
  recordLookupTo: string; setRecordLookupTo: (v: string) => void;
  recordLookupResults: RecordLookupMatch[];
  recordLookupCategories: { id: string; name: string }[];
  recordLookupError: string;
  clearRecordLookup: () => void;
  // Record search
  recordSearch: string; setRecordSearch: (v: string) => void;
  recordTypeFilter: string; setRecordTypeFilter: (v: string) => void;
  filteredRecords: Record[];
  // Stats
  photoCount: number;
  dueSoon: number;
  // Lock
  locked: boolean;
  setLocked: (v: boolean) => void;
  pinInput: string; setPinInput: (v: string) => void;
  pinError: boolean;
  loading: boolean;
  setPinError: (v: boolean) => void;
  recoverySources: LegacyDataSource[];
  recoverLegacyHerd: () => Promise<void>;
}

const AppContext = createContext<AppContextType | null>(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(blankData);
  const [loading, setLoading] = useState(true);
  const [recoverySources, setRecoverySources] = useState<LegacyDataSource[]>([]);
  const [view, setView] = useState<ViewName>("dashboard");
  const [toast, setToast] = useState("");
  const [locked, setLocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  const [animalModalOpen, setAnimalModalOpen] = useState(false);
  const [editAnimalId, setEditAnimalId] = useState("");
  const [animalCode, setAnimalCode] = useState("");
  const [animalName, setAnimalName] = useState("");
  const [animalSpecies, setAnimalSpecies] = useState("Cattle");
  const [animalBreed, setAnimalBreed] = useState("");
  const [animalSex, setAnimalSex] = useState("");
  const [animalDob, setAnimalDob] = useState("");
  const [animalTag, setAnimalTag] = useState("");
  const [animalLocation, setAnimalLocation] = useState("");
  const [animalMarkings, setAnimalMarkings] = useState("");
  const [tempPhotos, setTempPhotos] = useState<Animal["photos"]>([]);

  // Inventory management state
  const [addReason, setAddReason] = useState("Birth");
  const [addCustomReason, setAddCustomReason] = useState("");
  const [addDate, setAddDate] = useState(today());
  const [addNotes, setAddNotes] = useState("");
  const [removeReason, setRemoveReason] = useState("");
  const [removeCustomReason, setRemoveCustomReason] = useState("");
  const [removeDate, setRemoveDate] = useState(today());
  const [removeNotes, setRemoveNotes] = useState("");
  const [returnDate, setReturnDate] = useState(today());
  const [returnReason, setReturnReason] = useState("Transfer In");
  const [returnCustomReason, setReturnCustomReason] = useState("");
  const [returnNotes, setReturnNotes] = useState("");
  const [inventoryFilter, setInventoryFilter] = useState<"active" | "removed" | "all">("active");

  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [editRecordId, setEditRecordId] = useState("");
  const [recordAnimalId, setRecordAnimalId] = useState("");
  const [recordType, setRecordType] = useState("Health");
  const [recordDate, setRecordDate] = useState(today());
  const [recordFollowUp, setRecordFollowUp] = useState("");
  const [recordDetails, setRecordDetails] = useState("");
  const [recordTypeManagerOpen, setRecordTypeManagerOpen] = useState(false);
  const [groupRecordModalOpen, setGroupRecordModalOpen] = useState(false);
  const [groupRecordAnimalIds, setGroupRecordAnimalIds] = useState<string[]>([]);
  const [groupRecordType, setGroupRecordType] = useState("health");
  const [groupRecordDate, setGroupRecordDate] = useState(today());
  const [groupRecordFollowUp, setGroupRecordFollowUp] = useState("");
  const [groupRecordDetails, setGroupRecordDetails] = useState("");

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [selectedAnimalId, setSelectedAnimalId] = useState<string | null>(null);
  const [profileTab, setProfileTab] = useState("overview");

  const [lookupPreview, setLookupPreview] = useState("");
  const [matchResults, setMatchResults] = useState<{ animal: Animal; score: number }[]>([]);

  const [herdSearch, setHerdSearch] = useState("");
  const [speciesFilter, setSpeciesFilter] = useState("");
  const [quickLookupMode, setQuickLookupMode] = useState<"animal" | "record">("animal");
  const [recordLookupCategory, setRecordLookupCategory] = useState("");
  const [recordLookupFrom, setRecordLookupFrom] = useState("");
  const [recordLookupTo, setRecordLookupTo] = useState("");
  const [recordSearch, setRecordSearch] = useState("");
  const [recordTypeFilter, setRecordTypeFilter] = useState("");

  const [ownerName, setOwnerName] = useState("");
  const [farmName, setFarmName] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [farmAddress, setFarmAddress] = useState("");
  const [farmType, setFarmType] = useState("");
  const [vetInfo, setVetInfo] = useState("");
  const [farmNotes, setFarmNotes] = useState("");

  const [documentTitle, setDocumentTitle] = useState("");
  const [documentType, setDocumentType] = useState("Vet / Health");
  const [documentAnimalId, setDocumentAnimalId] = useState("");
  const [documentNotes, setDocumentNotes] = useState("");

  const [locationName, setLocationName] = useState("");
  const [locationType, setLocationType] = useState("Pasture");
  const [locationLat, setLocationLat] = useState("");
  const [locationLng, setLocationLng] = useState("");
  const [locationNotes, setLocationNotes] = useState("");

  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");

  const photoInputRef = useRef<HTMLInputElement>(null);
  const lookupFileRef = useRef<HTMLInputElement>(null);
  const docFileRef = useRef<HTMLInputElement>(null);
  const importFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadData()
      .then(d => { setData(d); setLoading(false); if (d.security?.pin) setLocked(true); })
      .catch((err) => {
        // Storage access FAILED — do NOT start with blank data (would overwrite on next save).
        // Instead, show the user an error and block data-changing operations.
        const reason = (err as Error)?.message || "Could not access local storage.";
        setStorageError(reason);
        setLoading(false);
        setData(blankData);
        setToast("⚠️ Could not load your saved data. Do NOT add or edit animals — your existing data may be at risk. Try restarting the app or using a different browser.");
        setTimeout(() => setToast(""), 8000);
      });
    discoverLegacyData().then(setRecoverySources).catch(() => {});
  }, []);
  // These form fields mirror the persisted owner profile when a backup is loaded.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { const p = data.profile; setOwnerName(p.ownerName||""); setFarmName(p.farmName||""); setOwnerPhone(p.ownerPhone||""); setOwnerEmail(p.ownerEmail||""); setFarmAddress(p.farmAddress||""); setFarmType(p.farmType||""); setVetInfo(p.vetInfo||""); setFarmNotes(p.farmNotes||""); }, [data.profile]);

  const save = (nd: AppData, msg?: string) => {
    // Block saves when storage is known to be unavailable to prevent blank-data overwrite
    if (storageError) {
      alert(
        `SAVE BLOCKED — local storage is not accessible.\n\n` +
        `Error: ${storageError}\n\n` +
        `Your data was NOT saved. Do NOT continue making changes.\n` +
        `Try restarting the app or using a different browser.\n` +
        `If this persists, export a backup from a working device first.`
      );
      return;
    }
    const previousData = data;
    setData(nd);
    saveData(nd)
      .then(() => { if (msg) { setToast(msg); setTimeout(() => setToast(""), 2500); } })
      .catch((err) => {
        // Revert to previous data so UI matches what's actually persisted
        setData(previousData);
        const reason = (err as Error)?.message || String(err);
        const isQuota = reason.toLowerCase().includes("quota") || reason.toLowerCase().includes("abort");
        alert(
          `SAVE FAILED — your data was NOT saved.\n\n` +
          `Reason: ${reason}\n\n` +
          (isQuota ? `This device may not have enough storage space.\n\n` : ``) +
          `Your previous data has been restored. Please try again.\n` +
          `If this keeps happening, export a backup before making further changes.`
        );
      });
  };

  const primaryPhoto = (a: Animal) => a.photos?.[0]?.src || "";
  const photoCount = data.animals.reduce((n, a) => n + (a.photos?.length || 0), 0);
  const dueSoon = data.records.filter(r => { if (!r.followUp) return false; const diff = (new Date(r.followUp).getTime() - new Date(today()).getTime()) / 86400000; return diff >= 0 && diff <= 14; }).length;

  /** Determine inventory status for an animal from historical records.
   *  MUST be declared before filteredAnimals and ambiguousInventory, which call it. */
  const determineInventoryStatus = (animal: Animal, records: Record[]): { inHerd: boolean; entryDate?: string; exitDate?: string; ambiguous: boolean } => {
    // If the animal already has an explicit inHerd field, respect it.
    if (typeof animal.inHerd === "boolean") {
      return { inHerd: animal.inHerd, entryDate: animal.herdEntryDate, exitDate: animal.herdExitDate, ambiguous: false };
    }
    // For backward compatibility: determine from historical records.
    const animalRecords = records.filter(r => r.animalId === animal.id);
    const addedRecords = animalRecords.filter(r => {
      const t = (r.type || "").toLowerCase();
      return t === "added to herd" || r.categoryId === "added-to-herd";
    }).sort((a, b) => (a.date || "").localeCompare(b.date || ""));
    const removedRecords = animalRecords.filter(r => {
      const t = (r.type || "").toLowerCase();
      return t === "removed from herd" || r.categoryId === "removed-from-herd";
    }).sort((a, b) => (a.date || "").localeCompare(b.date || ""));

    // No removal records → animal is active.
    if (removedRecords.length === 0) {
      return { inHerd: true, entryDate: addedRecords[0]?.date, ambiguous: false };
    }

    // Has removal records. Check if any added record is LATER than the latest removal.
    const lastRemovedDate = removedRecords[removedRecords.length - 1]?.date || "";
    const hasLaterAdd = addedRecords.some(r => (r.date || "") > lastRemovedDate);
    if (hasLaterAdd) {
      return { inHerd: true, entryDate: addedRecords[addedRecords.length - 1]?.date, ambiguous: false };
    }

    // Check if the removal reason indicates a duplicate-entry correction.
    // "Duplicate entry" / "Duplicate Entry" removals should NOT mark a legitimate
    // animal as removed — they were corrections for data duplication, not real removals.
    const duplicateRemovals = removedRecords.filter(r => {
      const details = (r.details || "").toLowerCase();
      const reason = (r.reason || "").toLowerCase();
      return details.includes("duplicate") || reason.includes("duplicate");
    });
    // If ALL removal records are duplicate-entry corrections, the animal is still active.
    if (duplicateRemovals.length === removedRecords.length && addedRecords.length > 0) {
      return { inHerd: true, entryDate: addedRecords[0]?.date, ambiguous: false };
    }

    // If there are non-duplicate removals and no later adds, the animal is removed.
    // But if there's ambiguity (e.g., same-date add+remove, or only duplicate-removals with no adds),
    // flag it for owner review.
    const realRemovals = removedRecords.filter(r => !duplicateRemovals.includes(r));
    if (realRemovals.length === 0 && addedRecords.length === 0) {
      // Only duplicate-removal records, no add records — ambiguous
      return { inHerd: true, ambiguous: true };
    }
    if (realRemovals.length > 0) {
      return { inHerd: false, entryDate: addedRecords[0]?.date, exitDate: realRemovals[realRemovals.length - 1]?.date, ambiguous: false };
    }
    return { inHerd: true, entryDate: addedRecords[0]?.date, ambiguous: false };
  };

  const filteredAnimals = data.animals.filter(a => {
    const hay = [a.code, a.name, a.species, a.breed, a.sex, a.dob, a.tag, a.location, a.markings].join(" ").toLowerCase();
    const matchesSearch = (!herdSearch || hay.includes(herdSearch.toLowerCase())) && (!speciesFilter || a.species === speciesFilter);
    // Inventory filter
    const status = determineInventoryStatus(a, data.records);
    const matchesInventory =
      inventoryFilter === "all" ||
      (inventoryFilter === "active" && status.inHerd) ||
      (inventoryFilter === "removed" && !status.inHerd);
    return matchesSearch && matchesInventory;
  });
  const filteredRecords = data.records.slice().reverse().filter(r => { const a = data.animals.find(x => x.id === r.animalId); const hay = [r.type, r.date, r.followUp, r.details, a ? animalLabel(a) : ""].join(" ").toLowerCase(); const categoryId = r.type.toLowerCase() === "weaned" || r.type.toLowerCase() === "weaning" ? "weaning" : r.categoryId || r.type.toLowerCase().replace(/[\s_/-]+/g, ""); return (!recordSearch || hay.includes(recordSearch.toLowerCase())) && (!recordTypeFilter || categoryId === recordTypeFilter); });
  const allRecordTypeCategories = recordCategories(data.records, data.recordCategories || []);
  const recordTypeCategories = activeRecordCategories(data.records, data.recordCategories || []);
  const recordLookupError = recordLookupFrom && recordLookupTo && recordLookupFrom > recordLookupTo
    ? "The From date cannot be later than the To date."
    : "";
  const recordLookupResults = recordLookupCategory && !recordLookupError
    ? lookupRecords(data.animals, data.records, recordLookupCategory, recordLookupFrom, recordLookupTo)
    : [];
  const selectedAnimal = data.animals.find(a => a.id === selectedAnimalId);

  const resetAnimalForm = () => { setEditAnimalId(""); setAnimalCode(""); setAnimalName(""); setAnimalSpecies("Cattle"); setAnimalBreed(""); setAnimalSex(""); setAnimalDob(""); setAnimalTag(""); setAnimalLocation(""); setAnimalMarkings(""); setTempPhotos([]); setAddReason("Birth"); setAddCustomReason(""); setAddDate(today()); setAddNotes(""); };
  const openEditAnimal = (id: string) => { const a = data.animals.find(x => x.id === id); if (!a) return; setEditAnimalId(a.id); setAnimalCode(a.code); setAnimalName(a.name); setAnimalSpecies(a.species); setAnimalBreed(a.breed); setAnimalSex(a.sex); setAnimalDob(a.dob); setAnimalTag(a.tag); setAnimalLocation(a.location); setAnimalMarkings(a.markings); setTempPhotos(a.photos ? structuredClone(a.photos) : []); setAnimalModalOpen(true); };

  /** Compute ambiguous inventory statuses for all animals. */
  const ambiguousInventory: string[] = data.animals
    .filter(a => determineInventoryStatus(a, data.records).ambiguous)
    .map(a => a.id);

  const saveAnimal = () => {
    const id = editAnimalId || uid();
    const existing = data.animals.find(a => a.id === id);
    const now = new Date().toISOString();

    // Validate required reason for new animals
    if (!existing && !addReason) {
      alert("Please select a reason for adding this animal to the herd.");
      return;
    }
    if (!existing && addReason === "Other" && !addCustomReason.trim()) {
      alert("Please enter a custom reason for adding this animal.");
      return;
    }

    const animal: Animal = {
      id,
      code: animalCode,
      name: animalName,
      species: animalSpecies,
      breed: animalBreed,
      sex: animalSex,
      dob: animalDob,
      tag: animalTag,
      location: animalLocation,
      markings: animalMarkings,
      photos: tempPhotos,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      inHerd: existing ? existing.inHerd : true,
      herdEntryDate: existing ? existing.herdEntryDate : addDate,
      herdExitDate: existing ? existing.herdExitDate : undefined,
    };
    const animals = existing ? data.animals.map(a => a.id === id ? animal : a) : [...data.animals, animal];

    // For new animals: automatically create an "Added to Herd" record.
    // Prevent duplicates: check if an Added to Herd record already exists for this animal+date.
    let records = data.records;
    if (!existing) {
      const reasonText = addReason === "Other" ? addCustomReason.trim() : addReason;
      const detailsParts = [`Reason: ${reasonText}`];
      if (addNotes.trim()) detailsParts.push(addNotes.trim());
      const newRecord: Record = {
        id: uid(),
        animalId: id,
        type: "Added to Herd",
        categoryId: "added-to-herd",
        date: addDate,
        followUp: "",
        details: detailsParts.join("; "),
        reason: addReason,
        customReason: addReason === "Other" ? addCustomReason.trim() : "",
        inventoryNotes: addNotes.trim(),
        createdAt: now,
      };
      // Duplicate prevention: check for existing Added to Herd record for this animal on this date
      const duplicateExists = data.records.some(r =>
        r.animalId === id &&
        r.type === "Added to Herd" &&
        r.date === addDate
      );
      if (!duplicateExists) {
        records = [...data.records, newRecord];
      }
    }

    save({ ...data, animals, records }, "Animal saved");
    resetAnimalForm();
    setAnimalModalOpen(false);
  };

  const deleteAnimal = (id: string) => { if (!confirm("Delete this animal and its records? This permanently removes the animal profile, photos, and all historical records.")) return; save({ ...data, animals: data.animals.filter(a => a.id !== id), records: data.records.filter(r => r.animalId !== id) }, "Animal deleted"); };

  /** Remove an animal from active inventory without deleting its profile or records. */
  const removeFromHerd = (id: string) => {
    const animal = data.animals.find(a => a.id === id);
    if (!animal) return;
    if (animal.inHerd === false) {
      alert("This animal is already removed from the herd.");
      return;
    }
    // Validate required reason
    if (!removeReason) {
      alert("Please select a reason for removing this animal from the herd.");
      return;
    }
    if (removeReason === "Other" && !removeCustomReason.trim()) {
      alert("Please enter a custom reason for removing this animal.");
      return;
    }
    const now = new Date().toISOString();
    const reasonText = removeReason === "Other" ? removeCustomReason.trim() : removeReason;
    const detailsParts = [`Reason: ${reasonText}`];
    if (removeNotes.trim()) detailsParts.push(removeNotes.trim());

    const newRecord: Record = {
      id: uid(),
      animalId: id,
      type: "Removed from Herd",
      categoryId: "removed-from-herd",
      date: removeDate,
      followUp: "",
      details: detailsParts.join("; "),
      reason: removeReason,
      customReason: removeReason === "Other" ? removeCustomReason.trim() : "",
      inventoryNotes: removeNotes.trim(),
      createdAt: now,
    };

    const animals = data.animals.map(a =>
      a.id === id
        ? { ...a, inHerd: false, herdExitDate: removeDate, updatedAt: now }
        : a
    );
    const records = [...data.records, newRecord];
    save({ ...data, animals, records }, "Animal removed from herd");
    // Reset remove form fields
    setRemoveReason(""); setRemoveCustomReason(""); setRemoveDate(today()); setRemoveNotes("");
  };

  /** Return a previously removed animal to the active herd. */
  const returnToHerd = (id: string) => {
    const animal = data.animals.find(a => a.id === id);
    if (!animal) return;
    if (animal.inHerd !== false) {
      alert("This animal is already in the active herd.");
      return;
    }

    // Check if the animal was removed due to death — safeguard against inappropriate reactivation.
    const removalRecords = data.records.filter(r =>
      r.animalId === id && (r.type === "Removed from Herd" || r.categoryId === "removed-from-herd")
    );
    const deathRemoval = removalRecords.some(r => {
      const reason = (r.reason || "").toLowerCase();
      const details = (r.details || "").toLowerCase();
      return reason === "death" || details.includes("death");
    });
    if (deathRemoval) {
      if (!confirm("This animal was recorded as deceased. Are you sure you want to return it to the active herd? This should only be done to correct an erroneous death record.")) {
        return;
      }
    }

    // Validate required reason
    if (!returnReason) {
      alert("Please select a reason for returning this animal to the herd.");
      return;
    }
    if (returnReason === "Other" && !returnCustomReason.trim()) {
      alert("Please enter a custom reason for returning this animal.");
      return;
    }

    const now = new Date().toISOString();
    const reasonText = returnReason === "Other" ? returnCustomReason.trim() : returnReason;
    const detailsParts = [`Reason: ${reasonText}`];
    if (returnNotes.trim()) detailsParts.push(returnNotes.trim());

    const newRecord: Record = {
      id: uid(),
      animalId: id,
      type: "Added to Herd",
      categoryId: "added-to-herd",
      date: returnDate,
      followUp: "",
      details: detailsParts.join("; "),
      reason: returnReason,
      customReason: returnReason === "Other" ? returnCustomReason.trim() : "",
      inventoryNotes: returnNotes.trim(),
      createdAt: now,
    };

    const animals = data.animals.map(a =>
      a.id === id
        ? { ...a, inHerd: true, herdEntryDate: returnDate, herdExitDate: undefined, updatedAt: now }
        : a
    );
    const records = [...data.records, newRecord];
    save({ ...data, animals, records }, "Animal returned to herd");
    // Reset return form fields
    setReturnDate(today()); setReturnReason("Transfer In"); setReturnCustomReason(""); setReturnNotes("");
  };

  const handlePhotoUpload = async (files: FileList | null) => { if (!files) return; const np = [...tempPhotos]; for (const file of Array.from(files)) { const src = await fileToDataUrl(file); const signature = await buildImageSignature(src).catch(() => null); np.push({ id: uid(), src, angle: "Reference", signature, createdAt: new Date().toISOString() }); } setTempPhotos(np); };

  const openRecordModal = (aId?: string) => { if (!data.animals.length) { alert("Add an animal first."); return; } setEditRecordId(""); setRecordAnimalId(aId || data.animals[0].id); setRecordType("health"); setRecordDate(today()); setRecordFollowUp(""); setRecordDetails(""); setRecordModalOpen(true); };
  const openEditRecord = (id: string) => {
    const record = data.records.find(item => item.id === id);
    if (!record) return;
    setEditRecordId(record.id);
    setRecordAnimalId(record.animalId);
    setRecordType(record.categoryId || (record.type.toLowerCase() === "weaned" ? "weaning" : record.type.toLowerCase()));
    setRecordDate(record.date);
    setRecordFollowUp(record.followUp || "");
    setRecordDetails(record.details || "");
    setRecordModalOpen(true);
  };
  const saveRecord = () => {
    const category = recordTypeCategories.find(item => item.id === recordType) || recordTypeCategories[0];
    if (!category) { alert("Create or select a record type first."); return; }
    const type = category.id === "weaning" ? "Weaned" : category.name;
    const existing = editRecordId ? data.records.find(item => item.id === editRecordId) : undefined;
    const nextRecord: Record = { id: editRecordId || uid(), animalId: recordAnimalId, type, categoryId: category.id, date: recordDate, followUp: recordFollowUp, details: recordDetails, createdAt: existing?.createdAt || new Date().toISOString() };
    const records = existing ? data.records.map(item => item.id === editRecordId ? nextRecord : item) : [...data.records, nextRecord];
    save({ ...data, records }, existing ? "Record updated" : "Record saved"); setRecordModalOpen(false); setEditRecordId("");
  };
  const openGroupRecordModal = () => {
    if (!data.animals.length) { alert("Add an animal first."); return; }
    setGroupRecordAnimalIds([]); setGroupRecordType("health"); setGroupRecordDate(today()); setGroupRecordFollowUp(""); setGroupRecordDetails(""); setGroupRecordModalOpen(true);
  };
  const saveGroupRecord = () => {
    const category = recordTypeCategories.find(item => item.id === groupRecordType) || recordTypeCategories[0];
    if (!category || !groupRecordAnimalIds.length) { alert("Select at least one animal and a record type."); return; }
    const type = category.id === "weaning" ? "Weaned" : category.name;
    const groupId = uid();
    const createdAt = new Date().toISOString();
    const records: Record[] = groupRecordAnimalIds.map(animalId => ({ id: uid(), animalId, type, categoryId: category.id, date: groupRecordDate, followUp: groupRecordFollowUp, details: groupRecordDetails, createdAt }));
    const groupRecord: GroupRecord = { id: groupId, animalIds: [...groupRecordAnimalIds], type, categoryId: category.id, date: groupRecordDate, followUp: groupRecordFollowUp, details: groupRecordDetails, createdAt };
    save({ ...data, records: [...data.records, ...records], groupRecords: [...(data.groupRecords || []), groupRecord] }, "Group record saved");
    setGroupRecordModalOpen(false);
  };
  const createRecordCategory = () => {
    const name = window.prompt("New record type name");
    const trimmed = name?.trim() || "";
    if (!trimmed) return;
    if (allRecordTypeCategories.some(category => category.name.trim().toLowerCase() === trimmed.toLowerCase())) { alert("That record type already exists."); return; }
    const now = new Date().toISOString();
    const category: RecordCategory = { id: `custom-record-${uid()}`, name: trimmed, active: true, createdAt: now, updatedAt: now };
    save({ ...data, recordCategories: [...(data.recordCategories || []), category] }, `${trimmed} record type created`);
  };
  const renameRecordCategory = (id: string) => {
    if (BUILT_IN_RECORD_CATEGORIES.some(category => category.id === id)) { alert("Built-in record types are protected."); return; }
    const existing = (data.recordCategories || []).find(category => category.id === id);
    if (!existing) return;
    const name = window.prompt("Rename record type", existing.name);
    const trimmed = name?.trim() || "";
    if (!trimmed || trimmed === existing.name) return;
    if (allRecordTypeCategories.some(category => category.id !== id && category.name.trim().toLowerCase() === trimmed.toLowerCase())) { alert("That record type already exists."); return; }
    const updatedAt = new Date().toISOString();
    save({ ...data, recordCategories: (data.recordCategories || []).map(category => category.id === id ? { ...category, name: trimmed, updatedAt } : category) }, `${trimmed} record type renamed`);
  };
  const setRecordCategoryActive = (id: string, active: boolean) => {
    if (BUILT_IN_RECORD_CATEGORIES.some(category => category.id === id)) { alert("Built-in record types are protected."); return; }
    save({ ...data, recordCategories: (data.recordCategories || []).map(category => category.id === id ? { ...category, active, updatedAt: new Date().toISOString() } : category) }, active ? "Record type reactivated" : "Record type deactivated");
  };
  const deleteRecord = (id: string) => { if (!confirm("Delete this record?")) return; save({ ...data, records: data.records.filter(r => r.id !== id) }, "Record deleted"); };
  const clearRecordLookup = () => { setRecordLookupCategory(""); setRecordLookupFrom(""); setRecordLookupTo(""); };

  const handleLookup = async (file: File) => { const src = await fileToDataUrl(file); setLookupPreview(src); setMatchResults([]); const sig = await buildImageSignature(src).catch(() => null); if (!sig) return; const matches = data.animals.map(a => { const scores = (a.photos || []).map(p => compareSignatures(sig, p.signature)); const best = scores.length ? Math.max(...scores) : 0; return { animal: a, score: best }; }).filter(m => m.score > 0).sort((a, b) => b.score - a.score).slice(0, 3); setMatchResults(matches); };

  const handleImportBackup = async () => {
    const file = importFileRef.current?.files?.[0];
    if (!file) { alert("Choose a backup file first."); return; }
    if (storageError) {
      alert(
        `RECOVERY BLOCKED — local storage is not accessible.\n\n` +
        `Error: ${storageError}\n\n` +
        `Recovery cannot proceed because data cannot be saved to this device.\n` +
        `Try restarting the app or using a different browser.`
      );
      return;
    }
    const previousData = data;
    let result: AppData | null;
    try {
      result = await importBackupForMerge(file, data);
    } catch (err) {
      const reason = (err as Error)?.message || String(err);
      alert(
        `RECOVERY FAILED — an unexpected error occurred.\n\n` +
        `Error: ${reason}\n\n` +
        `Your existing data has not been changed.`
      );
      return;
    }
    if (result) {
      setData(result);
      saveData(result)
        .then(async () => {
          const verified = await verifyPersisted(result);
          if (verified) {
            setToast("Recovery successful — data saved and verified.");
            setTimeout(() => setToast(""), 3500);
          } else {
            // Data was written but verification failed — warn user
            setToast("Recovery saved but verification incomplete. Please reload to confirm.");
            setTimeout(() => setToast(""), 5000);
          }
          setLocked(false);
        })
        .catch((err) => {
          // Revert UI to previous data since save failed
          setData(previousData);
          const reason = (err as Error)?.message || String(err);
          const isQuota = reason.toLowerCase().includes("quota") || reason.toLowerCase().includes("abort");
          alert(
            `RECOVERY FAILED — data was NOT saved to this device.\n\n` +
            `Reason: ${reason}\n\n` +
            (isQuota
              ? `This device may not have enough storage for all the photographs.\n` +
                `Try the "Data Only" backup (no photos) or a smaller "Compact" backup.\n\n`
              : ``) +
            `Your previous data has been restored. No changes were made.`
          );
        });
    }
  };
  const saveDocument = async () => { const file = docFileRef.current?.files?.[0]; if (!file) { alert("Choose a file."); return; } if (!documentTitle.trim()) { alert("Enter a title."); return; } const src = await fileToDataUrl(file); save({ ...data, documents: [...data.documents, { id: uid(), title: documentTitle, type: documentType, animalId: documentAnimalId, fileName: file.name, mimeType: file.type || "application/octet-stream", src, notes: documentNotes, createdAt: new Date().toISOString() }] }, "Document saved"); setDocumentTitle(""); setDocumentType("Vet / Health"); setDocumentAnimalId(""); setDocumentNotes(""); };
  const deleteDocument = (id: string) => { if (!confirm("Delete this document?")) return; save({ ...data, documents: data.documents.filter(d => d.id !== id) }, "Document deleted"); };

  const saveLocation = () => { if (!locationName.trim()) { alert("Enter a location name."); return; } save({ ...data, locations: [...data.locations, { id: uid(), name: locationName, type: locationType, lat: locationLat, lng: locationLng, notes: locationNotes, createdAt: new Date().toISOString() }] }, "Location saved"); setLocationName(""); setLocationType("Pasture"); setLocationLat(""); setLocationLng(""); setLocationNotes(""); };
  const deleteLocation = (id: string) => { if (!confirm("Delete this location?")) return; save({ ...data, locations: data.locations.filter(l => l.id !== id) }, "Location deleted"); };

  const saveOwner = () => { save({ ...data, profile: { ownerName, farmName, ownerPhone, ownerEmail, farmAddress, farmType, vetInfo, farmNotes, updatedAt: new Date().toISOString() } }, "Owner/Farm info saved"); };
  const savePin = () => { if (!newPin || newPin.length < 4) { alert("Use at least 4 characters."); return; } if (newPin !== confirmPin) { alert("PIN confirmation does not match."); return; } save({ ...data, security: { pin: newPin } }, "PIN saved"); setNewPin(""); setConfirmPin(""); };
  const seedDemo = () => { if (!confirm("Load demo herd data?")) return; const cowId = uid(), horseId = uid(); save({ ...data, animals: [...data.animals, { id: cowId, code: "Cow #17", name: "Maple", species: "Cattle", breed: "Angus Cross", sex: "Female", dob: "2023-04-15", tag: "RFID-0017", location: "North Pasture", markings: "Black cow with small white forehead mark. Yellow left ear tag.", photos: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, { id: horseId, code: "H-024", name: "Daisy", species: "Horse", breed: "Quarter Horse", sex: "Mare", dob: "2018", tag: "Microchip-7781", location: "Barn 2", markings: "Chestnut mare with white blaze and two rear socks.", photos: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }], records: [...data.records, { id: uid(), animalId: cowId, type: "Health", date: today(), followUp: "", details: "Routine health check. No issues noted.", createdAt: new Date().toISOString() }, { id: uid(), animalId: horseId, type: "Weight", date: today(), followUp: "", details: "Estimated 1,050 lb by tape. Good body condition.", createdAt: new Date().toISOString() }], profile: { ownerName: "Demo Owner", farmName: "HerdLook Demo Farm", ownerPhone: "(555) 010-1234", ownerEmail: "owner@example.com", farmAddress: "100 Pasture Road, Demo, NC", farmType: "Cattle and horses", vetInfo: "Demo Veterinary Clinic", farmNotes: "Sample data for testing only." }, locations: [...data.locations, { id: uid(), name: "North Pasture", type: "Pasture", lat: "", lng: "", notes: "Primary cattle pasture.", createdAt: new Date().toISOString() }, { id: uid(), name: "Barn 2", type: "Barn", lat: "", lng: "", notes: "Horse stalls.", createdAt: new Date().toISOString() }] }, "Demo data loaded"); };
  const clearData = () => { if (!confirm("Clear all HerdLook data?")) return; save({ ...blankData, security: { pin: "" } }, "All data cleared"); setLocked(false); };
  const recoverLegacyHerd = async () => {
    const sources = await discoverLegacyData();
    const candidate = sources.find(source => source.data && (source.data.animals.length || source.data.records.length));
    if (!candidate?.data) {
      setToast("No legacy HerdLook data was found.");
      setTimeout(() => setToast(""), 3000);
      return;
    }
    const merged = mergeMissingData(data, candidate.data);
    const previousData = data;
    setData(merged);
    try {
      await saveData(merged);
      setRecoverySources(sources);
      setToast(`Recovered ${candidate.data.animals.length} animals from ${candidate.source}.`);
      setTimeout(() => setToast(""), 3500);
    } catch (err) {
      setData(previousData);
      const reason = (err as Error)?.message || String(err);
      alert(
        `LEGACY RECOVERY FAILED — data was NOT saved.\n\n` +
        `Reason: ${reason}\n\n` +
        `Your previous data has been restored.`
      );
    }
  };

  const ctx: AppContextType = {
    data, view, setView, toast, setToast, storageError,
    primaryPhoto, animalLabel, escapeHtml,
    animalModalOpen, setAnimalModalOpen, editAnimalId, animalCode, setAnimalCode, animalName, setAnimalName, animalSpecies, setAnimalSpecies, animalBreed, setAnimalBreed, animalSex, setAnimalSex, animalDob, setAnimalDob, animalTag, setAnimalTag, animalLocation, setAnimalLocation, animalMarkings, setAnimalMarkings, tempPhotos, setTempPhotos, photoInputRef, lookupFileRef, resetAnimalForm, openEditAnimal, saveAnimal, deleteAnimal, handlePhotoUpload,
    addReason, setAddReason, addCustomReason, setAddCustomReason, addDate, setAddDate, addNotes, setAddNotes,
    removeReason, setRemoveReason, removeCustomReason, setRemoveCustomReason, removeDate, setRemoveDate, removeNotes, setRemoveNotes,
    returnDate, setReturnDate, returnReason, setReturnReason, returnCustomReason, setReturnCustomReason, returnNotes, setReturnNotes,
    removeFromHerd, returnToHerd, inventoryFilter, setInventoryFilter, ambiguousInventory,
    recordModalOpen, setRecordModalOpen, recordAnimalId, setRecordAnimalId, recordType, setRecordType, recordDate, setRecordDate, recordFollowUp, setRecordFollowUp, recordDetails, setRecordDetails, recordTypeCategories, allRecordTypeCategories, recordTypeManagerOpen, setRecordTypeManagerOpen, createRecordCategory, renameRecordCategory, setRecordCategoryActive, openRecordModal, editRecordId, openEditRecord, saveRecord, deleteRecord, groupRecordModalOpen, setGroupRecordModalOpen, groupRecordAnimalIds, setGroupRecordAnimalIds, groupRecordType, setGroupRecordType, groupRecordDate, setGroupRecordDate, groupRecordFollowUp, setGroupRecordFollowUp, groupRecordDetails, setGroupRecordDetails, openGroupRecordModal, saveGroupRecord,
    profileModalOpen, setProfileModalOpen, selectedAnimalId, setSelectedAnimalId, profileTab, setProfileTab, selectedAnimal,
    lookupPreview, matchResults, handleLookup,
    documentTitle, setDocumentTitle, documentType, setDocumentType, documentAnimalId, setDocumentAnimalId, documentNotes, setDocumentNotes, docFileRef, saveDocument, deleteDocument,
    locationName, setLocationName, locationType, setLocationType, locationLat, setLocationLat, locationLng, setLocationLng, locationNotes, setLocationNotes, saveLocation, deleteLocation,
    ownerName, setOwnerName, farmName, setFarmName, ownerPhone, setOwnerPhone, ownerEmail, setOwnerEmail, farmAddress, setFarmAddress, farmType, setFarmType, vetInfo, setVetInfo, farmNotes, setFarmNotes, saveOwner,
    newPin, setNewPin, confirmPin, setConfirmPin, savePin, seedDemo, clearData, handleImportBackup, importFileRef,
    herdSearch, setHerdSearch, speciesFilter, setSpeciesFilter, filteredAnimals,
    quickLookupMode, setQuickLookupMode, recordLookupCategory, setRecordLookupCategory, recordLookupFrom, setRecordLookupFrom, recordLookupTo, setRecordLookupTo, recordLookupResults, recordLookupCategories: allRecordTypeCategories, recordLookupError, clearRecordLookup,
    recordSearch, setRecordSearch, recordTypeFilter, setRecordTypeFilter, filteredRecords,
    photoCount, dueSoon,
    locked, setLocked, pinInput, setPinInput, pinError, setPinError, loading, recoverySources, recoverLegacyHerd,
  };

  return <AppContext.Provider value={ctx}>{children}</AppContext.Provider>;
}
