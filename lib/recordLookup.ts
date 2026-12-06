import { Animal, Record, RecordCategory } from "./types";

export const BUILT_IN_RECORD_CATEGORIES: RecordCategory[] = [
  { id: "health", name: "Health" },
  { id: "vaccination", name: "Vaccination" },
  // Keep the stable lookup/category ID and historical stored type (`Weaned`),
  // but use one unambiguous label everywhere in the UI.
  { id: "weaning", name: "Animal Weaned" },
  { id: "weight", name: "Weight" },
  { id: "breeding", name: "Breeding" },
  { id: "pregnancy", name: "Pregnancy" },
  { id: "treatment", name: "Treatment" },
  { id: "movement", name: "Movement" },
  { id: "sale", name: "Sale" },
  { id: "transfer", name: "Transfer" },
  { id: "death-loss", name: "Death / Loss" },
  { id: "note", name: "Note" },
];

type LooseRecord = Record & {
  categoryId?: string;
  categoryName?: string;
  recordType?: string;
  eventDate?: string;
  recordDate?: string;
  weanDate?: string;
  weaningDate?: string;
  animalID?: string;
  animal_id?: string;
  animalIds?: string[];
  animalIDs?: string[];
};

export interface RecordLookupMatch {
  animal: Animal;
  records: LooseRecord[];
}

const clean = (value: unknown) => String(value ?? "").trim();
const key = (value: unknown) => clean(value).toLowerCase().replace(/[\s_/-]+/g, "");
const isStructuredWeaningType = (value: unknown) => {
  const normalized = key(value);
  return normalized === "weaned" || normalized === "weaning";
};
const isWeaningCategoryLabel = (value: unknown) => isStructuredWeaningType(value);

export function recordCategoryId(record: LooseRecord): string {
  // The structured record type is authoritative. Historical records may retain
  // a custom category ID, but must still be found by the built-in Weaning lookup.
  if (isStructuredWeaningType(record.type || record.recordType)) return "weaning";
  return clean(record.categoryId) || key(record.type || record.recordType || record.categoryName);
}

export function recordCategoryName(record: LooseRecord): string {
  if (isStructuredWeaningType(record.type || record.recordType)) return "Animal Weaned";
  return clean(record.categoryName) || clean(record.type || record.recordType) || "Uncategorized";
}

export function normalizeRecordEventDate(record: LooseRecord): string {
  const raw = [record.eventDate, record.recordDate, record.weanDate, record.weaningDate, record.date]
    .find(value => clean(value));
  if (!raw) return "";
  const value = clean(raw);
  const match = value.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (match) return `${match[1]}-${match[2].padStart(2, "0")}-${match[3].padStart(2, "0")}`;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`;
}

export function recordAnimalIds(record: LooseRecord): string[] {
  const ids = [record.animalId, record.animalID, record.animal_id, ...(record.animalIds || []), ...(record.animalIDs || [])];
  return [...new Set(ids.map(clean).filter(Boolean))];
}

export function recordCategories(records: Record[], custom: RecordCategory[] = []): RecordCategory[] {
  const result = new Map<string, RecordCategory>();
  [...BUILT_IN_RECORD_CATEGORIES, ...custom].forEach(category => {
    const id = isWeaningCategoryLabel(category.name) ? "weaning" : clean(category.id) || key(category.name);
    if (id && !result.has(id)) result.set(id, { ...category, id });
  });
  records.forEach(record => {
    const loose = record as LooseRecord;
    const id = recordCategoryId(loose);
    const name = recordCategoryName(loose);
    if (id && !result.has(id)) result.set(id, { id, name });
  });
  return [...result.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function activeRecordCategories(records: Record[], custom: RecordCategory[] = []): RecordCategory[] {
  return recordCategories(records, custom).filter(category => category.active !== false);
}

export function lookupRecords(
  animals: Animal[],
  records: Record[],
  categoryId: string,
  from: string,
  to: string,
): RecordLookupMatch[] {
  const byAnimal = new Map<string, LooseRecord[]>();
  records.forEach(record => {
    const loose = record as LooseRecord;
    if (categoryId && recordCategoryId(loose) !== categoryId) return;
    const eventDate = normalizeRecordEventDate(loose);
    if (from && (!eventDate || eventDate < from)) return;
    if (to && (!eventDate || eventDate > to)) return;
    recordAnimalIds(loose).forEach(animalId => {
      const matches = byAnimal.get(animalId) || [];
      matches.push(loose);
      byAnimal.set(animalId, matches);
    });
  });
  return animals
    .filter(animal => byAnimal.has(animal.id))
    .map(animal => ({ animal, records: byAnimal.get(animal.id) || [] }));
}
