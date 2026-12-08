import assert from "node:assert/strict";
import test from "node:test";
import { Animal, Record } from "./types";
import { activeRecordCategories, lookupRecords, normalizeRecordEventDate, recordCategories } from "./recordLookup";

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
  ...animals.map(animal => ({ id: "wean-" + animal.id, animalId: animal.id, type: "Weaned", categoryId: "custom-record-84038f46-53b7-4b08-a6e7-907483c9aa52", date: "2026-11-21", followUp: "", details: "Weaned 11/21/2026 — Weight range 290–360", createdAt: "" } as Record)),
  { id: "legacy-303", animalId: "303", type: "Note", weanDate: "11/21/2026", date: "", followUp: "", details: "Legacy duplicate note", createdAt: "" } as Record,
  { id: "legacy-304", animalId: "304", type: "Note", weaningDate: "2026-11-21", date: "", followUp: "", details: "Legacy duplicate note", createdAt: "" } as Record,
];

test("same-day Weaned lookup accepts custom category IDs and excludes Note duplicates", () => {
  const matches = lookupRecords(animals, weaningRecords, "weaning", "2026-11-21", "2026-11-21");
  assert.equal(matches.length, 16);
  assert.equal(matches.reduce((count, match) => count + match.records.length, 0), 16);
  assert.equal(matches.find(match => match.animal.id === "303")?.records.length, 1);
  assert.equal(matches.find(match => match.animal.id === "304")?.records.length, 1);
});

test("supports from-only, to-only, custom stable categories, and group animal IDs", () => {
  const records: Record[] = [
    { id: "g1", animalId: "300", animalIds: ["300", "301"], categoryId: "hoof-trim", categoryName: "Old Hoof Trim", type: "Old Hoof Trim", date: "2026-10-05", followUp: "", details: "", createdAt: "" } as Record,
    { id: "g2", animalId: "302", categoryId: "hoof-trim", type: "Hoof Trim", eventDate: "2026-10-20", date: "", followUp: "", details: "", createdAt: "" } as Record,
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

test("a custom Weaned category is normalized to the built-in lookup category", () => {
  const categories = recordCategories(
    [{ id: "1", animalId: "300", type: "Weaned", categoryId: "custom-record-84038f46-53b7-4b08-a6e7-907483c9aa52", date: "2026-11-21", followUp: "", details: "", createdAt: "" } as Record],
    [{ id: "custom-record-84038f46-53b7-4b08-a6e7-907483c9aa52", name: "Weaned", active: true }],
  );
  assert.equal(categories.filter(category => category.id === "weaning").length, 1);
  assert.equal(categories.find(category => category.id === "weaning")?.name, "Animal Weaned");
});

test("the visible Animal Weaned category keeps the historical Weaned storage mapping", () => {
  const categories = activeRecordCategories([], []);
  assert.deepEqual(categories.find(category => category.id === "weaning"), { id: "weaning", name: "Animal Weaned" });
  assert.equal(recordCategories([{ id: "r1", animalId: "303", type: "Weaned", date: "2026-11-21", followUp: "", details: "", createdAt: "" } as Record], []).find(category => category.id === "weaning")?.name, "Animal Weaned");
});

test("active category lists hide inactive custom types while lookup preserves them", () => {
  const custom = [
    { id: "custom-record-pregnancy-check", name: "Pregnancy Check", active: false },
    { id: "custom-record-vaccine", name: "Fall Vaccine", active: true },
  ];
  const all = recordCategories([], custom);
  const active = activeRecordCategories([], custom);
  assert.equal(all.some(category => category.id === "custom-record-pregnancy-check"), true);
  assert.equal(active.some(category => category.id === "custom-record-pregnancy-check"), false);
  assert.equal(active.some(category => category.id === "custom-record-vaccine"), true);
});

test("custom record category IDs remain the lookup link after a rename", () => {
  const animals = [{ id: "303", code: "303", name: "", species: "Cattle", breed: "", sex: "", dob: "", tag: "", location: "", markings: "", photos: [], createdAt: "", updatedAt: "" } as Animal];
  const records = [{ id: "r1", animalId: "303", type: "Fall Vaccination", categoryId: "custom-record-vaccine", date: "2026-11-21", followUp: "", details: "", createdAt: "" } as Record];
  assert.equal(lookupRecords(animals, records, "custom-record-vaccine", "2026-11-21", "2026-11-21").length, 1);
});

test("historical Added to Herd records resolve to the built-in category", () => {
  const categories = recordCategories(
    [{ id: "1", animalId: "300", type: "Added to Herd", date: "2026-08-28", followUp: "", details: "Reason: Birth", createdAt: "" } as Record],
    [],
  );
  assert.ok(categories.some(category => category.id === "added-to-herd" && category.name === "Added to Herd"));
});

test("historical Removed from Herd records resolve to the built-in category", () => {
  const categories = recordCategories(
    [{ id: "1", animalId: "300", type: "Removed from Herd", date: "2026-11-24", followUp: "", details: "Duplicate entry", createdAt: "" } as Record],
    [],
  );
  assert.ok(categories.some(category => category.id === "removed-from-herd" && category.name === "Removed from Herd"));
});

test("inventory record lookup finds Added to Herd records by category", () => {
  const testAnimals = [{ id: "400", code: "400", name: "Test", species: "Cattle", breed: "", sex: "", dob: "", tag: "", location: "", markings: "", photos: [], createdAt: "", updatedAt: "" } as Animal];
  const testRecords = [{ id: "inv1", animalId: "400", type: "Added to Herd", categoryId: "added-to-herd", date: "2026-09-01", followUp: "", details: "Reason: Birth", createdAt: "" } as Record];
  const matches = lookupRecords(testAnimals, testRecords, "added-to-herd", "2026-09-01", "2026-09-01");
  assert.equal(matches.length, 1);
  assert.equal(matches[0].records.length, 1);
});

test("inventory record lookup finds Removed from Herd records by category", () => {
  const testAnimals = [{ id: "401", code: "401", name: "Test2", species: "Cattle", breed: "", sex: "", dob: "", tag: "", location: "", markings: "", photos: [], createdAt: "", updatedAt: "" } as Animal];
  const testRecords = [{ id: "inv2", animalId: "401", type: "Removed from Herd", categoryId: "removed-from-herd", date: "2026-10-01", followUp: "", details: "Reason: Sale", createdAt: "" } as Record];
  const matches = lookupRecords(testAnimals, testRecords, "removed-from-herd", "2026-10-01", "2026-10-01");
  assert.equal(matches.length, 1);
});
