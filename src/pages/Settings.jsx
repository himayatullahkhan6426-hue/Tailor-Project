
import { useState } from "react";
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
import "../styles/Settings.css";

export default function Settings() {
  const [shop, setShop] = useState({
    name: "My Tailor Shop",
    owner: "",
    phone: "",
    address: "",
  });

  const [preferences, setPreferences] = useState({
    measurementUnit: "Inches",
    currency: "PKR",
    reminderDays: "1",
  });

  const [message, setMessage] = useState("");

  const updateShop = (e) => {
    setShop({ ...shop, [e.target.name]: e.target.value });
  };

  const updatePreferences = (e) => {
    setPreferences({
      ...preferences,
      [e.target.name]: e.target.value,
    });
  };

  const saveSettings = (e) => {
    e.preventDefault();

    localStorage.setItem("tailor_shop_settings", JSON.stringify(shop));
    localStorage.setItem(
      "tailor_preferences",
      JSON.stringify(preferences)
    );

    setMessage("Settings saved successfully!");
    setTimeout(() => setMessage(""), 3000);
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
              <p>Protect your customers, measurements, orders, and payments.</p>
            </div>
          </div>

          <div className="settings-backup-info">
            <ShieldCheck size={22} />
            <div>
              <strong>Local Data Protection</strong>
              <p>
                Backup and restore will be enabled after the local database
                is connected.
              </p>
            </div>
          </div>

          <div className="settings-backup-actions">
            <button type="button" disabled>
              <Download size={17} />
              Export Backup
            </button>

            <button type="button" disabled>
              <Upload size={17} />
              Import Backup
            </button>
          </div>
        </div>

        <div className="settings-save-area">
          <button type="submit" className="settings-save-btn">
            <Save size={18} />
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
}
