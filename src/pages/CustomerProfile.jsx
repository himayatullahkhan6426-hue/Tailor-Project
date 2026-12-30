
import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowLeft, Phone, MapPin, Ruler, Plus, ShoppingBag,
  CreditCard, Wallet, CalendarDays, X, Save, Shirt,
  Pencil, Trash2, Minus,
} from "lucide-react";

import db from "../database/localDb";
import {
  getMeasurementIconComponent,
  guessDefaultMeasurementIcon,
  normalizeTemplateFields,
} from "../utils/measurementIcons";
import "../styles/CustomerProfile.css";
import "../styles/Orders.css";

const defaultMeasurementFields = {
  "Shalwar Kameez": [
    { name: "Chest", icon: "shirt" },
    { name: "Waist", icon: "move-horizontal" },
    { name: "Hip", icon: "move-horizontal" },
    { name: "Shoulder", icon: "arrow-left-right" },
    { name: "Sleeve", icon: "move-vertical" },
    { name: "Shirt Length", icon: "arrow-up-down" },
    { name: "Trouser Length", icon: "arrow-up-down" },
    { name: "Thigh", icon: "maximize" },
    { name: "Bottom", icon: "layers" },
  ],
  Kurta: [
    { name: "Chest", icon: "shirt" },
    { name: "Waist", icon: "move-horizontal" },
    { name: "Hip", icon: "move-horizontal" },
    { name: "Shoulder", icon: "arrow-left-right" },
    { name: "Sleeve", icon: "move-vertical" },
    { name: "Kurta Length", icon: "arrow-up-down" },
    { name: "Collar", icon: "circle" },
  ],
};

const fallbackFields = [
  { name: "Chest", icon: "shirt" },
  { name: "Waist", icon: "move-horizontal" },
  { name: "Shoulder", icon: "arrow-left-right" },
  { name: "Sleeve", icon: "move-vertical" },
  { name: "Length", icon: "arrow-up-down" },
];
const orderStatuses = ["Pending", "In Progress", "Ready", "Delivered"];

function getToday() {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
}

function getOrderTotal(items) {
  return (items || []).reduce(
    (sum, item) =>
      sum + Number(item.quantity || 0) * Number(item.price || 0),
    0
  );
}

function getTemplateFields(template, garmentName) {
  const templateFields = template?.fields || template?.measurements;
  const normalized = normalizeTemplateFields(templateFields);

  if (normalized.length > 0) {
    return normalized;
  }

  return defaultMeasurementFields[garmentName] || fallbackFields;
}

function formatCurrency(value) {
  return `Rs. ${Number(value || 0).toLocaleString("en-PK")}`;
}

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

function getPaymentDate(payment) {
  return payment.paymentDate || payment.date || "";
}

export default function CustomerProfile({ customerId, onBack, onEdit }) {
  const data = useLiveQuery(async () => {
    if (customerId === undefined || customerId === null) return null;

    const id = Number(customerId);

    const [customer, garments, templates, measurements, orders, payments, orderItems] =
      await Promise.all([
        db.customers.get(id),
        db.garmentTypes.toArray(),
        db.measurementTemplates.toArray(),
        db.measurementProfiles.where("customerId").equals(id).toArray(),
        db.orders.where("customerId").equals(id).toArray(),
        db.payments.where("customerId").equals(id).toArray(),
        db.orderItems.toArray(),
      ]);

    return {
      customer,
      garments,
      templates,
      measurements: measurements.sort(
        (a, b) => new Date(b.createdAt || b.date || 0) - new Date(a.createdAt || a.date || 0)
      ),
      orders: orders.sort(
        (a, b) => new Date(b.orderDate || 0) - new Date(a.orderDate || 0)
      ),
      payments: payments.sort(
        (a, b) => new Date(getPaymentDate(b) || 0) - new Date(getPaymentDate(a) || 0)
      ),
      orderItems,
    };
  }, [customerId], null);

  // Measurement states
  const [showMeasurementForm, setShowMeasurementForm] = useState(false);
  const [editingProfileId, setEditingProfileId] = useState(null);
  const [garmentId, setGarmentId] = useState("");
  const [values, setValues] = useState({});
  const [saving, setSaving] = useState(false);
  const [deletingProfileId, setDeletingProfileId] = useState(null);

  // Order states
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [orderForm, setOrderForm] = useState({
    phone: "",
    orderDate: getToday(),
    deliveryDate: "",
    status: "Pending",
    items: [{ garmentTypeId: "", quantity: 1, price: "" }],
    advance: "0",
    paymentMethod: "Cash",
    notes: "",
  });

  const customer = data?.customer;
  const garments = data?.garments || [];
  const templates = data?.templates || [];
  const measurements = data?.measurements || [];
  const orders = data?.orders || [];
  const payments = data?.payments || [];
  const orderItems = data?.orderItems || [];

  const activeGarments = garments.filter((garment) => garment.isActive !== false);

  const editingProfile = measurements.find(
    (profile) => Number(profile.id) === Number(editingProfileId)
  );

  const selectedGarment = garments.find(
    (garment) => String(garment.id) === String(garmentId)
  );

  const selectedTemplate = templates.find(
    (template) => String(template.garmentTypeId) === String(garmentId)
  );

  const templateFields = selectedGarment
    ? getTemplateFields(selectedTemplate, selectedGarment.name)
    : [];

  const getFieldIcon = (garmentTypeId, fieldName) => {
    const template = templates.find(
      (item) => String(item.garmentTypeId) === String(garmentTypeId)
    );
    const garment = garments.find(
      (item) => String(item.id) === String(garmentTypeId)
    );
    const list = getTemplateFields(template, garment?.name);
    const match = list.find(
      (item) => item.name.toLowerCase() === String(fieldName).toLowerCase()
    );
    return match?.icon || guessDefaultMeasurementIcon(fieldName);
  };

  const fields = editingProfile
    ? (() => {
        const map = new Map();
        templateFields.forEach((field) => {
          map.set(field.name.toLowerCase(), field);
        });
        Object.keys(editingProfile.measurements || {}).forEach((name) => {
          const key = name.toLowerCase();
          if (!map.has(key)) {
            map.set(key, {
              name,
              icon: guessDefaultMeasurementIcon(name),
            });
          }
        });
        return Array.from(map.values());
      })()
    : templateFields;

  // Display old advance payments even if they do not yet have payment records.
  const paymentRecords = useMemo(() => {
    const records = [...payments];

    orders.forEach((order) => {
      const hasPaymentRecords = payments.some(
        (payment) => Number(payment.orderId) === Number(order.id)
      );

      if (!hasPaymentRecords && Number(order.advance || 0) > 0) {
        records.push({
          id: `legacy-${order.id}`,
          legacy: true,
          customerId: order.customerId,
          customerName: order.customerName || customer?.name || "",
          orderId: order.id,
          amount: Number(order.advance),
          method: "Cash",
          paymentDate: order.orderDate || "",
          date: order.orderDate || "",
          notes: "Previously recorded advance payment",
        });
      }
    });

    return records.sort(
      (a, b) => new Date(getPaymentDate(b) || 0) - new Date(getPaymentDate(a) || 0)
    );
  }, [payments, orders, customer]);

  const financials = useMemo(() => {
    const validOrders = orders.filter((order) => order.status !== "Cancelled");

    const orderBalances = validOrders.map((order) => {
      const orderPayments = paymentRecords.filter(
        (payment) => Number(payment.orderId) === Number(order.id)
      );

      const paid = orderPayments.reduce(
        (sum, payment) => sum + Number(payment.amount || 0),
        0
      );

      const total = Number(order.totalAmount || 0);

      return {
        orderId: order.id,
        total,
        paid,
        unpaid: Math.max(0, total - paid),
      };
    });

    return {
      totalOrders: orders.length,
      totalPaid: paymentRecords.reduce(
        (sum, payment) => sum + Number(payment.amount || 0),
        0
      ),
      totalUnpaid: orderBalances.reduce((sum, order) => sum + order.unpaid, 0),
      orderBalances,
    };
  }, [orders, paymentRecords]);

  const customerGarments = useMemo(() => {
    const map = new Map();

    measurements.forEach((profile) => {
      const id = profile.garmentTypeId;

      if (!map.has(id)) {
        map.set(id, {
          garmentId: id,
          garmentName:
            profile.garmentName ||
            garments.find((item) => item.id === id)?.name ||
            "Unknown Garment",
          profiles: [],
        });
      }

      map.get(id).profiles.push(profile);
    });

    return Array.from(map.values());
  }, [measurements, garments]);

  // ---------------- MEASUREMENTS ----------------

  function openMeasurementForm(profile = null, preferredGarmentId = "") {
    setEditingProfileId(profile?.id ?? null);

    const selectedId = profile
      ? String(profile.garmentTypeId)
      : String(preferredGarmentId || activeGarments[0]?.id || "");

    setGarmentId(selectedId);
    setValues(profile ? { ...(profile.measurements || {}) } : {});
    setShowMeasurementForm(true);
  }

  function closeMeasurementForm() {
    if (saving) return;
    setShowMeasurementForm(false);
    setEditingProfileId(null);
    setGarmentId("");
    setValues({});
  }

  function updateMeasurement(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function saveMeasurements(e) {
    e.preventDefault();
    if (!customer || !selectedGarment || saving) return;

    const measurementValues = Object.fromEntries(
      fields.map((field) => [field.name, values[field.name]?.trim() || "—"])
    );

    try {
      setSaving(true);
      const now = new Date().toISOString();

      if (editingProfileId !== null) {
        await db.measurementProfiles.update(editingProfileId, {
          customerId: customer.id,
          garmentTypeId: selectedGarment.id,
          customerName: customer.name,
          garmentName: selectedGarment.name,
          templateId: selectedTemplate?.id || null,
          measurements: measurementValues,
          unit: editingProfile?.unit || "inches",
          updatedAt: now,
        });
      } else {
        await db.measurementProfiles.add({
          customerId: customer.id,
          garmentTypeId: selectedGarment.id,
          customerName: customer.name,
          garmentName: selectedGarment.name,
          templateId: selectedTemplate?.id || null,
          measurements: measurementValues,
          unit: "inches",
          createdAt: now,
          updatedAt: now,
        });
      }

      closeMeasurementForm();
    } catch (error) {
      console.error("Save measurements error:", error);
      window.alert("Unable to save measurements.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteMeasurement(profile) {
    if (deletingProfileId !== null) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete the ${profile.garmentName || "garment"} measurement record saved on ${formatDate(profile.createdAt || profile.date)}?`
    );

    if (!confirmed) return;

    try {
      setDeletingProfileId(profile.id);
      await db.measurementProfiles.delete(profile.id);
    } catch (error) {
      console.error("Delete measurement error:", error);
      window.alert("Unable to delete measurement record.");
    } finally {
      setDeletingProfileId(null);
    }
  }

  // ---------------- ORDERS ----------------

  function openNewOrderModal() {
    if (!customer) return;
    if (!activeGarments.length) {
      window.alert("Please add at least one garment first.");
      return;
    }

    setOrderForm({
      phone: customer.phone || customer.phoneNumber || "",
      orderDate: getToday(),
      deliveryDate: "",
      status: "Pending",
      items: [
        {
          garmentTypeId: String(activeGarments[0].id),
          quantity: 1,
          price: "",
        },
      ],
      advance: "0",
      paymentMethod: "Cash",
      notes: "",
    });
    setShowOrderModal(true);
  }

  function closeOrderModal() {
    if (savingOrder) return;
    setShowOrderModal(false);
  }

  function updateOrderItem(index, field, value) {
    setOrderForm((previous) => ({
      ...previous,
      items: previous.items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      ),
    }));
  }

  function addOrderItem() {
    setOrderForm((previous) => ({
      ...previous,
      items: [
        ...previous.items,
        {
          garmentTypeId: String(activeGarments[0]?.id || ""),
          quantity: 1,
          price: "",
        },
      ],
    }));
  }

  function removeOrderItem(index) {
    setOrderForm((previous) => ({
      ...previous,
      items:
        previous.items.length === 1
          ? previous.items
          : previous.items.filter((_, i) => i !== index),
    }));
  }

  async function saveNewOrder(e) {
    e.preventDefault();
    if (!customer || savingOrder) return;

    if (!orderForm.deliveryDate) {
      window.alert("Please select a delivery date.");
      return;
    }

    if (
      orderForm.items.length === 0 ||
      !orderForm.items.every(
        (item) =>
          item.garmentTypeId &&
          Number(item.quantity) > 0 &&
          item.price !== "" &&
          Number(item.price) >= 0
      )
    ) {
      window.alert("Please enter valid garment quantities and prices.");
      return;
    }

    const preparedItems = orderForm.items.map((item) => {
      const garment = garments.find(
        (g) => String(g.id) === String(item.garmentTypeId)
      );

      return {
        garmentTypeId: garment.id,
        garmentName: garment.name,
        quantity: Number(item.quantity),
        price: Number(item.price),
      };
    });

    const total = getOrderTotal(preparedItems);
    const enteredAdvance = Number(orderForm.advance || 0);

    if (
      !Number.isFinite(enteredAdvance) ||
      enteredAdvance < 0 ||
      enteredAdvance > total
    ) {
      window.alert("Advance payment cannot be negative or greater than the order total.");
      return;
    }

    try {
      setSavingOrder(true);

      await db.transaction(
        "rw",
        db.orders,
        db.orderItems,
        db.payments,
        async () => {
          const now = new Date().toISOString();

          const orderId = await db.orders.add({
            customerId: customer.id,
            customerName: customer.name,
            phone: orderForm.phone,
            orderDate: orderForm.orderDate,
            deliveryDate: orderForm.deliveryDate,
            status: orderForm.status,
            totalAmount: total,
            advance: enteredAdvance,
            unpaidAmount: total - enteredAdvance,
            notes: orderForm.notes.trim(),
            createdAt: now,
            updatedAt: now,
          });

          await db.orderItems.bulkAdd(
            preparedItems.map((item) => ({
              ...item,
              orderId,
            }))
          );

          if (enteredAdvance > 0) {
            await db.payments.add({
              customerId: customer.id,
              customerName: customer.name,
              customer: customer.name,
              orderId,
              amount: enteredAdvance,
              method: orderForm.paymentMethod,
              paymentDate: now.slice(0, 10),
              date: now.slice(0, 10),
              notes: `Advance payment for order #${orderId}`,
              createdAt: now,
              updatedAt: now,
            });
          }
        }
      );

      setShowOrderModal(false);
    } catch (error) {
      console.error("Order save error:", error);
      window.alert(error.message || "Unable to save order. Please try again.");
    } finally {
      setSavingOrder(false);
    }
  }

  if (!data) {
    return <div className="customer-profile-loading">Loading customer profile...</div>;
  }

  if (!customer) {
    return (
      <div className="customer-profile-loading">
        <h2>Customer not found</h2>
        <button onClick={onBack}><ArrowLeft size={17} /> Back to Customers</button>
      </div>
    );
  }

  return (
    <div className="customer-profile-page">
      <div className="profile-heading">
        <button className="profile-back-btn" onClick={onBack}>
          <ArrowLeft size={19} /> Back to Customers
        </button>

        <div className="profile-heading-main">
          <div>
            <h1>Customer Profile</h1>
            <p>Complete customer information and history.</p>
          </div>
          <button className="profile-edit-btn" onClick={() => onEdit?.(customer)}>
            Edit Customer
          </button>
        </div>
      </div>

      <section className="profile-personal-card">
        <div className="profile-avatar">{customer.name?.charAt(0).toUpperCase() || "C"}</div>
        <div className="profile-personal-info">
          <h2>{customer.name}</h2>
          <div className="profile-contact-row">
            <span><Phone size={15} /> {customer.phone || "No phone"}</span>
            <span><MapPin size={15} /> {customer.address || "No address added"}</span>
          </div>
        </div>
      </section>

      <section className="profile-stats">
        <div className="profile-stat-card">
          <ShoppingBag size={21} />
          <span>Total Orders</span>
          <h3>{financials.totalOrders}</h3>
        </div>
        <div className="profile-stat-card">
          <Wallet size={21} />
          <span>Total Paid</span>
          <h3>{formatCurrency(financials.totalPaid)}</h3>
        </div>
        <div className="profile-stat-card">
          <CreditCard size={21} />
          <span>Total Unpaid</span>
          <h3>{formatCurrency(financials.totalUnpaid)}</h3>
        </div>
        <div className="profile-stat-card">
          <Ruler size={21} />
          <span>Measurement Profiles</span>
          <h3>{measurements.length}</h3>
        </div>
      </section>

      {/* GARMENTS AND MEASUREMENTS */}
      <section className="profile-section">
        <div className="profile-section-heading">
          <div>
            <h2><Shirt size={20} /> Garments & Measurements</h2>
            <p>Saved measurements for this customer.</p>
          </div>

          {measurements.length === 0 && (
            <button
              className="profile-primary-btn"
              onClick={() => openMeasurementForm()}
              disabled={!activeGarments.length}
              title={!activeGarments.length ? "Add a garment from Settings first" : ""}
            >
              <Plus size={18} /> Add Measurements
            </button>
          )}
        </div>

        {customerGarments.length === 0 ? (
          <div className="profile-empty">
            <Ruler size={30} />
            <h3>No measurements saved</h3>
            <p>Add this customer's first garment measurements.</p>
          </div>
        ) : (
          <div className="profile-garment-list">
            {customerGarments.map((garment) => (
              <article className="profile-garment-card" key={garment.garmentId}>
                <div className="profile-garment-heading">
                  <h3>{garment.garmentName}</h3>
                  <span>{garment.profiles.length} saved profile(s)</span>
                </div>

                {garment.profiles.map((profile) => (
                  <div className="profile-measurement-record" key={profile.id}>
                    <div className="profile-record-date">
                      <CalendarDays size={15} />
                      Saved: {formatDate(profile.createdAt || profile.date)}
                      {profile.updatedAt && profile.updatedAt !== profile.createdAt &&
                        ` • Updated: ${formatDate(profile.updatedAt)}`}
                    </div>

                    <div className="profile-measurement-grid">
                      {Object.entries(profile.measurements || {}).map(([name, value]) => {
                        const FieldIcon = getMeasurementIconComponent(
                          getFieldIcon(garment.garmentId, name)
                        );
                        return (
                          <div className="profile-measurement-value" key={name}>
                            <span className="profile-measurement-label">
                              <FieldIcon size={13} />
                              {name}
                            </span>
                            <strong>{value}</strong>
                          </div>
                        );
                      })}
                    </div>

                    <div className="profile-record-actions">
                      <button
                        type="button"
                        className="profile-record-edit-btn"
                        onClick={() => openMeasurementForm(profile)}
                      >
                        <Pencil size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        className="profile-record-delete-btn"
                        onClick={() => deleteMeasurement(profile)}
                        disabled={deletingProfileId !== null}
                      >
                        <Trash2 size={14} />
                        {deletingProfileId === profile.id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  className="profile-add-measurement-btn"
                  onClick={() => openMeasurementForm(null, garment.garmentId)}
                  disabled={!activeGarments.some((item) => String(item.id) === String(garment.garmentId))}
                >
                  <Plus size={15} /> Add New Measurement
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* ORDER HISTORY */}
      <section className="profile-section">
        <div className="profile-section-heading">
          <div>
            <h2><ShoppingBag size={20} /> Order History</h2>
            <p>All orders placed by this customer.</p>
          </div>

          <button
            className="profile-primary-btn"
            onClick={openNewOrderModal}
            disabled={!activeGarments.length}
            title={!activeGarments.length ? "Add a garment from Settings first" : ""}
          >
            <Plus size={18} /> New Order
          </button>
        </div>

        {orders.length === 0 ? (
          <div className="profile-empty">
            <ShoppingBag size={30} />
            <h3>No orders yet</h3>
            <p>Orders created for this customer will appear here.</p>
          </div>
        ) : (
          <div className="profile-table-wrapper">
            <table className="profile-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Garments</th>
                  <th>Order Date</th>
                  <th>Delivery Date</th>
                  <th>Total</th>
                  <th>Paid</th>
                  <th>Unpaid</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const items = orderItems.filter(
                    (item) => Number(item.orderId) === Number(order.id)
                  );
                  const balance = financials.orderBalances.find(
                    (item) => Number(item.orderId) === Number(order.id)
                  );

                  return (
                    <tr key={order.id}>
                      <td>#{order.id}</td>
                      <td>{items.length ? items.map((item) => item.garmentName).join(", ") : "—"}</td>
                      <td>{formatDate(order.orderDate)}</td>
                      <td>{formatDate(order.deliveryDate)}</td>
                      <td>{formatCurrency(order.totalAmount)}</td>
                      <td>{formatCurrency(balance?.paid)}</td>
                      <td>{formatCurrency(balance?.unpaid)}</td>
                      <td><span className="profile-order-status">{order.status || "Pending"}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* MEASUREMENT MODAL */}
      {showMeasurementForm && (
        <div className="profile-modal-overlay">
          <div className="profile-modal">
            <div className="profile-modal-heading">
              <div>
                <h2>{editingProfileId !== null ? "Edit Measurements" : "New Measurements"}</h2>
                <p>{customer.name}</p>
              </div>
              <button onClick={closeMeasurementForm} disabled={saving} aria-label="Close">
                <X size={21} />
              </button>
            </div>

            <form onSubmit={saveMeasurements}>
              <label className="profile-form-label">
                Customer
                <input value={customer.name} disabled />
              </label>

              <label className="profile-form-label">
                Garment Type *
                <select
                  value={garmentId}
                  onChange={(e) => {
                    setGarmentId(e.target.value);
                    setValues({});
                    setEditingProfileId(null);
                  }}
                  required
                >
                  <option value="">Select garment</option>
                  {garments.filter((garment) =>
                    garment.isActive !== false || String(garment.id) === String(garmentId)
                  ).map((garment) => (
                    <option value={garment.id} key={garment.id}>
                      {garment.name}{garment.isActive === false ? " (Inactive)" : ""}
                    </option>
                  ))}
                </select>
              </label>

              <div className="profile-fields-heading">
                <h3>Measurement Details</h3>
                <span>Values in inches</span>
              </div>

              {fields.length > 0 ? (
                <div className="profile-input-grid">
                  {fields.map((field) => {
                    const FieldIcon = getMeasurementIconComponent(field.icon);
                    return (
                      <label key={field.name}>
                        <span className="profile-measurement-label">
                          <FieldIcon size={14} />
                          {field.name}
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="0.25"
                          placeholder="Enter value"
                          value={values[field.name] || ""}
                          onChange={(e) => updateMeasurement(field.name, e.target.value)}
                        />
                      </label>
                    );
                  })}
                </div>
              ) : (
                <p>Select a garment to see its measurement fields.</p>
              )}

              <div className="profile-modal-actions">
                <button type="button" className="profile-cancel-btn" onClick={closeMeasurementForm} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className="profile-primary-btn" disabled={saving || !fields.length}>
                  <Save size={17} />
                  {saving ? "Saving..." : editingProfileId !== null ? "Update Measurements" : "Save Measurements"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* NEW ORDER MODAL */}
      {showOrderModal && (
        <div className="order-modal-overlay" onClick={closeOrderModal}>
          <div className="order-modal" onClick={(e) => e.stopPropagation()}>
            <div className="order-modal-header">
              <div>
                <h3>Create New Order</h3>
                <p>Enter garment details for {customer.name}.</p>
              </div>

              <button
                className="order-close-btn"
                type="button"
                onClick={closeOrderModal}
                disabled={savingOrder}
                aria-label="Close"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={saveNewOrder}>
              <div className="order-form-grid">
                <div className="order-form-group">
                  <label>Customer</label>
                  <input value={customer.name} disabled />
                </div>

                <div className="order-form-group">
                  <label>Phone Number</label>
                  <input
                    value={orderForm.phone}
                    onChange={(e) =>
                      setOrderForm({ ...orderForm, phone: e.target.value })
                    }
                    placeholder="Customer phone"
                  />
                </div>

                <div className="order-form-group">
                  <label>Order Date</label>
                  <input
                    type="date"
                    value={orderForm.orderDate}
                    onChange={(e) =>
                      setOrderForm({ ...orderForm, orderDate: e.target.value })
                    }
                  />
                </div>

                <div className="order-form-group">
                  <label>Delivery Date *</label>
                  <input
                    type="date"
                    value={orderForm.deliveryDate}
                    onChange={(e) =>
                      setOrderForm({ ...orderForm, deliveryDate: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <div className="order-items-heading">
                <h4>Garment Items</h4>
                <button type="button" onClick={addOrderItem}>
                  <Plus size={15} />
                  Add Item
                </button>
              </div>

              <div className="order-form-items">
                {orderForm.items.map((item, index) => (
                  <div className="order-item-row" key={index}>
                    <div className="order-form-group garment-select">
                      <label>Garment</label>
                      <select
                        value={item.garmentTypeId}
                        onChange={(e) =>
                          updateOrderItem(index, "garmentTypeId", e.target.value)
                        }
                        required
                      >
                        <option value="">Select garment</option>
                        {activeGarments.map((garment) => (
                          <option key={garment.id} value={garment.id}>
                            {garment.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="order-form-group quantity-input">
                      <label>Qty</label>
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) =>
                          updateOrderItem(index, "quantity", e.target.value)
                        }
                        required
                      />
                    </div>

                    <div className="order-form-group price-input">
                      <label>Price (Rs.)</label>
                      <input
                        type="number"
                        min="0"
                        value={item.price}
                        placeholder="0"
                        onChange={(e) =>
                          updateOrderItem(index, "price", e.target.value)
                        }
                        required
                      />
                    </div>

                    <button
                      type="button"
                      className="remove-order-item"
                      onClick={() => removeOrderItem(index)}
                      disabled={orderForm.items.length === 1}
                      aria-label="Remove garment"
                    >
                      <Minus size={17} />
                    </button>
                  </div>
                ))}
              </div>

              <div className="order-form-grid">
                <div className="order-form-group">
                  <label>Advance Payment (Rs.)</label>
                  <input
                    type="number"
                    min="0"
                    value={orderForm.advance}
                    onChange={(e) =>
                      setOrderForm({ ...orderForm, advance: e.target.value })
                    }
                  />
                </div>

                <div className="order-form-group">
                  <label>Payment Method</label>
                  <select
                    value={orderForm.paymentMethod}
                    onChange={(e) =>
                      setOrderForm({
                        ...orderForm,
                        paymentMethod: e.target.value,
                      })
                    }
                  >
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Easypaisa">Easypaisa</option>
                    <option value="JazzCash">JazzCash</option>
                  </select>
                </div>

                <div className="order-form-group">
                  <label>Order Status</label>
                  <select
                    value={orderForm.status}
                    onChange={(e) =>
                      setOrderForm({ ...orderForm, status: e.target.value })
                    }
                  >
                    {orderStatuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="order-form-group">
                <label>Notes</label>
                <textarea
                  rows="3"
                  placeholder="Special instructions or fabric details..."
                  value={orderForm.notes}
                  onChange={(e) =>
                    setOrderForm({ ...orderForm, notes: e.target.value })
                  }
                />
              </div>

              <div className="order-total-preview">
                <div>
                  <span>Total Amount</span>
                  <strong>
                    {formatCurrency(
                      getOrderTotal(
                        orderForm.items.map((item) => ({
                          ...item,
                          quantity: Number(item.quantity),
                          price: Number(item.price || 0),
                        }))
                      )
                    )}
                  </strong>
                </div>

                <div>
                  <span>Remaining Unpaid</span>
                  <strong>
                    {formatCurrency(
                      Math.max(
                        0,
                        getOrderTotal(
                          orderForm.items.map((item) => ({
                            ...item,
                            quantity: Number(item.quantity),
                            price: Number(item.price || 0),
                          }))
                        ) - Number(orderForm.advance || 0)
                      )
                    )}
                  </strong>
                </div>
              </div>

              <div className="order-modal-actions">
                <button
                  type="button"
                  className="order-cancel-btn"
                  onClick={closeOrderModal}
                  disabled={savingOrder}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="order-save-btn"
                  disabled={savingOrder}
                >
                  {savingOrder ? "Saving..." : "Create Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
