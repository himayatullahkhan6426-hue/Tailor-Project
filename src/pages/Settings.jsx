
import { useEffect, useRef, useState } from "react";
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
} from "lucide-react";
import db from "../database/localDb";
import {
  downloadBackup,
  readBackupFile,
  restoreBackup,
} from "../services/backupService";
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

export default function Settings() {
  const settingsRecords = useLiveQuery(
    () => db.settings.toArray(),
    [],
    undefined
  );

  const [shop, setShop] = useState(defaultShop);
  const [preferences, setPreferences] = useState(defaultPreferences);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);

  const fileInputRef = useRef(null);

  // Load saved settings from IndexedDB.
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

  // Save or update a settings record.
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

  // Export all local database records.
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

  // Import backup after protecting the current database.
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

      // Protect current data before replacing it.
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
    </div>
  );
}
