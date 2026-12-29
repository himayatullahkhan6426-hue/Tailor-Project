
import { useEffect, useState } from "react";
import {
  Search,
  Plus,
  Users,
  Phone,
  MapPin,
  Pencil,
  Trash2,
  X,
  ChevronRight,
} from "lucide-react";
import { useLiveQuery } from "dexie-react-hooks";

import db from "../database/localDb";
import {
  addCustomer,
  updateCustomer,
  deleteCustomer,
} from "../services/customerService";

import CustomerProfile from "./CustomerProfile";
import "../styles/Customers.css";

export default function Customers({ initialAction = null, onIntentHandled } = {}) {
  const customers = useLiveQuery(
    () => db.customers.orderBy("name").toArray(),
    [],
    []
  );

  const orders = useLiveQuery(
    () => db.orders.toArray(),
    [],
    []
  );

  const measurements = useLiveQuery(
    () => db.measurementProfiles.toArray(),
    [],
    []
  );

  const [search, setSearch] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
  });

  const filteredCustomers = customers.filter((customer) =>
    `${customer.name} ${customer.phone}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  function openAddForm() {
    setEditingId(null);

    setForm({
      name: "",
      phone: "",
      address: "",
    });

    setError("");
    setShowForm(true);
  }

  // Support deep links such as the dashboard "Add Customer" quick action.
  useEffect(() => {
    if (initialAction === "add-customer") {
      openAddForm();
      onIntentHandled?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAction]);

  function openEditForm(customer) {
    setEditingId(customer.id);

    setForm({
      name: customer.name || "",
      phone: customer.phone || "",
      address: customer.address || "",
    });

    setError("");
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (!form.name.trim() || !form.phone.trim()) {
      setError("Please enter customer name and phone number.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      if (editingId !== null) {
        await updateCustomer(editingId, {
          name: form.name.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
        });
      } else {
        await addCustomer({
          name: form.name.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
        });
      }

      setShowForm(false);
      setEditingId(null);

      setForm({
        name: "",
        phone: "",
        address: "",
      });
    } catch (err) {
      console.error("Customer save error:", err);
      setError(err.message || "Unable to save customer.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(customer) {
    const customerOrders = orders.filter(
      (order) => order.customerId === customer.id
    );

    const customerMeasurements = measurements.filter(
      (measurement) => measurement.customerId === customer.id
    );

    if (customerOrders.length > 0 || customerMeasurements.length > 0) {
      window.alert(
        "This customer has existing orders or measurement records. " +
        "The customer cannot be deleted because historical records must be preserved."
      );
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete ${customer.name}?`
    );

    if (!confirmed) return;

    try {
      await deleteCustomer(customer.id);
    } catch (err) {
      console.error("Customer delete error:", err);
      window.alert("Unable to delete customer.");
    }
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setError("");
  }

  if (selectedCustomerId !== null) {
    return (
      <CustomerProfile
        customerId={selectedCustomerId}
        onBack={() => setSelectedCustomerId(null)}
        onEdit={(customer) => openEditForm(customer)}
      />
    );
  }

  return (
    <div className="customers-page">
      <div className="customers-heading">
        <div>
          <h1>Customers</h1>
          <p>Manage your customers and their complete profiles.</p>
        </div>

        <button className="customer-add-btn" onClick={openAddForm}>
          <Plus size={19} />
          <span>Add Customer</span>
        </button>
      </div>

      <div className="customer-stats">
        <div className="customer-stat-card">
          <div className="customer-stat-icon">
            <Users size={21} />
          </div>

          <div>
            <span>Total Customers</span>
            <h2>{customers.length}</h2>
          </div>
        </div>
      </div>

      <div className="customer-toolbar">
        <div className="customer-search">
          <Search size={19} />

          <input
            type="text"
            placeholder="Search by name or phone..."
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

        <span className="customer-count">
          {filteredCustomers.length} customers
        </span>
      </div>

      <div className="customers-list">
        {filteredCustomers.length === 0 ? (
          <div className="customers-empty">
            <Users size={35} />

            <h3>
              {search ? "No customers found" : "No customers yet"}
            </h3>

            <p>
              {search
                ? "Try another search or add a new customer."
                : "Add your first customer to get started."}
            </p>
          </div>
        ) : (
          filteredCustomers.map((customer) => {
            const totalOrders = orders.filter(
              (order) => order.customerId === customer.id
            ).length;

            const totalMeasurements = measurements.filter(
              (measurement) => measurement.customerId === customer.id
            ).length;

            return (
              <div
                className="customer-card customer-card-clickable"
                key={customer.id}
                onClick={() => setSelectedCustomerId(customer.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedCustomerId(customer.id);
                  }
                }}
              >
                <div className="customer-avatar">
                  {customer.name.charAt(0).toUpperCase()}
                </div>

                <div className="customer-info">
                  <h3>{customer.name}</h3>

                  <div className="customer-detail">
                    <Phone size={14} />
                    <span>{customer.phone}</span>
                  </div>

                  <div className="customer-detail">
                    <MapPin size={14} />
                    <span>
                      {customer.address || "No address added"}
                    </span>
                  </div>

                  <div className="customer-profile-counts">
                    {totalOrders} Orders · {totalMeasurements} Measurement Profiles
                  </div>
                </div>

                <div className="customer-orders">
                  <strong>{totalOrders}</strong>
                  <span>Orders</span>
                </div>

                <div
                  className="customer-actions"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => openEditForm(customer)}
                    aria-label="Edit customer"
                    title="Edit"
                  >
                    <Pencil size={17} />
                  </button>

                  <button
                    onClick={() => handleDelete(customer)}
                    aria-label="Delete customer"
                    title="Delete"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>

                <ChevronRight
                  className="customer-open-icon"
                  size={19}
                />
              </div>
            );
          })
        )}
      </div>

      {showForm && (
        <div className="customer-modal-overlay">
          <div className="customer-modal">
            <div className="customer-modal-header">
              <div>
                <h2>
                  {editingId !== null
                    ? "Edit Customer"
                    : "Add New Customer"}
                </h2>

                <p>Enter the customer's details below.</p>
              </div>

              <button
                className="customer-close-btn"
                onClick={closeForm}
                aria-label="Close form"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>
                Customer Name *
                <input
                  type="text"
                  placeholder="Enter full name"
                  value={form.name}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      name: e.target.value,
                    })
                  }
                  required
                />
              </label>

              <label>
                Phone Number *
                <input
                  type="tel"
                  placeholder="03XX XXXXXXX"
                  value={form.phone}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      phone: e.target.value,
                    })
                  }
                  required
                />
              </label>

              <label>
                Address
                <input
                  type="text"
                  placeholder="Enter address or area"
                  value={form.address}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      address: e.target.value,
                    })
                  }
                />
              </label>

              {error && (
                <p className="customer-form-error">
                  {error}
                </p>
              )}

              <div className="customer-form-actions">
                <button
                  type="button"
                  className="customer-cancel-btn"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="customer-save-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId !== null
                      ? "Update Customer"
                      : "Save Customer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
