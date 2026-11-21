
import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Plus,
  Search,
  Shirt,
  Pencil,
  Trash2,
  X,
  Scissors,
  CheckCircle2,
} from "lucide-react";

import { getGarments, addGarment, updateGarment, deactivateGarment } from "../services/garmentService";
import "../styles/Garments.css";

const categories = ["All", "Traditional", "Formal", "Casual", "Outerwear"];

function Garments() {
  const garments = useLiveQuery(() => getGarments(), [], []);

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    category: "Traditional",
    description: "",
  });

  const filteredGarments = useMemo(() => {
    const list = garments || [];

    return list.filter((garment) => {
      const matchesCategory =
        activeCategory === "All" ||
        garment.category === activeCategory;

      const searchTerm = search.toLowerCase().trim();

      const matchesSearch =
        garment.name?.toLowerCase().includes(searchTerm) ||
        garment.category?.toLowerCase().includes(searchTerm);

      return matchesCategory && matchesSearch;
    });
  }, [garments, search, activeCategory]);

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      name: "",
      category: "Traditional",
      description: "",
    });
    setShowModal(true);
  };

  const openEditModal = (garment) => {
    setEditingId(garment.id);

    setForm({
      name: garment.name || "",
      category: garment.category || "Traditional",
      description: garment.description || "",
    });

    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const name = form.name.trim();

    if (!name || saving) return;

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
      setSaving(true);

      const garmentData = {
        name,
        category: form.category,
        description: form.description.trim(),
      };

      if (editingId !== null) {
        await updateGarment(editingId, garmentData);
      } else {
        await addGarment(garmentData);
      }

      setShowModal(false);
      setEditingId(null);
    } catch (error) {
      console.error("Garment save error:", error);
      alert("Unable to save garment. Please try again.");
    } finally {
      setSaving(false);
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

  const getCategoryCount = (category) => {
    const list = garments || [];

    if (category === "All") return list.length;

    return list.filter(
      (item) => item.category === category
    ).length;
  };

  const availableCategories = new Set(
    (garments || []).map((item) => item.category)
  );

  return (
    <div className="garments-page">
      <div className="garments-heading">
        <div>
          <h2>Garments</h2>
          <p>Manage the clothing types offered by your tailoring shop.</p>
        </div>

        <button className="garment-add-btn" onClick={openAddModal}>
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
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="garment-categories">
        {categories.map((category) => (
          <button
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
              <button onClick={() => openEditModal(garment)}>
                <Pencil size={15} />
                Edit
              </button>

              <button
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

      {showModal && (
        <div
          className="garment-modal-overlay"
          onClick={() => !saving && setShowModal(false)}
        >
          <div
            className="garment-modal"
            onClick={(e) => e.stopPropagation()}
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
                onClick={() => setShowModal(false)}
                disabled={saving}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="garment-form-group">
                <label>Garment Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Shalwar Kameez"
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  required
                  autoFocus
                />
              </div>

              <div className="garment-form-group">
                <label>Category *</label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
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
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </div>

              <div className="garment-modal-actions">
                <button
                  type="button"
                  className="garment-cancel-btn"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="garment-save-btn"
                  disabled={saving}
                >
                  {saving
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

export default Garments;
