import { useEffect, useMemo, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Store,
  Ruler,
  ClipboardList,
  Database,
  Save,
  Download,
  Upload,
  ShieldCheck,
  Plus,
  Shirt,
  Pencil,
  Trash2,
  X,
} from "lucide-react";

import db from "../database/localDb";
import {
  downloadBackup,
  readBackupFile,
  restoreBackup,
} from "../services/backupService";
import {
  getGarments,
  addGarment,
  updateGarment,
  deactivateGarment,
} from "../services/garmentService";
import { getDefaultTemplate } from "../services/measurementTemplateService";
import {
  MEASUREMENT_ICONS,
  getMeasurementIconComponent,
  normalizeTemplateFields,
} from "../utils/measurementIcons";

import "../styles/Settings.css";

const defaultShop = {
  name: "My Tailor Shop",
  owner: "",
  phone: "",
  address: "",
};

const defaultPreferences = {
  measurementUnit: "Inches",
  currency: "PKR",
  reminderDays: "1",
};

const createEmptyField = () => ({ name: "", icon: "ruler" });

export default function Settings() {
  const settingsRecords = useLiveQuery(
    () => db.settings.toArray(),
    [],
    undefined
  );

  const garments = useLiveQuery(() => getGarments(), [], []);
  const templates = useLiveQuery(
    () => db.measurementTemplates.toArray(),
    [],
    []
  );

  const [shop, setShop] = useState(defaultShop);
  const [preferences, setPreferences] = useState(defaultPreferences);

  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);

  const [showGarmentModal, setShowGarmentModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [savingGarment, setSavingGarment] = useState(false);
  const [openIconPickerIndex, setOpenIconPickerIndex] = useState(null);

  const [garmentForm, setGarmentForm] = useState({
    name: "",
    category: "Traditional",
    description: "",
    measurements: [createEmptyField()],
  });

  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!settingsRecords) return;

    const shopRecord = settingsRecords.find(
      (record) => record.key === "shopInformation"
    );

    const preferencesRecord = settingsRecords.find(
      (record) => record.key === "preferences"
    );

    setShop({
      ...defaultShop,
      ...(shopRecord?.value || {}),
    });

    setPreferences({
      ...defaultPreferences,
      ...(preferencesRecord?.value || {}),
    });
  }, [settingsRecords]);

  const templateByGarmentId = useMemo(() => {
    const map = new Map();
    (templates || []).forEach((template) => {
      map.set(Number(template.garmentTypeId), template);
    });
    return map;
  }, [templates]);

  const getGarmentFields = (garment) => {
    const template = templateByGarmentId.get(Number(garment.id));
    if (template?.fields?.length) {
      return normalizeTemplateFields(template.fields);
    }
    return normalizeTemplateFields(getDefaultTemplate(garment.name));
  };

  const showMessage = (text) => {
    setMessage(text);
  };

  const updateShop = (event) => {
    const { name, value } = event.target;

    setShop((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const updatePreferences = (event) => {
    const { name, value } = event.target;

    setPreferences((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const saveSettingRecord = async (key, value) => {
    const existing = await db.settings
      .where("key")
      .equals(key)
      .first();

    if (existing) {
      await db.settings.update(existing.id, { value });
    } else {
      await db.settings.add({ key, value });
    }
  };

  const saveSettings = async (event) => {
    event.preventDefault();

    setSaving(true);
    setMessage("");

    try {
      await db.transaction("rw", db.settings, async () => {
        await saveSettingRecord("shopInformation", shop);
        await saveSettingRecord("preferences", preferences);
      });

      showMessage("Settings saved successfully!");
    } catch (error) {
      alert(error.message || "Unable to save settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    setMessage("");

    try {
      await downloadBackup();
      showMessage("Backup exported successfully!");
    } catch (error) {
      alert(error.message || "Unable to export backup.");
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setImporting(true);
    setMessage("");

    try {
      const backup = await readBackupFile(file);

      const confirmed = window.confirm(
        "Importing this backup will replace ALL current customers, measurements, garments, orders, payments and settings. A backup of your current database will be downloaded first. Continue?"
      );

      if (!confirmed) return;

      await downloadBackup();
      await restoreBackup(backup);

      showMessage(
        "Backup imported successfully! Your database has been restored."
      );
    } catch (error) {
      alert(error.message || "Unable to import backup.");
    } finally {
      setImporting(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  // GARMENT MANAGEMENT

  const openAddGarmentModal = () => {
    setEditingId(null);
    setOpenIconPickerIndex(null);

    setGarmentForm({
      name: "",
      category: "Traditional",
      description: "",
      measurements: [createEmptyField()],
    });

    setShowGarmentModal(true);
  };

  const openEditGarmentModal = (garment) => {
    const existingFields = getGarmentFields(garment);

    setEditingId(garment.id);
    setOpenIconPickerIndex(null);

    setGarmentForm({
      name: garment.name || "",
      category: garment.category || "Traditional",
      description: garment.description || "",
      measurements:
        existingFields.length > 0 ? existingFields : [createEmptyField()],
    });

    setShowGarmentModal(true);
  };

  const closeGarmentModal = () => {
    if (savingGarment) return;
    setShowGarmentModal(false);
    setOpenIconPickerIndex(null);
  };

  const addMeasurementField = () => {
    setGarmentForm((previous) => ({
      ...previous,
      measurements: [...previous.measurements, createEmptyField()],
    }));
  };

  const updateMeasurementField = (index, key, value) => {
    setGarmentForm((previous) => ({
      ...previous,
      measurements: previous.measurements.map((field, i) =>
        i === index ? { ...field, [key]: value } : field
      ),
    }));
  };

  const removeMeasurementField = (index) => {
    setGarmentForm((previous) => ({
      ...previous,
      measurements:
        previous.measurements.length === 1
          ? previous.measurements
          : previous.measurements.filter((_, i) => i !== index),
    }));

    setOpenIconPickerIndex((current) => {
      if (current === null) return null;
      if (current === index) return null;
      return current > index ? current - 1 : current;
    });
  };

  const handleGarmentSubmit = async (event) => {
    event.preventDefault();

    const name = garmentForm.name.trim();

    if (!name || savingGarment) return;

    const duplicate = (garments || []).some(
      (garment) =>
        garment.name?.trim().toLowerCase() === name.toLowerCase() &&
        garment.id !== editingId
    );

    if (duplicate) {
      alert("This garment already exists.");
      return;
    }

    const cleanedFields = normalizeTemplateFields(garmentForm.measurements);

    if (cleanedFields.length === 0) {
      alert("Please add at least one measurement with a name.");
      return;
    }

    try {
      setSavingGarment(true);

      const garmentData = {
        name,
        category: garmentForm.category,
        description: garmentForm.description.trim(),
        measurementFields: cleanedFields,
      };

      if (editingId !== null) {
        await updateGarment(editingId, garmentData);
      } else {
        await addGarment(garmentData);
      }

      setShowGarmentModal(false);
      setEditingId(null);
      setOpenIconPickerIndex(null);
    } catch (error) {
      console.error("Garment save error:", error);
      alert("Unable to save garment. Please try again.");
    } finally {
      setSavingGarment(false);
    }
  };

  const deleteGarment = async (id) => {
    const garment = (garments || []).find(
      (item) => item.id === id
    );

    if (!garment) return;

    const confirmed = window.confirm(
      `Are you sure you want to remove ${garment.name} from available garments? Historical records will be preserved.`
    );

    if (!confirmed) return;

    try {
      await deactivateGarment(id);
    } catch (error) {
      console.error("Garment deactivation error:", error);
      alert("Unable to remove this garment. Please try again.");
    }
  };

  return (
    <div className="settings-page">
      <div className="settings-heading">
        <div>
          <h2>Settings</h2>
          <p>Manage your shop information and application preferences.</p>
        </div>
      </div>

      {message && (
        <div className="settings-success">
          <ShieldCheck size={18} />
          {message}
        </div>
      )}

      <form onSubmit={saveSettings}>
        {/* SHOP INFORMATION */}

        <div className="settings-section">
          <div className="settings-section-heading">
            <div className="settings-icon">
              <Store size={20} />
            </div>
            <div>
              <h3>Shop Information</h3>
              <p>Basic information about your tailoring business.</p>
            </div>
          </div>

          <div className="settings-fields">
            <div className="settings-field">
              <label>Shop Name</label>
              <input
                name="name"
                value={shop.name}
                onChange={updateShop}
                placeholder="Enter shop name"
              />
            </div>

            <div className="settings-field">
              <label>Owner Name</label>
              <input
                name="owner"
                value={shop.owner}
                onChange={updateShop}
                placeholder="Enter owner name"
              />
            </div>

            <div className="settings-field">
              <label>Phone Number</label>
              <input
                name="phone"
                value={shop.phone}
                onChange={updateShop}
                placeholder="03XXXXXXXXX"
              />
            </div>

            <div className="settings-field">
              <label>Shop Address</label>
              <input
                name="address"
                value={shop.address}
                onChange={updateShop}
                placeholder="Enter shop address"
              />
            </div>
          </div>
        </div>

        {/* MEASUREMENT PREFERENCES */}

        <div className="settings-section">
          <div className="settings-section-heading">
            <div className="settings-icon">
              <Ruler size={20} />
            </div>
            <div>
              <h3>Measurement Preferences</h3>
              <p>Choose the default measurement unit.</p>
            </div>
          </div>

          <div className="settings-fields">
            <div className="settings-field">
              <label>Measurement Unit</label>
              <select
                name="measurementUnit"
                value={preferences.measurementUnit}
                onChange={updatePreferences}
              >
                <option value="Inches">Inches</option>
                <option value="Centimeters">Centimeters</option>
              </select>
            </div>

            <div className="settings-field">
              <label>Currency</label>
              <select
                name="currency"
                value={preferences.currency}
                onChange={updatePreferences}
              >
                <option value="PKR">Pakistani Rupee (PKR)</option>
                <option value="USD">US Dollar (USD)</option>
              </select>
            </div>
          </div>
        </div>

        {/* ORDER PREFERENCES */}

        <div className="settings-section">
          <div className="settings-section-heading">
            <div className="settings-icon">
              <ClipboardList size={20} />
            </div>
            <div>
              <h3>Order Preferences</h3>
              <p>Configure default delivery reminders.</p>
            </div>
          </div>

          <div className="settings-fields">
            <div className="settings-field">
              <label>Delivery Reminder</label>
              <select
                name="reminderDays"
                value={preferences.reminderDays}
                onChange={updatePreferences}
              >
                <option value="0">On delivery date</option>
                <option value="1">1 day before</option>
                <option value="2">2 days before</option>
                <option value="3">3 days before</option>
              </select>
            </div>
          </div>
        </div>

        {/* DATA BACKUP */}

        <div className="settings-section">
          <div className="settings-section-heading">
            <div className="settings-icon">
              <Database size={20} />
            </div>
            <div>
              <h3>Data Backup & Restore</h3>
              <p>
                Protect your customers, measurements, orders, and payments.
              </p>
            </div>
          </div>

          <div className="settings-backup-info">
            <ShieldCheck size={22} />
            <div>
              <strong>Local Data Protection</strong>
              <p>
                Export your database to a JSON file. Import a backup to
                restore your records on this or another device.
              </p>
            </div>
          </div>

          <div className="settings-backup-actions">
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting || importing}
            >
              <Download size={17} />
              {exporting ? "Exporting..." : "Export Backup"}
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={importing || exporting}
            >
              <Upload size={17} />
              {importing ? "Importing..." : "Import Backup"}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              hidden
              onChange={handleImport}
            />
          </div>
        </div>

        <div className="settings-save-area">
          <button
            type="submit"
            className="settings-save-btn"
            disabled={saving || !settingsRecords}
          >
            <Save size={18} />
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>

      {/* GARMENT MANAGEMENT */}

      <div className="settings-section settings-garments-section">
        <div className="settings-garments-header">
          <div className="settings-section-heading">
            <div className="settings-icon">
              <Shirt size={20} />
            </div>
            <div>
              <h3>Garment Management</h3>
              <p>Manage garments and their measurement fields.</p>
            </div>
          </div>

          <button
            type="button"
            className="garment-add-btn"
            onClick={openAddGarmentModal}
          >
            <Plus size={19} />
            Add Garment
          </button>
        </div>

        <div className="garments-grid">
          {(garments || []).map((garment) => {
            const garmentFields = getGarmentFields(garment);

            return (
              <div className="garment-card" key={garment.id}>
                <div className="garment-card-top">
                  <div className="garment-card-icon">
                    <Shirt size={24} />
                  </div>

                  <span className="garment-category-label">
                    {garment.category}
                  </span>
                </div>

                <h3>{garment.name}</h3>
                <p>{garment.description || "No description added."}</p>

                {garmentFields.length > 0 && (
                  <div className="garment-measurement-chips">
                    {garmentFields.map((field) => {
                      const FieldIcon = getMeasurementIconComponent(field.icon);

                      return (
                        <span
                          className="garment-measurement-chip"
                          key={field.name}
                        >
                          <FieldIcon size={12} />
                          {field.name}
                        </span>
                      );
                    })}
                  </div>
                )}

                <div className="garment-card-actions">
                  <button
                    type="button"
                    onClick={() => openEditGarmentModal(garment)}
                  >
                    <Pencil size={15} />
                    Edit
                  </button>

                  <button
                    type="button"
                    className="delete"
                    onClick={() => deleteGarment(garment.id)}
                  >
                    <Trash2 size={15} />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}

          {(garments || []).length === 0 && (
            <div className="garments-empty">
              <Shirt size={35} />
              <h3>No garments found</h3>
              <p>Click Add Garment to create your first garment.</p>
            </div>
          )}
        </div>
      </div>

      {/* GARMENT ADD / EDIT MODAL */}

      {showGarmentModal && (
        <div
          className="garment-modal-overlay"
          onClick={closeGarmentModal}
        >
          <div
            className="garment-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="garment-modal-header">
              <div>
                <h3>
                  {editingId !== null ? "Edit Garment" : "Add Garment"}
                </h3>
                <p>Enter garment details, measurement names, and icons.</p>
              </div>

              <button
                type="button"
                className="garment-close-btn"
                onClick={closeGarmentModal}
                disabled={savingGarment}
                aria-label="Close"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleGarmentSubmit}>
              <div className="garment-form-group">
                <label>Garment Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Waistcoat"
                  value={garmentForm.name}
                  onChange={(event) =>
                    setGarmentForm({
                      ...garmentForm,
                      name: event.target.value,
                    })
                  }
                  required
                  autoFocus
                />
              </div>

              <div className="garment-form-group">
                <label>Category *</label>
                <select
                  value={garmentForm.category}
                  onChange={(event) =>
                    setGarmentForm({
                      ...garmentForm,
                      category: event.target.value,
                    })
                  }
                >
                  <option value="Traditional">Traditional</option>
                  <option value="Formal">Formal</option>
                  <option value="Casual">Casual</option>
                  <option value="Outerwear">Outerwear</option>
                </select>
              </div>

              <div className="garment-form-group">
                <label>Description</label>
                <textarea
                  placeholder="Write a short description..."
                  rows="2"
                  value={garmentForm.description}
                  onChange={(event) =>
                    setGarmentForm({
                      ...garmentForm,
                      description: event.target.value,
                    })
                  }
                />
              </div>

              <div className="garment-measurements-section">
                <div className="garment-measurements-header">
                  <div>
                    <label>Measurements *</label>
                    <span>Give each measurement a name and pick an icon.</span>
                  </div>

                  <button
                    type="button"
                    className="garment-add-field-btn"
                    onClick={addMeasurementField}
                  >
                    <Plus size={14} />
                    Add Field
                  </button>
                </div>

                <div className="garment-measurements-list">
                  {garmentForm.measurements.map((field, index) => {
                    const SelectedIcon = getMeasurementIconComponent(
                      field.icon
                    );
                    const isPickerOpen = openIconPickerIndex === index;

                    return (
                      <div className="garment-measurement-item" key={index}>
                        <div className="garment-measurement-row">
                          <button
                            type="button"
                            className={`garment-icon-trigger ${
                              isPickerOpen ? "open" : ""
                            }`}
                            onClick={() =>
                              setOpenIconPickerIndex(
                                isPickerOpen ? null : index
                              )
                            }
                            title="Choose icon"
                            aria-label={`Choose icon for measurement ${index + 1}`}
                          >
                            <SelectedIcon size={18} />
                          </button>

                          <input
                            type="text"
                            placeholder={`Measurement name (e.g. Chest)`}
                            value={field.name}
                            onChange={(event) =>
                              updateMeasurementField(
                                index,
                                "name",
                                event.target.value
                              )
                            }
                            required
                          />

                          <button
                            type="button"
                            className="garment-remove-field-btn"
                            onClick={() => removeMeasurementField(index)}
                            disabled={garmentForm.measurements.length === 1}
                            title="Remove measurement"
                            aria-label={`Remove measurement ${index + 1}`}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>

                        {isPickerOpen && (
                          <div className="garment-icon-picker">
                            {MEASUREMENT_ICONS.map(
                              ({ id, label, Icon: OptionIcon }) => (
                                <button
                                  type="button"
                                  key={id}
                                  className={`garment-icon-option ${
                                    field.icon === id ? "selected" : ""
                                  }`}
                                  onClick={() => {
                                    updateMeasurementField(index, "icon", id);
                                    setOpenIconPickerIndex(null);
                                  }}
                                  title={label}
                                  aria-label={label}
                                >
                                  <OptionIcon size={17} />
                                </button>
                              )
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="garment-modal-actions">
                <button
                  type="button"
                  className="garment-cancel-btn"
                  onClick={closeGarmentModal}
                  disabled={savingGarment}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="garment-save-btn"
                  disabled={savingGarment}
                >
                  {savingGarment
                    ? "Saving..."
                    : editingId !== null
                    ? "Save Changes"
                    : "Add Garment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
