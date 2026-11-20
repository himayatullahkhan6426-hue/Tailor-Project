
import { useMemo, useState } from "react";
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
import "../styles/Garments.css";

const initialGarments = [
  { id: 1, name: "Shalwar Kameez", category: "Traditional", description: "Traditional men's outfit" },
  { id: 2, name: "Kurta", category: "Traditional", description: "Traditional men's kurta" },
  { id: 3, name: "Waistcoat", category: "Traditional", description: "Men's waistcoat" },
  { id: 4, name: "Sherwani", category: "Traditional", description: "Formal traditional outfit" },
  { id: 5, name: "Prince Coat", category: "Traditional", description: "Traditional formal coat" },
  { id: 6, name: "Formal Shirt", category: "Formal", description: "Men's formal shirt" },
  { id: 7, name: "Formal Pant", category: "Formal", description: "Men's formal trousers" },
  { id: 8, name: "Formal Suit", category: "Formal", description: "Men's formal suit" },
  { id: 9, name: "Blazer", category: "Formal", description: "Men's blazer" },
  { id: 10, name: "Tuxedo", category: "Formal", description: "Men's tuxedo" },
  { id: 11, name: "Casual Shirt", category: "Casual", description: "Everyday casual shirt" },
  { id: 12, name: "Casual Pant", category: "Casual", description: "Everyday casual trousers" },
  { id: 13, name: "Jeans", category: "Casual", description: "Men's jeans" },
  { id: 14, name: "Polo Shirt", category: "Casual", description: "Men's polo shirt" },
  { id: 15, name: "Jacket", category: "Outerwear", description: "Men's jacket" },
  { id: 16, name: "Overcoat", category: "Outerwear", description: "Men's overcoat" },
];

const categories = ["All", "Traditional", "Formal", "Casual", "Outerwear"];

function Garments() {
  const [garments, setGarments] = useState(initialGarments);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: "",
    category: "Traditional",
    description: "",
  });

  const filteredGarments = useMemo(() => {
    return garments.filter((garment) => {
      const matchesCategory =
        activeCategory === "All" || garment.category === activeCategory;

      const matchesSearch =
        garment.name.toLowerCase().includes(search.toLowerCase()) ||
        garment.category.toLowerCase().includes(search.toLowerCase());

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
      name: garment.name,
      category: garment.category,
      description: garment.description,
    });
    setShowModal(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const name = form.name.trim();

    if (!name) return;

    const duplicate = garments.some(
      (garment) =>
        garment.name.toLowerCase() === name.toLowerCase() &&
        garment.id !== editingId
    );

    if (duplicate) {
      alert("This garment already exists.");
      return;
    }

    if (editingId !== null) {
      setGarments((previous) =>
        previous.map((garment) =>
          garment.id === editingId
            ? { ...garment, ...form, name }
            : garment
        )
      );
    } else {
      setGarments((previous) => [
        ...previous,
        {
          id: Date.now(),
          ...form,
          name,
        },
      ]);
    }

    setShowModal(false);
  };

  const deleteGarment = (id) => {
    const garment = garments.find((item) => item.id === id);

    if (!garment) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete ${garment.name}?`
    );

    if (confirmed) {
      setGarments((previous) =>
        previous.filter((item) => item.id !== id)
      );
    }
  };

  const getCategoryCount = (category) => {
    if (category === "All") return garments.length;

    return garments.filter((item) => item.category === category).length;
  };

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
            <h3>{garments.length}</h3>
          </div>
        </div>

        <div className="garment-stat-card">
          <div className="garment-stat-icon green">
            <Scissors size={21} />
          </div>
          <div>
            <span>Categories</span>
            <h3>{categories.length - 1}</h3>
          </div>
        </div>

        <div className="garment-stat-card">
          <div className="garment-stat-icon blue">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Available Garments</span>
            <h3>{garments.length}</h3>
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
          onClick={() => setShowModal(false)}
        >
          <div
            className="garment-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="garment-modal-header">
              <div>
                <h3>{editingId !== null ? "Edit Garment" : "Add Garment"}</h3>
                <p>Enter the garment details below.</p>
              </div>

              <button
                className="garment-close-btn"
                onClick={() => setShowModal(false)}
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
                >
                  Cancel
                </button>

                <button type="submit" className="garment-save-btn">
                  {editingId !== null ? "Save Changes" : "Add Garment"}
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
