
import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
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

import db from "../database/localDb";
import "../styles/Measurements.css";

const defaultMeasurementFields = {
  "Shalwar Kameez": [
    "Chest", "Waist", "Hip", "Shoulder", "Sleeve",
    "Shirt Length", "Trouser Length", "Thigh", "Bottom",
  ],
  Kurta: [
    "Chest", "Waist", "Hip", "Shoulder", "Sleeve",
    "Kurta Length", "Collar",
  ],
  Waistcoat: [
    "Chest", "Waist", "Shoulder", "Waistcoat Length", "Armhole",
  ],
  "Formal Shirt": [
    "Neck", "Chest", "Waist", "Shoulder", "Sleeve",
    "Shirt Length", "Cuff",
  ],
  "Formal Pant": [
    "Waist", "Hip", "Thigh", "Knee", "Bottom",
    "Trouser Length", "Inseam",
  ],
  "Formal Suit": [
    "Chest", "Waist", "Shoulder", "Sleeve", "Jacket Length",
    "Trouser Waist", "Trouser Length", "Thigh", "Bottom",
  ],
  Blazer: [
    "Chest", "Waist", "Shoulder", "Sleeve", "Blazer Length", "Armhole",
  ],
};

const fallbackFields = [
  "Chest",
  "Waist",
  "Hip",
  "Shoulder",
  "Sleeve",
  "Length",
];

function getTemplateFields(template, garmentName) {
  const templateFields = template?.fields || template?.measurements;

  if (Array.isArray(templateFields)) {
    return templateFields
      .map((field) =>
        typeof field === "string"
          ? field
          : field?.name || field?.label
      )
      .filter(Boolean);
  }

  if (templateFields && typeof templateFields === "object") {
    return Object.keys(templateFields);
  }

  return defaultMeasurementFields[garmentName] || fallbackFields;
}

function formatDate(date) {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function Measurements() {
  const data = useLiveQuery(async () => {
    const [customers, garments, profiles, templates] = await Promise.all([
      db.customers.toArray(),
      db.garmentTypes.toArray(),
      db.measurementProfiles.toArray(),
      db.measurementTemplates.toArray(),
    ]);

    return {
      customers: customers.filter(
        (customer) => customer.isActive !== false
      ),
      garments: garments.filter(
        (garment) => garment.isActive !== false
      ),
      profiles: profiles.sort(
        (a, b) =>
          new Date(b.createdAt || b.date || 0) -
          new Date(a.createdAt || a.date || 0)
      ),
      templates,
    };
  }, [], {
    customers: [],
    garments: [],
    profiles: [],
    templates: [],
  });

  const customers = data?.customers || [];
  const garments = data?.garments || [];
  const profiles = data?.profiles || [];
  const templates = data?.templates || [];

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [customerId, setCustomerId] = useState("");
  const [garmentId, setGarmentId] = useState("");
  const [values, setValues] = useState({});
  const [saving, setSaving] = useState(false);

  const selectedGarment = garments.find(
    (item) => String(item.id) === String(garmentId)
  );

  const selectedTemplate = templates.find(
    (template) =>
      String(template.garmentTypeId) === String(garmentId)
  );

  const fields = selectedGarment
    ? getTemplateFields(selectedTemplate, selectedGarment.name)
    : [];

  const filteredProfiles = useMemo(() => {
    const searchTerm = search.toLowerCase().trim();

    return profiles.filter((profile) => {
      const customerName =
        profile.customerName ||
        customers.find(
          (item) => item.id === profile.customerId
        )?.name ||
        "";

      const garmentName =
        profile.garmentName ||
        garments.find(
          (item) => item.id === profile.garmentTypeId
        )?.name ||
        "";

      return `${customerName} ${garmentName}`
        .toLowerCase()
        .includes(searchTerm);
    });
  }, [profiles, customers, garments, search]);

  function openForm() {
    setCustomerId(customers.length ? String(customers[0].id) : "");
    setGarmentId(garments.length ? String(garments[0].id) : "");
    setValues({});
    setShowForm(true);
  }

  function updateMeasurement(field, value) {
    setValues((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function saveProfile(e) {
    e.preventDefault();

    if (!customerId || !garmentId || saving) return;

    const selectedCustomer = customers.find(
      (item) => String(item.id) === String(customerId)
    );

    const garment = garments.find(
      (item) => String(item.id) === String(garmentId)
    );

    if (!selectedCustomer || !garment) {
      alert("Please select a valid customer and garment.");
      return;
    }

    const measurements = Object.fromEntries(
      fields.map((field) => [
        field,
        values[field]?.trim() || "—",
      ])
    );

    try {
      setSaving(true);

      const now = new Date();

      await db.measurementProfiles.add({
        customerId: selectedCustomer.id,
        garmentTypeId: garment.id,
        customerName: selectedCustomer.name,
        garmentName: garment.name,
        templateId: selectedTemplate?.id || null,
        measurements,
        unit: "inches",
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      });

      setShowForm(false);
      setValues({});
    } catch (error) {
      console.error("Save measurement error:", error);
      alert("Unable to save measurements. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteProfile(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this measurement profile?"
    );

    if (!confirmed) return;

    try {
      await db.measurementProfiles.delete(id);
    } catch (error) {
      console.error("Delete measurement error:", error);
      alert("Unable to delete this profile. Please try again.");
    }
  }

  return (
    <div className="measurements-page">
      <div className="measurements-heading">
        <div>
          <h2>Measurements</h2>
          <p>Save and manage customer body measurements.</p>
        </div>

        <button
          className="measurement-add-btn"
          onClick={openForm}
          disabled={!customers.length || !garments.length}
          title={
            !customers.length
              ? "Add a customer first"
              : !garments.length
              ? "Add a garment first"
              : ""
          }
        >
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
            <button
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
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
            <p>
              {profiles.length === 0
                ? "Add a new measurement profile to get started."
                : "Try another search."}
            </p>
          </div>
        ) : (
          filteredProfiles.map((profile) => {
            const customerName =
              profile.customerName ||
              customers.find(
                (item) => item.id === profile.customerId
              )?.name ||
              "Unknown Customer";

            const garmentName =
              profile.garmentName ||
              garments.find(
                (item) => item.id === profile.garmentTypeId
              )?.name ||
              "Unknown Garment";

            return (
              <article
                className="measurement-profile-card"
                key={profile.id}
              >
                <div className="measurement-profile-header">
                  <div className="measurement-profile-identity">
                    <div className="measurement-customer-icon">
                      <User size={20} />
                    </div>

                    <div>
                      <h3>{customerName}</h3>
                      <span>{garmentName}</span>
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
                  Last saved:{" "}
                  {formatDate(
                    profile.updatedAt ||
                    profile.createdAt ||
                    profile.date
                  )}
                </div>

                <div className="measurement-values">
                  {Object.entries(profile.measurements || {}).map(
                    ([name, value]) => (
                      <div className="measurement-value" key={name}>
                        <span>{name}</span>
                        <strong>{value}</strong>
                      </div>
                    )
                  )}
                </div>
              </article>
            );
          })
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
                disabled={saving}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={saveProfile}>
              <label className="measurement-form-label">
                Customer *
                <select
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  required
                >
                  <option value="">Select customer</option>

                  {customers.map((item) => (
                    <option value={item.id} key={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="measurement-form-label">
                Garment Type *
                <select
                  value={garmentId}
                  onChange={(e) => {
                    setGarmentId(e.target.value);
                    setValues({});
                  }}
                  required
                >
                  <option value="">Select garment</option>

                  {garments.map((item) => (
                    <option value={item.id} key={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="measurement-fields-heading">
                <h3>Measurement Details</h3>
                <span>Enter values in inches</span>
              </div>

              {fields.length > 0 ? (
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
              ) : (
                <p>No measurement fields are configured for this garment.</p>
              )}

              <div className="measurement-form-actions">
                <button
                  type="button"
                  className="measurement-cancel-btn"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="measurement-save-btn"
                  disabled={saving || !fields.length}
                >
                  <Save size={17} />
                  {saving ? "Saving..." : "Save Measurements"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
