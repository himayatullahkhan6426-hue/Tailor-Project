
import { useState } from "react";
import {
  Search,
  Plus,
  Users,
  Phone,
  MapPin,
  MoreVertical,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import "../styles/Customers.css";

const initialCustomers = [
  {
    id: 1,
    name: "Ahmed Khan",
    phone: "0300 1234567",
    address: "Peshawar",
    totalOrders: 5,
  },
  {
    id: 2,
    name: "Muhammad Usman",
    phone: "0312 7654321",
    address: "Hayatabad",
    totalOrders: 3,
  },
  {
    id: 3,
    name: "Bilal Ahmad",
    phone: "0345 1122334",
    address: "University Town",
    totalOrders: 8,
  },
];

export default function Customers() {
  const [customers, setCustomers] = useState(initialCustomers);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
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
    setForm({ name: "", phone: "", address: "" });
    setShowForm(true);
  }

  function openEditForm(customer) {
    setEditingId(customer.id);
    setForm({
      name: customer.name,
      phone: customer.phone,
      address: customer.address,
    });
    setShowForm(true);
  }

  function handleSubmit(e) {
    e.preventDefault();

    if (!form.name.trim() || !form.phone.trim()) return;

    if (editingId !== null) {
      setCustomers((current) =>
        current.map((customer) =>
          customer.id === editingId
            ? { ...customer, ...form }
            : customer
        )
      );
    } else {
      setCustomers((current) => [
        {
          id: Date.now(),
          ...form,
          totalOrders: 0,
        },
        ...current,
      ]);
    }

    setShowForm(false);
    setEditingId(null);
    setForm({ name: "", phone: "", address: "" });
  }

  function deleteCustomer(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this customer?"
    );

    if (confirmed) {
      setCustomers((current) =>
        current.filter((customer) => customer.id !== id)
      );
    }
  }

  return (
    <div className="customers-page">
      <div className="customers-heading">
        <div>
          <h1>Customers</h1>
          <p>Manage your customer information and profiles.</p>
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
            <button onClick={() => setSearch("")} aria-label="Clear search">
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
            <h3>No customers found</h3>
            <p>Try another search or add a new customer.</p>
          </div>
        ) : (
          filteredCustomers.map((customer) => (
            <div className="customer-card" key={customer.id}>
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
                  <span>{customer.address || "No address added"}</span>
                </div>
              </div>

              <div className="customer-orders">
                <strong>{customer.totalOrders}</strong>
                <span>Orders</span>
              </div>

              <div className="customer-actions">
                <button
                  onClick={() => openEditForm(customer)}
                  aria-label="Edit customer"
                  title="Edit"
                >
                  <Pencil size={17} />
                </button>

                <button
                  onClick={() => deleteCustomer(customer.id)}
                  aria-label="Delete customer"
                  title="Delete"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {showForm && (
        <div className="customer-modal-overlay">
          <div className="customer-modal">
            <div className="customer-modal-header">
              <div>
                <h2>
                  {editingId !== null ? "Edit Customer" : "Add New Customer"}
                </h2>
                <p>Enter the customer's details below.</p>
              </div>

              <button
                className="customer-close-btn"
                onClick={() => setShowForm(false)}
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
                    setForm({ ...form, name: e.target.value })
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
                    setForm({ ...form, phone: e.target.value })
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
                    setForm({ ...form, address: e.target.value })
                  }
                />
              </label>

              <div className="customer-form-actions">
                <button
                  type="button"
                  className="customer-cancel-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="customer-save-btn">
                  {editingId !== null ? "Update Customer" : "Save Customer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
