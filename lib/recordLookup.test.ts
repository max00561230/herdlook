import assert from "node:assert/strict";
import test from "node:test";
import { Animal, Record } from "./types";
import { lookupRecords, normalizeRecordEventDate, recordCategories } from "./recordLookup";

const animals: Animal[] = Array.from({ length: 16 }, (_, index) => ({
  id: String(300 + index),
  code: String(300 + index),
  name: "",
  species: "Cattle",
  breed: "",
  sex: "Female",
  dob: "",
  tag: "",
  location: "",
  markings: "",
  photos: [],
  createdAt: "",
  updatedAt: "",
}));

const weaningRecords: Record[] = [
  ...animals.map(animal => ({ id: "wean-" + animal.id, animalId: animal.id, type: "Weaning", date: "2026-11-21", followUp: "", details: "", createdAt: "" })),
  { id: "legacy-303", animalId: "303", type: "Note", weanDate: "11/21/2026", date: "", followUp: "", details: "Legacy duplicate note", createdAt: "" } as Record,
  { id: "legacy-304", animalId: "304", type: "Note", weaningDate: "2026-11-21", date: "", followUp: "", details: "Legacy duplicate note", createdAt: "" } as Record,
];

test("same-day Weaning lookup returns 16 unique animals from 18 matching records", () => {
  const matches = lookupRecords(animals, weaningRecords, "weaning", "2026-11-21", "2026-11-21");
  assert.equal(matches.length, 16);
  assert.equal(matches.reduce((count, match) => count + match.records.length, 0), 18);
  assert.equal(matches.find(match => match.animal.id === "303")?.records.length, 2);
  assert.equal(matches.find(match => match.animal.id === "304")?.records.length, 2);
});

test("supports from-only, to-only, custom stable categories, and group animal IDs", () => {
  const records: Record[] = [
    { id: "g1", animalId: "300", animalIds: ["300", "301"], categoryId: "hoof-trim", categoryName: "Old Hoof Trim", type: "Old Hoof Trim", date: "2026-10-05", followUp: "", details: "", createdAt: "" } as Record,
    { id: "g2", animalId: "302", categoryId: "hoof-trim", type: "Hoof Trim", eventDate: "2026-10-20", followUp: "", details: "", createdAt: "" } as Record,
  ];
  assert.equal(lookupRecords(animals, records, "hoof-trim", "2026-10-10", "").length, 1);
  assert.equal(lookupRecords(animals, records, "hoof-trim", "", "2026-10-10").length, 2);
  assert.equal(lookupRecords(animals, records, "hoof-trim", "2026-10-01", "2026-10-31").length, 3);
  assert.equal(normalizeRecordEventDate(records[0] as Record), "2026-10-05");
});

test("categories include built-ins, active custom categories, and record-discovered categories", () => {
  const categories = recordCategories(
    [{ id: "1", animalId: "300", type: "Imported Vaccination", date: "", followUp: "", details: "", createdAt: "" }],
    [{ id: "hoof-trim", name: "Hoof Trim", active: true }],
  );
  assert.ok(categories.some(category => category.id === "vaccination"));
  assert.ok(categories.some(category => category.id === "hoof-trim" && category.name === "Hoof Trim"));
  assert.ok(categories.some(category => category.name === "Imported Vaccination"));
});
