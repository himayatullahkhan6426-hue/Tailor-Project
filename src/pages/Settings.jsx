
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
  Search,
  Shirt,
  Pencil,
  Trash2,
  X,
  Scissors,
  CheckCircle2,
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

const categories = ["All", "Traditional", "Formal", "Casual", "Outerwear"];

export default function Settings() {
  const settingsRecords = useLiveQuery(
    () => db.settings.toArray(),
    [],
    undefined
  );

  const garments = useLiveQuery(() => getGarments(), [], []);

  const [shop, setShop] = useState(defaultShop);
  const [preferences, setPreferences] = useState(defaultPreferences);

  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [showGarmentModal, setShowGarmentModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [savingGarment, setSavingGarment] = useState(false);

  const [garmentForm, setGarmentForm] = useState({
    name: "",
    category: "Traditional",
    description: "",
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

  const filteredGarments = useMemo(() => {
    const list = garments || [];
    const searchTerm = search.toLowerCase().trim();

    return list.filter((garment) => {
      const matchesCategory =
        activeCategory === "All" ||
        garment.category === activeCategory;

      const matchesSearch =
        garment.name?.toLowerCase().includes(searchTerm) ||
        garment.category?.toLowerCase().includes(searchTerm);

      return matchesCategory && matchesSearch;
    });
  }, [garments, search, activeCategory]);

  const availableCategories = new Set(
    (garments || []).map((item) => item.category)
  );

  const getCategoryCount = (category) => {
    const list = garments || [];

    if (category === "All") return list.length;

    return list.filter(
      (item) => item.category === category
    ).length;
  };

  const openAddGarmentModal = () => {
    setEditingId(null);

    setGarmentForm({
      name: "",
      category: "Traditional",
      description: "",
    });

    setShowGarmentModal(true);
  };

  const openEditGarmentModal = (garment) => {
    setEditingId(garment.id);

    setGarmentForm({
      name: garment.name || "",
      category: garment.category || "Traditional",
      description: garment.description || "",
    });

    setShowGarmentModal(true);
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

    try {
      setSavingGarment(true);

      const garmentData = {
        name,
        category: garmentForm.category,
        description: garmentForm.description.trim(),
      };

      if (editingId !== null) {
        await updateGarment(editingId, garmentData);
      } else {
        await addGarment(garmentData);
      }

      setShowGarmentModal(false);
      setEditingId(null);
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
        <div className="settings-section-heading">
          <div className="settings-icon">
            <Shirt size={20} />
          </div>
          <div>
            <h3>Garment Management</h3>
            <p>Manage the clothing types offered by your tailoring shop.</p>
          </div>
        </div>

        <div className="garments-heading">
          <div>
            <h3>Available Garments</h3>
            <p>Add, edit or remove your clothing types.</p>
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

        <div className="garment-stats">
          <div className="garment-stat-card">
            <div className="garment-stat-icon purple">
              <Shirt size={21} />
            </div>
            <div>
              <span>Total Garments</span>
              <h3>{garments?.length || 0}</h3>
            </div>
          </div>

          <div className="garment-stat-card">
            <div className="garment-stat-icon green">
              <Scissors size={21} />
            </div>
            <div>
              <span>Categories</span>
              <h3>{availableCategories.size}</h3>
            </div>
          </div>

          <div className="garment-stat-card">
            <div className="garment-stat-icon blue">
              <CheckCircle2 size={21} />
            </div>
            <div>
              <span>Available Garments</span>
              <h3>{garments?.length || 0}</h3>
            </div>
          </div>
        </div>

        <div className="garments-toolbar">
          <div className="garment-search">
            <Search size={19} />
            <input
              type="text"
              placeholder="Search garments..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        <div className="garment-categories">
          {categories.map((category) => (
            <button
              type="button"
              key={category}
              className={activeCategory === category ? "active" : ""}
              onClick={() => setActiveCategory(category)}
            >
              {category}
              <span>{getCategoryCount(category)}</span>
            </button>
          ))}
        </div>

        <div className="garments-grid">
          {filteredGarments.map((garment) => (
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
          ))}

          {filteredGarments.length === 0 && (
            <div className="garments-empty">
              <Shirt size={35} />
              <h3>No garments found</h3>
              <p>Try another search or add a new garment.</p>
            </div>
          )}
        </div>
      </div>

      {/* GARMENT ADD / EDIT MODAL */}

      {showGarmentModal && (
        <div
          className="garment-modal-overlay"
          onClick={() => !savingGarment && setShowGarmentModal(false)}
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
                <p>Enter the garment details below.</p>
              </div>

              <button
                type="button"
                className="garment-close-btn"
                onClick={() => setShowGarmentModal(false)}
                disabled={savingGarment}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleGarmentSubmit}>
              <div className="garment-form-group">
                <label>Garment Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Shalwar Kameez"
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
                  rows="3"
                  value={garmentForm.description}
                  onChange={(event) =>
                    setGarmentForm({
                      ...garmentForm,
                      description: event.target.value,
                    })
                  }
                />
              </div>

              <div className="garment-modal-actions">
                <button
                  type="button"
                  className="garment-cancel-btn"
                  onClick={() => setShowGarmentModal(false)}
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
