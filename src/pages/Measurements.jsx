
import { useState } from "react";
import {
  Ruler,
  Plus,
  Search,
  User,
  CalendarDays,
  Trash2,
  X,
  Save,
} from "lucide-react";
import "../styles/Measurements.css";

const initialProfiles = [
  {
    id: 1,
    customer: "Ahmed Khan",
    garment: "Shalwar Kameez",
    date: "20 Nov 2026",
    measurements: {
      Chest: "40",
      Waist: "36",
      Shoulder: "17",
      Sleeve: "24",
      "Shirt Length": "40",
      "Trouser Length": "39",
    },
  },
  {
    id: 2,
    customer: "Bilal Ahmad",
    garment: "Waistcoat",
    date: "18 Nov 2026",
    measurements: {
      Chest: "38",
      Waist: "34",
      Shoulder: "16",
      "Waistcoat Length": "26",
    },
  },
  {
    id: 3,
    customer: "Usman Ali",
    garment: "Formal Suit",
    date: "15 Nov 2026",
    measurements: {
      Chest: "42",
      Waist: "38",
      Shoulder: "18",
      Sleeve: "25",
      "Jacket Length": "30",
      "Trouser Length": "40",
    },
  },
];

const customers = ["Ahmed Khan", "Bilal Ahmad", "Usman Ali", "Hamza Khan"];

const garmentMeasurements = {
  "Shalwar Kameez": [
    "Chest",
    "Waist",
    "Hip",
    "Shoulder",
    "Sleeve",
    "Shirt Length",
    "Trouser Length",
    "Thigh",
    "Bottom",
  ],
  Kurta: [
    "Chest",
    "Waist",
    "Hip",
    "Shoulder",
    "Sleeve",
    "Kurta Length",
    "Collar",
  ],
  Waistcoat: [
    "Chest",
    "Waist",
    "Shoulder",
    "Waistcoat Length",
    "Armhole",
  ],
  "Formal Shirt": [
    "Neck",
    "Chest",
    "Waist",
    "Shoulder",
    "Sleeve",
    "Shirt Length",
    "Cuff",
  ],
  "Formal Pant": [
    "Waist",
    "Hip",
    "Thigh",
    "Knee",
    "Bottom",
    "Trouser Length",
    "Inseam",
  ],
  "Formal Suit": [
    "Chest",
    "Waist",
    "Shoulder",
    "Sleeve",
    "Jacket Length",
    "Trouser Waist",
    "Trouser Length",
    "Thigh",
    "Bottom",
  ],
  Blazer: [
    "Chest",
    "Waist",
    "Shoulder",
    "Sleeve",
    "Blazer Length",
    "Armhole",
  ],
};

export default function Measurements() {
  const [profiles, setProfiles] = useState(initialProfiles);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [customer, setCustomer] = useState("");
  const [garment, setGarment] = useState("Shalwar Kameez");
  const [values, setValues] = useState({});

  const fields = garmentMeasurements[garment] || [];

  const filteredProfiles = profiles.filter((profile) =>
    `${profile.customer} ${profile.garment}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  function openForm() {
    setCustomer("");
    setGarment("Shalwar Kameez");
    setValues({});
    setShowForm(true);
  }

  function updateMeasurement(field, value) {
    setValues((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function saveProfile(e) {
    e.preventDefault();

    if (!customer) return;

    const newProfile = {
      id: Date.now(),
      customer,
      garment,
      date: new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      measurements: Object.fromEntries(
        fields.map((field) => [field, values[field] || "—"])
      ),
    };

    setProfiles((current) => [newProfile, ...current]);
    setShowForm(false);
  }

  function deleteProfile(id) {
    if (window.confirm("Delete this measurement profile?")) {
      setProfiles((current) =>
        current.filter((profile) => profile.id !== id)
      );
    }
  }

  return (
    <div className="measurements-page">
      <div className="measurements-heading">
        <div>
          <h2>Measurements</h2>
          <p>Save and manage customer body measurements.</p>
        </div>

        <button className="measurement-add-btn" onClick={openForm}>
          <Plus size={19} />
          <span>New Measurements</span>
        </button>
      </div>

      <div className="measurement-summary">
        <div className="measurement-summary-icon">
          <Ruler size={23} />
        </div>
        <div>
          <span>Saved Profiles</span>
          <h3>{profiles.length}</h3>
        </div>
      </div>

      <div className="measurement-toolbar">
        <div className="measurement-search">
          <Search size={19} />
          <input
            type="text"
            placeholder="Search customer or garment..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button onClick={() => setSearch("")} aria-label="Clear search">
              <X size={17} />
            </button>
          )}
        </div>

        <span>{filteredProfiles.length} profiles</span>
      </div>

      <div className="measurement-profile-list">
        {filteredProfiles.length === 0 ? (
          <div className="measurement-empty">
            <Ruler size={35} />
            <h3>No measurements found</h3>
            <p>Add a new measurement profile to get started.</p>
          </div>
        ) : (
          filteredProfiles.map((profile) => (
            <article className="measurement-profile-card" key={profile.id}>
              <div className="measurement-profile-header">
                <div className="measurement-profile-identity">
                  <div className="measurement-customer-icon">
                    <User size={20} />
                  </div>
                  <div>
                    <h3>{profile.customer}</h3>
                    <span>{profile.garment}</span>
                  </div>
                </div>

                <button
                  className="measurement-delete-btn"
                  onClick={() => deleteProfile(profile.id)}
                  aria-label="Delete profile"
                  title="Delete profile"
                >
                  <Trash2 size={17} />
                </button>
              </div>

              <div className="measurement-date">
                <CalendarDays size={15} />
                Last saved: {profile.date}
              </div>

              <div className="measurement-values">
                {Object.entries(profile.measurements).map(([name, value]) => (
                  <div className="measurement-value" key={name}>
                    <span>{name}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
            </article>
          ))
        )}
      </div>

      {showForm && (
        <div className="measurement-modal-overlay">
          <div className="measurement-modal">
            <div className="measurement-modal-header">
              <div>
                <h2>New Measurements</h2>
                <p>Enter the customer's garment measurements.</p>
              </div>

              <button
                className="measurement-close-btn"
                onClick={() => setShowForm(false)}
                aria-label="Close"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={saveProfile}>
              <label className="measurement-form-label">
                Customer *
                <select
                  value={customer}
                  onChange={(e) => setCustomer(e.target.value)}
                  required
                >
                  <option value="">Select customer</option>
                  {customers.map((name) => (
                    <option value={name} key={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="measurement-form-label">
                Garment Type *
                <select
                  value={garment}
                  onChange={(e) => {
                    setGarment(e.target.value);
                    setValues({});
                  }}
                >
                  {Object.keys(garmentMeasurements).map((name) => (
                    <option value={name} key={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="measurement-fields-heading">
                <h3>Measurement Details</h3>
                <span>Enter values in inches</span>
              </div>

              <div className="measurement-input-grid">
                {fields.map((field) => (
                  <label key={field}>
                    {field}
                    <input
                      type="number"
                      min="0"
                      step="0.25"
                      placeholder="e.g. 40"
                      value={values[field] || ""}
                      onChange={(e) =>
                        updateMeasurement(field, e.target.value)
                      }
                    />
                  </label>
                ))}
              </div>

              <div className="measurement-form-actions">
                <button
                  type="button"
                  className="measurement-cancel-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="measurement-save-btn">
                  <Save size={17} />
                  Save Measurements
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
