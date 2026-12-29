import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Ruler,
  Search,
  Users,
  Shirt,
  CalendarDays,
  Pencil,
  ChevronRight,
  X,
  Inbox,
} from "lucide-react";

import db from "../database/localDb";
import CustomerProfile from "./CustomerProfile";
import "../styles/Measurements.css";

const emptyList = [];

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function Measurements() {
  const data = useLiveQuery(async () => {
    const [customers, garments, profiles] = await Promise.all([
      db.customers.toArray(),
      db.garmentTypes.toArray(),
      db.measurementProfiles.toArray(),
    ]);

    return { customers, garments, profiles };
  }, [], null);

  const [search, setSearch] = useState("");
  const [garmentFilter, setGarmentFilter] = useState("All");
  const [unit, setUnit] = useState("inch");
  const [customerId, setCustomerId] = useState(null);

  const customers = data?.customers ?? emptyList;
  const garments = data?.garments ?? emptyList;
  const profiles = data?.profiles ?? emptyList;

  const customerById = useMemo(() => {
    const map = new Map();
    customers.forEach((customer) => map.set(customer.id, customer));
    return map;
  }, [customers]);

  const garmentById = useMemo(() => {
    const map = new Map();
    garments.forEach((garment) => map.set(garment.id, garment));
    return map;
  }, [garments]);

  const records = useMemo(() => {
    return profiles
      .map((profile) => {
        const customer = customerById.get(profile.customerId);
        const garment = garmentById.get(profile.garmentTypeId);

        return {
          ...profile,
          customerName:
            profile.customerName || customer?.name || "Unknown customer",
          garmentName:
            profile.garmentName || garment?.name || "Unknown garment",
        };
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt || b.updatedAt || 0) -
          new Date(a.createdAt || a.updatedAt || 0)
      );
  }, [profiles, customerById, garmentById]);

  const garmentOptions = useMemo(() => {
    const names = new Set(records.map((record) => record.garmentName));
    return ["All", ...Array.from(names).sort((a, b) => a.localeCompare(b))];
  }, [records]);

  const filteredRecords = useMemo(() => {
    const term = search.toLowerCase().trim();

    return records.filter((record) => {
      const matchesGarment =
        garmentFilter === "All" || record.garmentName === garmentFilter;

      const matchesSearch =
        !term ||
        record.customerName.toLowerCase().includes(term) ||
        record.garmentName.toLowerCase().includes(term) ||
        Object.keys(record.measurements || {}).some((key) =>
          key.toLowerCase().includes(term)
        );

      return matchesGarment && matchesSearch;
    });
  }, [records, search, garmentFilter]);

  const convertValue = (raw) => {
    const numeric = Number(raw);
    if (!Number.isFinite(numeric)) return raw;
    if (unit === "inch") return raw;
    const converted = numeric * 2.54;
    return Number.isInteger(converted) ? converted : converted.toFixed(1);
  };

  const stats = useMemo(() => {
    const customerIds = new Set(records.map((record) => record.customerId));
    const garmentIds = new Set(records.map((record) => record.garmentTypeId));

    return {
      totalProfiles: records.length,
      totalCustomers: customerIds.size,
      totalGarments: garmentIds.size,
    };
  }, [records]);

  if (customerId !== null) {
    return (
      <CustomerProfile
        customerId={customerId}
        onBack={() => setCustomerId(null)}
      />
    );
  }

  return (
    <div className="measurements-page">
      <div className="measurements-heading">
        <div>
          <h2>Measurements</h2>
          <p>All saved customer measurement profiles in one place.</p>
        </div>

        <div className="measurements-unit-toggle">
          <button
            type="button"
            className={unit === "inch" ? "active" : ""}
            onClick={() => setUnit("inch")}
          >
            Inches
          </button>
          <button
            type="button"
            className={unit === "cm" ? "active" : ""}
            onClick={() => setUnit("cm")}
          >
            cm
          </button>
        </div>
      </div>

      <div className="measurements-stats">
        <div className="measurement-stat-card">
          <div className="measurement-stat-icon purple">
            <Ruler size={21} />
          </div>
          <div>
            <span>Measurement Profiles</span>
            <h3>{stats.totalProfiles}</h3>
          </div>
        </div>

        <div className="measurement-stat-card">
          <div className="measurement-stat-icon green">
            <Users size={21} />
          </div>
          <div>
            <span>Customers Measured</span>
            <h3>{stats.totalCustomers}</h3>
          </div>
        </div>

        <div className="measurement-stat-card">
          <div className="measurement-stat-icon blue">
            <Shirt size={21} />
          </div>
          <div>
            <span>Garment Types</span>
            <h3>{stats.totalGarments}</h3>
          </div>
        </div>
      </div>

      <div className="measurements-toolbar">
        <div className="measurement-search">
          <Search size={19} />
          <input
            type="text"
            placeholder="Search by customer, garment or field..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {search && (
            <button
              type="button"
              className="measurement-search-clear"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="measurement-filters">
          {garmentOptions.map((option) => (
            <button
              key={option}
              type="button"
              className={garmentFilter === option ? "active" : ""}
              onClick={() => setGarmentFilter(option)}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      {!data ? (
        <div className="measurements-empty">
          <p>Loading measurements...</p>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="measurements-empty">
          <Inbox size={36} />
          <h3>
            {records.length === 0
              ? "No measurements saved yet"
              : "No matching measurement records"}
          </h3>
          <p>
            {records.length === 0
              ? "Open a customer profile to add garment measurements."
              : "Try a different search or garment filter."}
          </p>
        </div>
      ) : (
        <div className="measurements-list">
          {filteredRecords.map((record) => (
            <article className="measurement-card" key={record.id}>
              <div className="measurement-card-top">
                <button
                  type="button"
                  className="measurement-customer"
                  onClick={() => setCustomerId(record.customerId)}
                >
                  <span className="measurement-avatar">
                    {record.customerName.charAt(0).toUpperCase()}
                  </span>
                  <span className="measurement-customer-text">
                    <strong>{record.customerName}</strong>
                    <small>{record.garmentName}</small>
                  </span>
                </button>

                <span className="measurement-date">
                  <CalendarDays size={14} />
                  {formatDate(record.updatedAt || record.createdAt)}
                </span>
              </div>

              <div className="measurement-values">
                {Object.entries(record.measurements || {}).map(
                  ([field, value]) => (
                    <div className="measurement-value" key={field}>
                      <span>{field}</span>
                      <strong>
                        {value === "—" || value === ""
                          ? "—"
                          : `${convertValue(value)}${unit === "inch" ? "″" : " cm"}`}
                      </strong>
                    </div>
                  )
                )}
              </div>

              <div className="measurement-card-actions">
                <button
                  type="button"
                  onClick={() => setCustomerId(record.customerId)}
                >
                  <Pencil size={14} />
                  Open in customer profile
                  <ChevronRight size={15} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
