"use client";

import { BUILT_IN_RECORD_CATEGORIES } from "@/lib/recordLookup";
import { useApp } from "./AppContext";

export default function RecordTypeManager() {
  const {
    data,
    recordTypeManagerOpen,
    setRecordTypeManagerOpen,
    createRecordCategory,
    renameRecordCategory,
    setRecordCategoryActive,
  } = useApp();

  if (!recordTypeManagerOpen) return null;
  const customCategories = data.recordCategories || [];

  return (
    <div className="modal open" onClick={event => { if (event.target === event.currentTarget) setRecordTypeManagerOpen(false); }}>
      <div className="modal-card record-type-manager">
        <div className="modal-head">
          <div>
            <h3>Manage Record Types</h3>
            <p>Built-in types are protected. Deactivating a custom type keeps its historical records.</p>
          </div>
          <button className="btn" onClick={() => setRecordTypeManagerOpen(false)}>Close</button>
        </div>

        <div className="record-type-manager-list">
          <h4>Built-in record types</h4>
          {BUILT_IN_RECORD_CATEGORIES.map(category => (
            <div className="record-type-manager-row" key={category.id}>
              <span>{category.id === "weaning" ? "Weaned" : category.name}</span>
              <small className="muted">Protected</small>
            </div>
          ))}

          <div className="row" style={{ marginTop: 18 }}>
            <h4 style={{ margin: 0 }}>Custom record types</h4>
            <button className="btn primary" onClick={createRecordCategory}>+ Add Record Type</button>
          </div>
          {customCategories.map(category => (
            <div className={`record-type-manager-row${category.active === false ? " inactive" : ""}`} key={category.id}>
              <span>
                {category.name}
                {category.active === false && <small className="muted"> — Inactive</small>}
              </span>
              <span className="record-type-manager-actions">
                <button className="btn" onClick={() => renameRecordCategory(category.id)}>Rename</button>
                <button className="btn" onClick={() => setRecordCategoryActive(category.id, category.active === false)}>
                  {category.active === false ? "Reactivate" : "Deactivate"}
                </button>
              </span>
            </div>
          ))}
          {!customCategories.length && <p className="empty">No custom record types yet.</p>}
        </div>
      </div>
    </div>
  );
}
