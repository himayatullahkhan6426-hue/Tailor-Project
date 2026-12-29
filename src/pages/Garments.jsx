import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Shirt,
  Search,
  Scissors,
  CheckCircle2,
  Layers,
  Ruler,
  ChevronDown,
  ChevronUp,
  X,
} from "lucide-react";

import db from "../database/localDb";
import { getDefaultTemplate } from "../services/measurementTemplateService";
import "../styles/Garments.css";

const categories = ["All", "Traditional", "Formal", "Casual", "Outerwear"];
const emptyList = [];

export default function Garments() {
  const data = useLiveQuery(async () => {
    const [garments, templates, orderItems] = await Promise.all([
      db.garmentTypes.toArray(),
      db.measurementTemplates.toArray(),
      db.orderItems.toArray(),
    ]);

    return { garments, templates, orderItems };
  }, [], null);

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [expandedId, setExpandedId] = useState(null);

  const garments = useMemo(() => {
    return [...(data?.garments || [])].sort((a, b) =>
      String(a.name || "").localeCompare(String(b.name || ""))
    );
  }, [data]);

  const templates = data?.templates ?? emptyList;
  const orderItems = data?.orderItems ?? emptyList;

  const templateByGarment = useMemo(() => {
    const map = new Map();
    templates.forEach((template) =>
      map.set(Number(template.garmentTypeId), template)
    );
    return map;
  }, [templates]);

  const usageByGarment = useMemo(() => {
    const map = new Map();
    orderItems.forEach((item) => {
      const id = Number(item.garmentTypeId);
      if (!Number.isFinite(id)) return;
      map.set(id, (map.get(id) || 0) + Number(item.quantity || 1));
    });
    return map;
  }, [orderItems]);

  const fieldsFor = (garment) => {
    const template = templateByGarment.get(Number(garment.id));
    const fields = template?.fields || template?.measurements;

    if (Array.isArray(fields)) {
      return fields
        .map((field) =>
          typeof field === "string" ? field : field?.name || field?.label
        )
        .filter(Boolean);
    }

    if (fields && typeof fields === "object") return Object.keys(fields);

    return getDefaultTemplate(garment.name);
  };

  const filteredGarments = useMemo(() => {
    const term = search.toLowerCase().trim();

    return garments.filter((garment) => {
      const matchesCategory =
        activeCategory === "All" || garment.category === activeCategory;

      const matchesSearch =
        !term ||
        garment.name?.toLowerCase().includes(term) ||
        garment.category?.toLowerCase().includes(term) ||
        garment.description?.toLowerCase().includes(term);

      return matchesCategory && matchesSearch;
    });
  }, [garments, search, activeCategory]);

  const stats = useMemo(() => {
    const categorySet = new Set(garments.map((item) => item.category));
    const active = garments.filter((item) => item.isActive !== false).length;
    const used = garments.filter(
      (item) => (usageByGarment.get(Number(item.id)) || 0) > 0
    ).length;

    return {
      total: garments.length,
      categories: categorySet.size,
      active,
      used,
    };
  }, [garments, usageByGarment]);

  const countCategory = (category) => {
    if (category === "All") return garments.length;
    return garments.filter((item) => item.category === category).length;
  };

  return (
    <div className="garments-page">
      <div className="garments-page-heading">
        <div>
          <h2>Garments</h2>
          <p>
            Your garment catalogue with measurement fields used for each type.
          </p>
        </div>
      </div>

      <div className="garments-page-stats">
        <div className="garment-page-stat-card">
          <div className="garment-page-stat-icon purple">
            <Shirt size={21} />
          </div>
          <div>
            <span>Total Garments</span>
            <h3>{stats.total}</h3>
          </div>
        </div>

        <div className="garment-page-stat-card">
          <div className="garment-page-stat-icon green">
            <Scissors size={21} />
          </div>
          <div>
            <span>Categories</span>
            <h3>{stats.categories}</h3>
          </div>
        </div>

        <div className="garment-page-stat-card">
          <div className="garment-page-stat-icon blue">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Active</span>
            <h3>{stats.active}</h3>
          </div>
        </div>

        <div className="garment-page-stat-card">
          <div className="garment-page-stat-icon orange">
            <Layers size={21} />
          </div>
          <div>
            <span>Ordered</span>
            <h3>{stats.used}</h3>
          </div>
        </div>
      </div>

      <div className="garments-page-toolbar">
        <div className="garment-page-search">
          <Search size={19} />
          <input
            type="text"
            placeholder="Search garments..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {search && (
            <button
              type="button"
              className="garment-page-search-clear"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="garment-page-categories">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              className={activeCategory === category ? "active" : ""}
              onClick={() => setActiveCategory(category)}
            >
              {category}
              <span>{countCategory(category)}</span>
            </button>
          ))}
        </div>
      </div>

      {!data ? (
        <div className="garments-page-empty">
          <p>Loading garments...</p>
        </div>
      ) : filteredGarments.length === 0 ? (
        <div className="garments-page-empty">
          <Shirt size={36} />
          <h3>
            {garments.length === 0
              ? "No garments available"
              : "No matching garments"}
          </h3>
          <p>
            {garments.length === 0
              ? "Add garments from Settings to start creating orders."
              : "Try another search or category."}
          </p>
        </div>
      ) : (
        <div className="garments-page-grid">
          {filteredGarments.map((garment) => {
            const fields = fieldsFor(garment);
            const expanded = expandedId === garment.id;
            const ordered = usageByGarment.get(Number(garment.id)) || 0;

            return (
              <article
                className={`garment-page-card ${
                  garment.isActive === false ? "inactive" : ""
                }`}
                key={garment.id}
              >
                <div className="garment-page-card-top">
                  <div className="garment-page-card-icon">
                    <Shirt size={24} />
                  </div>

                  <div className="garment-page-badges">
                    <span className="garment-page-category">
                      {garment.category}
                    </span>
                    {garment.isActive === false && (
                      <span className="garment-page-inactive">Inactive</span>
                    )}
                  </div>
                </div>

                <h3>{garment.name}</h3>
                <p className="garment-page-description">
                  {garment.description || "No description added."}
                </p>

                <div className="garment-page-meta">
                  <span>
                    <Ruler size={14} /> {fields.length} measurement fields
                  </span>
                  <span>
                    <Layers size={14} /> {ordered} ordered
                  </span>
                </div>

                <button
                  type="button"
                  className="garment-page-fields-toggle"
                  onClick={() =>
                    setExpandedId(expanded ? null : garment.id)
                  }
                >
                  {expanded ? "Hide fields" : "View measurement fields"}
                  {expanded ? (
                    <ChevronUp size={15} />
                  ) : (
                    <ChevronDown size={15} />
                  )}
                </button>

                {expanded && (
                  <div className="garment-page-fields">
                    {fields.map((field) => (
                      <span key={field}>{field}</span>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
