export interface AnimalPhoto {
  id: string;
  src: string;
  angle: string;
  signature: { hash: string; hist: number[] } | null;
  createdAt: string;
}

export interface Animal {
  id: string;
  code: string;
  name: string;
  species: string;
  breed: string;
  sex: string;
  dob: string;
  tag: string;
  location: string;
  markings: string;
  photos: AnimalPhoto[];
  createdAt: string;
  updatedAt: string;
  /** Inventory status — true when the animal is in the active herd. Defaults to true for backward compatibility. */
  inHerd?: boolean;
  /** Date the animal was added to the active herd (ISO date string). */
  herdEntryDate?: string;
  /** Date the animal was removed from the active herd (ISO date string). */
  herdExitDate?: string;
}

export interface Record {
  id: string;
  animalId: string;
  type: string;
  /** Stable category link for custom record types and portable backups. */
  categoryId?: string;
  date: string;
  followUp: string;
  details: string;
  createdAt: string;
  /** Structured reason for inventory events (Added to Herd, Removed from Herd). */
  reason?: string;
  /** Custom write-in reason when the selected reason is "Other". */
  customReason?: string;
  /** Additional notes for inventory events. */
  inventoryNotes?: string;
}

export interface RecordCategory {
  id: string;
  name: string;
  active?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface GroupRecord {
  id: string;
  animalIds: string[];
  type: string;
  categoryId?: string;
  date: string;
  followUp: string;
  details: string;
  createdAt: string;
}

export interface Document {
  id: string;
  title: string;
  type: string;
  animalId: string;
  fileName: string;
  mimeType: string;
  src: string;
  notes: string;
  createdAt: string;
}

export interface Location {
  id: string;
  name: string;
  type: string;
  lat: string;
  lng: string;
  notes: string;
  createdAt: string;
}

export interface OwnerProfile {
  ownerName: string;
  farmName: string;
  ownerPhone: string;
  ownerEmail: string;
  farmAddress: string;
  farmType: string;
  vetInfo: string;
  farmNotes: string;
  updatedAt?: string;
}

export interface Security {
  pin: string;
}

export interface AppData {
  animals: Animal[];
  records: Record[];
  documents: Document[];
  locations: Location[];
  profile: OwnerProfile;
  security: Security;
  recordCategories?: RecordCategory[];
  /** Preserved when supplied by older/group-record backup formats. */
  groupRecords?: GroupRecord[];
}

export type ViewName =
  | "dashboard"
  | "herd"
  | "lookup"
  | "photoGuide"
  | "records"
  | "documents"
  | "locations"
  | "profile"
  | "instructions"
  | "privacy"
  | "reports"
  | "settings";
