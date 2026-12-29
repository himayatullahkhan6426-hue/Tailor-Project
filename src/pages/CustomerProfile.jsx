
import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowLeft, Phone, MapPin, Ruler, Plus, ShoppingBag,
  CreditCard, Wallet, CalendarDays, X, Save, Shirt,
  Pencil, Trash2, Receipt,
} from "lucide-react";

import db from "../database/localDb";
import "../styles/CustomerProfile.css";

const defaultMeasurementFields = {
  "Shalwar Kameez": ["Chest", "Waist", "Hip", "Shoulder", "Sleeve", "Shirt Length", "Trouser Length", "Thigh", "Bottom"],
  Kurta: ["Chest", "Waist", "Hip", "Shoulder", "Sleeve", "Kurta Length", "Collar"],
  Waistcoat: ["Chest", "Waist", "Shoulder", "Waistcoat Length", "Armhole"],
  "Formal Shirt": ["Neck", "Chest", "Waist", "Shoulder", "Sleeve", "Shirt Length", "Cuff"],
  "Formal Pant": ["Waist", "Hip", "Thigh", "Knee", "Bottom", "Trouser Length", "Inseam"],
  "Formal Suit": ["Chest", "Waist", "Shoulder", "Sleeve", "Jacket Length", "Trouser Waist", "Trouser Length", "Thigh", "Bottom"],
  Blazer: ["Chest", "Waist", "Shoulder", "Sleeve", "Blazer Length", "Armhole"],
};

const fallbackFields = ["Chest", "Waist", "Hip", "Shoulder", "Sleeve", "Length"];
const paymentMethods = ["Cash", "Bank Transfer", "Easypaisa", "JazzCash"];

function getTemplateFields(template, garmentName) {
  const templateFields = template?.fields || template?.measurements;

  if (Array.isArray(templateFields)) {
    return templateFields
      .map((field) => typeof field === "string" ? field : field?.name || field?.label)
      .filter(Boolean);
  }

  if (templateFields && typeof templateFields === "object") {
    return Object.keys(templateFields);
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

function getToday() {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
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

  // Payment states
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [editingPaymentId, setEditingPaymentId] = useState(null);
  const [editingLegacyOrderId, setEditingLegacyOrderId] = useState(null);
  const [savingPayment, setSavingPayment] = useState(false);
  const [deletingPaymentId, setDeletingPaymentId] = useState(null);

  const emptyPaymentForm = {
    orderId: "",
    date: getToday(),
    amount: "",
    method: "Cash",
    notes: "",
  };

  const [paymentForm, setPaymentForm] = useState(emptyPaymentForm);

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

  const fields = editingProfile
    ? Array.from(new Set([
        ...Object.keys(editingProfile.measurements || {}),
        ...templateFields,
      ]))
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

  const availablePaymentOrders = orders.filter(
    (order) => order.status !== "Cancelled"
  );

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
      fields.map((field) => [field, values[field]?.trim() || "—"])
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

  // ---------------- PAYMENTS ----------------

  function openAddPayment() {
    setEditingPaymentId(null);
    setEditingLegacyOrderId(null);
    setPaymentForm({ ...emptyPaymentForm, date: getToday() });
    setShowPaymentForm(true);
  }

  function openEditPayment(payment) {
    setEditingPaymentId(payment.legacy ? null : payment.id);
    setEditingLegacyOrderId(payment.legacy ? Number(payment.orderId) : null);

    setPaymentForm({
      orderId: payment.orderId ? String(payment.orderId) : "",
      date: getPaymentDate(payment) || getToday(),
      amount: String(payment.amount || ""),
      method: payment.method || "Cash",
      notes: payment.notes || "",
    });

    setShowPaymentForm(true);
  }

  function closePaymentForm() {
    if (savingPayment) return;
    setShowPaymentForm(false);
    setEditingPaymentId(null);
    setEditingLegacyOrderId(null);
    setPaymentForm(emptyPaymentForm);
  }

  async function ensureLegacyAdvance(orderId) {
    if (!orderId) return;

    const id = Number(orderId);
    const order = await db.orders.get(id);
    if (!order) return;

    const existing = await db.payments.where("orderId").equals(id).toArray();

    if (existing.length === 0 && Number(order.advance || 0) > 0) {
      await db.payments.add({
        customerId: order.customerId,
        customerName: order.customerName || customer?.name || "",
        customer: order.customerName || customer?.name || "",
        orderId: id,
        amount: Number(order.advance),
        method: "Cash",
        paymentDate: order.orderDate || getToday(),
        date: order.orderDate || getToday(),
        notes: "Previously recorded advance payment",
        createdAt: new Date().toISOString(),
      });
    }
  }

  async function recalculateOrderBalance(orderId) {
    if (!orderId) return;

    const id = Number(orderId);
    const order = await db.orders.get(id);
    if (!order) return;

    const orderPayments = await db.payments.where("orderId").equals(id).toArray();

    const paidAmount = orderPayments.reduce(
      (sum, payment) => sum + Number(payment.amount || 0),
      0
    );

    await db.orders.update(id, {
      advance: paidAmount,
      unpaidAmount: Math.max(0, Number(order.totalAmount || 0) - paidAmount),
      updatedAt: new Date().toISOString(),
    });
  }

  async function savePayment(event) {
    event.preventDefault();
    if (savingPayment) return;

    const amount = Number(paymentForm.amount);
    const orderId = paymentForm.orderId ? Number(paymentForm.orderId) : null;

    if (!paymentForm.date || !Number.isFinite(amount) || amount <= 0) {
      window.alert("Please enter a valid amount and payment date.");
      return;
    }

    const selectedOrder = orderId
      ? orders.find((order) => Number(order.id) === orderId)
      : null;

    if (orderId && !selectedOrder) {
      window.alert("Please select a valid order.");
      return;
    }

    if (orderId && Number(selectedOrder.customerId) !== Number(customer.id)) {
      window.alert("This order does not belong to this customer.");
      return;
    }

    setSavingPayment(true);

    try {
      await db.transaction("rw", db.payments, db.orders, async () => {
        let actualEditingId = editingPaymentId;
        const oldOrderId = editingPaymentId !== null
          ? Number((await db.payments.get(editingPaymentId))?.orderId || 0) || null
          : editingLegacyOrderId;

        // Convert a legacy advance into a real payment record before editing it.
        if (oldOrderId) {
          await ensureLegacyAdvance(oldOrderId);

          if (editingLegacyOrderId) {
            const oldRecords = await db.payments
              .where("orderId")
              .equals(Number(editingLegacyOrderId))
              .toArray();

            actualEditingId = oldRecords[0]?.id ?? null;
          }
        }

        if (orderId && orderId !== oldOrderId) {
          await ensureLegacyAdvance(orderId);
        }

        if (orderId) {
          const targetPayments = await db.payments
            .where("orderId")
            .equals(orderId)
            .toArray();

          const alreadyPaid = targetPayments.reduce((sum, payment) => {
            if (actualEditingId !== null && Number(payment.id) === Number(actualEditingId)) {
              return sum;
            }
            return sum + Number(payment.amount || 0);
          }, 0);

          const totalAmount = Number(selectedOrder.totalAmount || 0);

          if (alreadyPaid + amount > totalAmount) {
            throw new Error(
              `Payment exceeds the remaining order balance. Remaining balance: ${formatCurrency(Math.max(0, totalAmount - alreadyPaid))}`
            );
          }
        }

        const paymentData = {
          customerId: customer.id,
          customerName: customer.name,
          customer: customer.name,
          orderId,
          amount,
          method: paymentForm.method,
          paymentDate: paymentForm.date,
          date: paymentForm.date,
          notes: paymentForm.notes.trim(),
          updatedAt: new Date().toISOString(),
        };

        if (actualEditingId !== null) {
          await db.payments.update(actualEditingId, paymentData);
        } else {
          await db.payments.add({
            ...paymentData,
            createdAt: new Date().toISOString(),
          });
        }

        if (oldOrderId) {
          await recalculateOrderBalance(oldOrderId);
        }

        if (orderId && orderId !== oldOrderId) {
          await recalculateOrderBalance(orderId);
        } else if (orderId) {
          await recalculateOrderBalance(orderId);
        }
      });

      closePaymentForm();
    } catch (error) {
      window.alert(error.message || "Unable to save payment.");
    } finally {
      setSavingPayment(false);
    }
  }

  async function deletePayment(payment) {
    if (deletingPaymentId !== null) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this payment record? The related order balance will be updated."
    );

    if (!confirmed) return;

    try {
      setDeletingPaymentId(payment.id);

      await db.transaction("rw", db.payments, db.orders, async () => {
        const orderId = payment.orderId ? Number(payment.orderId) : null;

        if (orderId) {
          await ensureLegacyAdvance(orderId);
        }

        if (payment.legacy) {
          const legacyRecords = await db.payments
            .where("orderId")
            .equals(Number(payment.orderId))
            .toArray();

          for (const record of legacyRecords) {
            await db.payments.delete(record.id);
          }

          await db.orders.update(Number(payment.orderId), {
            advance: 0,
            unpaidAmount: Number(
              (await db.orders.get(Number(payment.orderId)))?.totalAmount || 0
            ),
            updatedAt: new Date().toISOString(),
          });
        } else {
          await db.payments.delete(payment.id);

          if (orderId) {
            await recalculateOrderBalance(orderId);
          }
        }
      });
    } catch (error) {
      console.error("Delete payment error:", error);
      window.alert(error.message || "Unable to delete payment.");
    } finally {
      setDeletingPaymentId(null);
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
                      {Object.entries(profile.measurements || {}).map(([name, value]) => (
                        <div className="profile-measurement-value" key={name}>
                          <span>{name}</span>
                          <strong>{value}</strong>
                        </div>
                      ))}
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

      {/* PAYMENT HISTORY */}
      <section className="profile-section">
        <div className="profile-section-heading">
          <div>
            <h2><CreditCard size={20} /> Payment History</h2>
            <p>Manage all payments received from this customer.</p>
          </div>

          <button className="profile-primary-btn" onClick={openAddPayment}>
            <Plus size={18} /> Record Payment
          </button>
        </div>

        {paymentRecords.length === 0 ? (
          <div className="profile-empty">
            <Wallet size={30} />
            <h3>No payments recorded</h3>
            <p>Use Record Payment to add the customer's first payment.</p>
          </div>
        ) : (
          <>
            <div className="profile-payment-summary">
              <div>
                <span>Total Collected</span>
                <strong>{formatCurrency(financials.totalPaid)}</strong>
              </div>
              <div>
                <span>Total Unpaid</span>
                <strong>{formatCurrency(financials.totalUnpaid)}</strong>
              </div>
              <div>
                <span>Transactions</span>
                <strong>{paymentRecords.length}</strong>
              </div>
            </div>

            <div className="profile-table-wrapper">
              <table className="profile-table">
                <thead>
                  <tr>
                    <th>Payment</th>
                    <th>Date</th>
                    <th>Order</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Notes</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paymentRecords.map((payment) => (
                    <tr key={payment.id}>
                      <td>
                        {payment.legacy
                          ? `Advance — Order #${payment.orderId}`
                          : `PAY-${String(payment.id).padStart(4, "0")}`}
                      </td>
                      <td>{formatDate(getPaymentDate(payment))}</td>
                      <td>{payment.orderId ? `#${payment.orderId}` : "General Payment"}</td>
                      <td><strong>{formatCurrency(payment.amount)}</strong></td>
                      <td>{payment.method || "—"}</td>
                      <td>{payment.notes || "—"}</td>
                      <td>
                        <div className="profile-record-actions">
                          <button
                            type="button"
                            className="profile-record-edit-btn"
                            onClick={() => openEditPayment(payment)}
                          >
                            <Pencil size={14} /> Edit
                          </button>
                          <button
                            type="button"
                            className="profile-record-delete-btn"
                            onClick={() => deletePayment(payment)}
                            disabled={deletingPaymentId !== null}
                          >
                            <Trash2 size={14} />
                            {deletingPaymentId === payment.id ? "Deleting..." : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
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
                  {fields.map((field) => (
                    <label key={field}>
                      {field}
                      <input
                        type="number"
                        min="0"
                        step="0.25"
                        placeholder="Enter value"
                        value={values[field] || ""}
                        onChange={(e) => updateMeasurement(field, e.target.value)}
                      />
                    </label>
                  ))}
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

      {/* PAYMENT MODAL */}
      {showPaymentForm && (
        <div className="profile-modal-overlay" onClick={closePaymentForm}>
          <div className="profile-modal profile-payment-modal" onClick={(e) => e.stopPropagation()}>
            <div className="profile-modal-heading">
              <div>
                <h2>{editingPaymentId !== null || editingLegacyOrderId ? "Edit Payment" : "Record Payment"}</h2>
                <p>Payment for {customer.name}</p>
              </div>
              <button type="button" onClick={closePaymentForm} disabled={savingPayment} aria-label="Close">
                <X size={21} />
              </button>
            </div>

            <form onSubmit={savePayment}>
              <label className="profile-form-label">
                Customer
                <input value={customer.name} disabled />
              </label>

              <label className="profile-form-label">
                Related Order
                <select
                  value={paymentForm.orderId}
                  onChange={(e) => setPaymentForm({ ...paymentForm, orderId: e.target.value })}
                >
                  <option value="">General Payment</option>
                  {availablePaymentOrders.map((order) => {
                    const balance = financials.orderBalances.find(
                      (item) => Number(item.orderId) === Number(order.id)
                    );

                    return (
                      <option key={order.id} value={order.id}>
                        Order #{order.id} — Unpaid: {formatCurrency(balance?.unpaid)}
                      </option>
                    );
                  })}
                </select>
              </label>

              <div className="profile-payment-form-grid">
                <label className="profile-form-label">
                  Amount (Rs.) *
                  <input
                    type="number"
                    min="1"
                    step="1"
                    placeholder="Enter amount"
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                    required
                  />
                </label>

                <label className="profile-form-label">
                  Payment Date *
                  <input
                    type="date"
                    value={paymentForm.date}
                    onChange={(e) => setPaymentForm({ ...paymentForm, date: e.target.value })}
                    required
                  />
                </label>
              </div>

              <label className="profile-form-label">
                Payment Method *
                <select
                  value={paymentForm.method}
                  onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })}
                  required
                >
                  {paymentMethods.map((method) => (
                    <option key={method} value={method}>{method}</option>
                  ))}
                </select>
              </label>

              <label className="profile-form-label">
                Notes
                <textarea
                  rows="3"
                  placeholder="Payment details..."
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                />
              </label>

              <div className="profile-modal-actions">
                <button type="button" className="profile-cancel-btn" onClick={closePaymentForm} disabled={savingPayment}>
                  Cancel
                </button>
                <button type="submit" className="profile-primary-btn" disabled={savingPayment}>
                  <Receipt size={17} />
                  {savingPayment ? "Saving..." : editingPaymentId !== null || editingLegacyOrderId ? "Save Changes" : "Record Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
