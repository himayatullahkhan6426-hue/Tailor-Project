
import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Plus,
  Search,
  Wallet,
  TrendingUp,
  Receipt,
  CalendarDays,
  X,
  Pencil,
  Trash2,
} from "lucide-react";
import { db } from "../database/localDb";
import "../styles/Payments.css";

const methods = ["Cash", "Bank Transfer", "Easypaisa", "JazzCash"];

const formatCurrency = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString("en-PK")}`;

const getToday = () => {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
};

const getPaymentDate = (payment) =>
  payment.paymentDate || payment.date || "";

const getPaymentCustomerName = (payment, customers) => {
  const customer = customers.find(
    (item) => Number(item.id) === Number(payment.customerId)
  );

  return payment.customerName || payment.customer || customer?.name || "Unknown";
};

// Keeps older orders with an advance payment compatible with payment history.
const ensureLegacyAdvance = async (orderId) => {
  if (!orderId) return;

  const order = await db.orders.get(Number(orderId));
  if (!order) return;

  const existingPayments = await db.payments
    .where("orderId")
    .equals(Number(orderId))
    .toArray();

  if (existingPayments.length === 0 && Number(order.advance || 0) > 0) {
    await db.payments.add({
      customerId: order.customerId,
      customerName: order.customerName || "",
      customer: order.customerName || "",
      orderId: Number(orderId),
      amount: Number(order.advance),
      method: "Cash",
      paymentDate: order.orderDate || getToday(),
      date: order.orderDate || getToday(),
      notes: "Previously recorded advance payment",
      createdAt: new Date().toISOString(),
    });
  }
};

// Recalculates an order using its payment records as the source of truth.
const recalculateOrderBalance = async (orderId) => {
  if (!orderId) return;

  const order = await db.orders.get(Number(orderId));
  if (!order) return;

  const orderPayments = await db.payments
    .where("orderId")
    .equals(Number(orderId))
    .toArray();

  const paidAmount = orderPayments.reduce(
    (sum, payment) => sum + Number(payment.amount || 0),
    0
  );

  const totalAmount = Number(order.totalAmount || 0);

  await db.orders.update(Number(orderId), {
    advance: paidAmount,
    unpaidAmount: Math.max(0, totalAmount - paidAmount),
    updatedAt: new Date().toISOString(),
  });
};

function Payments() {
  const databaseData = useLiveQuery(
    async () => {
      const [customers, orders, payments] = await Promise.all([
        db.customers.toArray(),
        db.orders.toArray(),
        db.payments.toArray(),
      ]);

      return { customers, orders, payments };
    },
    [],
    { customers: [], orders: [], payments: [] }
  );

  const { customers, orders, payments } = databaseData;

  const [search, setSearch] = useState("");
  const [activeMethod, setActiveMethod] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const emptyForm = {
    customerId: "",
    orderId: "",
    date: getToday(),
    amount: "",
    method: "Cash",
    notes: "",
  };

  const [form, setForm] = useState(emptyForm);

  const activeCustomers = useMemo(
    () => customers.filter((customer) => customer.isActive !== false),
    [customers]
  );

  const customerOrders = useMemo(() => {
    if (!form.customerId) return [];

    return orders.filter(
      (order) =>
        Number(order.customerId) === Number(form.customerId) &&
        order.status !== "Cancelled"
    );
  }, [orders, form.customerId]);

  const paymentRecords = useMemo(() => {
    return payments.map((payment) => {
      const customer = customers.find(
        (item) => Number(item.id) === Number(payment.customerId)
      );

      return {
        ...payment,
        customer: getPaymentCustomerName(payment, customers),
        date: getPaymentDate(payment),
      };
    });
  }, [payments, customers]);

  const filteredPayments = useMemo(() => {
    const searchText = search.toLowerCase();

    return paymentRecords.filter((payment) => {
      const matchesMethod =
        activeMethod === "All" || payment.method === activeMethod;

      const matchesSearch =
        payment.customer.toLowerCase().includes(searchText) ||
        String(payment.orderId || "").includes(searchText) ||
        String(payment.id).includes(searchText);

      return matchesMethod && matchesSearch;
    });
  }, [paymentRecords, search, activeMethod]);

  const totalCollected = paymentRecords.reduce(
    (sum, payment) => sum + Number(payment.amount || 0),
    0
  );

  const currentMonthCollected = paymentRecords
    .filter((payment) => {
      const paymentDate = payment.date;
      const today = getToday();

      return paymentDate.slice(0, 7) === today.slice(0, 7);
    })
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);

  const openAddModal = () => {
    setEditingId(null);
    setForm({ ...emptyForm, date: getToday() });
    setShowModal(true);
  };

  const openEditModal = (payment) => {
    const customer = customers.find(
      (item) => Number(item.id) === Number(payment.customerId)
    ) || customers.find(
      (item) => item.name === (payment.customerName || payment.customer)
    );

    setEditingId(payment.id);
    setForm({
      customerId: customer ? String(customer.id) : "",
      orderId: payment.orderId ? String(payment.orderId) : "",
      date: getPaymentDate(payment) || getToday(),
      amount: String(payment.amount || ""),
      method: payment.method || "Cash",
      notes: payment.notes || "",
    });
    setShowModal(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const amount = Number(form.amount);
    const customerId = Number(form.customerId);
    const orderId = form.orderId ? Number(form.orderId) : null;

    if (!customerId || !form.date || !Number.isFinite(amount) || amount <= 0) {
      alert("Please enter valid payment details.");
      return;
    }

    const customer = customers.find(
      (item) => Number(item.id) === customerId
    );

    if (!customer) {
      alert("Please select a valid customer.");
      return;
    }

    if (orderId) {
      const selectedOrder = orders.find(
        (order) =>
          Number(order.id) === orderId &&
          Number(order.customerId) === customerId
      );

      if (!selectedOrder) {
        alert("Please select a valid order for this customer.");
        return;
      }
    }

    setSaving(true);

    try {
      await db.transaction("rw", db.payments, db.orders, async () => {
        const oldPayment =
          editingId !== null ? await db.payments.get(editingId) : null;

        const oldOrderId = oldPayment?.orderId
          ? Number(oldPayment.orderId)
          : null;

        // Preserve any legacy advance before changing payment records.
        if (oldOrderId) {
          await ensureLegacyAdvance(oldOrderId);
        }

        if (orderId && orderId !== oldOrderId) {
          await ensureLegacyAdvance(orderId);
        }

        // Calculate the target order's balance before accepting payment.
        if (orderId) {
          const targetOrder = await db.orders.get(orderId);
          const targetPayments = await db.payments
            .where("orderId")
            .equals(orderId)
            .toArray();

          const alreadyPaid = targetPayments.reduce(
            (sum, payment) => {
              if (editingId !== null && Number(payment.id) === Number(editingId)) {
                return sum;
              }
              return sum + Number(payment.amount || 0);
            },
            0
          );

          const totalAmount = Number(targetOrder?.totalAmount || 0);

          if (alreadyPaid + amount > totalAmount) {
            throw new Error(
              `Payment exceeds the remaining order balance. Remaining balance: ${formatCurrency(
                Math.max(0, totalAmount - alreadyPaid)
              )}`
            );
          }
        }

        const paymentData = {
          customerId,
          customerName: customer.name,
          customer: customer.name,
          orderId,
          amount,
          method: form.method,
          paymentDate: form.date,
          date: form.date,
          notes: form.notes.trim(),
          updatedAt: new Date().toISOString(),
        };

        if (editingId !== null) {
          await db.payments.update(editingId, paymentData);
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

      setShowModal(false);
      setEditingId(null);
      setForm({ ...emptyForm, date: getToday() });
    } catch (error) {
      alert(error.message || "Unable to save payment.");
    } finally {
      setSaving(false);
    }
  };

  const deletePayment = async (payment) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this payment record? The related order balance will be updated."
      )
    ) {
      return;
    }

    try {
      await db.transaction("rw", db.payments, db.orders, async () => {
        const orderId = payment.orderId
          ? Number(payment.orderId)
          : null;

        if (orderId) {
          await ensureLegacyAdvance(orderId);
        }

        await db.payments.delete(payment.id);

        if (orderId) {
          await recalculateOrderBalance(orderId);
        }
      });
    } catch (error) {
      alert(error.message || "Unable to delete payment.");
    }
  };

  const closeModal = () => {
    if (saving) return;
    setShowModal(false);
    setEditingId(null);
  };

  return (
    <div className="payments-page">
      <div className="payments-heading">
        <div>
          <h2>Payments</h2>
          <p>Track customer payments and payment history.</p>
        </div>

        <button className="payment-add-btn" onClick={openAddModal}>
          <Plus size={19} />
          Record Payment
        </button>
      </div>

      <div className="payments-stats">
        <div className="payment-stat-card">
          <div className="payment-stat-icon purple">
            <Wallet size={21} />
          </div>
          <div>
            <span>Total Collected</span>
            <h3>{formatCurrency(totalCollected)}</h3>
          </div>
        </div>

        <div className="payment-stat-card">
          <div className="payment-stat-icon green">
            <TrendingUp size={21} />
          </div>
          <div>
            <span>This Month</span>
            <h3>{formatCurrency(currentMonthCollected)}</h3>
          </div>
        </div>

        <div className="payment-stat-card">
          <div className="payment-stat-icon blue">
            <Receipt size={21} />
          </div>
          <div>
            <span>Total Transactions</span>
            <h3>{payments.length}</h3>
          </div>
        </div>
      </div>

      <div className="payments-toolbar">
        <div className="payment-search">
          <Search size={19} />
          <input
            type="text"
            placeholder="Search customer or order number..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>

      <div className="payment-method-tabs">
        {["All", ...methods].map((method) => (
          <button
            key={method}
            className={activeMethod === method ? "active" : ""}
            onClick={() => setActiveMethod(method)}
          >
            {method}
            {method === "All" && <span>{payments.length}</span>}
          </button>
        ))}
      </div>

      <div className="payments-table-wrapper">
        <table className="payments-table">
          <thead>
            <tr>
              <th>Payment</th>
              <th>Customer</th>
              <th>Order</th>
              <th>Date</th>
              <th>Method</th>
              <th>Amount</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredPayments.map((payment) => (
              <tr key={payment.id}>
                <td>
                  <div className="payment-reference">
                    <div className="payment-reference-icon">
                      <Receipt size={17} />
                    </div>
                    <div>
                      <strong>
                        PAY-{String(payment.id).padStart(4, "0")}
                      </strong>
                      <span>{payment.notes || "Payment received"}</span>
                    </div>
                  </div>
                </td>

                <td>{payment.customer}</td>

                <td>
                  {payment.orderId ? `#${payment.orderId}` : "General"}
                </td>

                <td>
                  <span className="payment-date">
                    <CalendarDays size={14} />
                    {payment.date || "—"}
                  </span>
                </td>

                <td>
                  <span className="payment-method-label">
                    {payment.method}
                  </span>
                </td>

                <td>
                  <strong className="payment-amount">
                    {formatCurrency(payment.amount)}
                  </strong>
                </td>

                <td>
                  <div className="payment-actions">
                    <button
                      aria-label="Edit payment"
                      onClick={() => openEditModal(payment)}
                    >
                      <Pencil size={15} />
                    </button>

                    <button
                      className="delete"
                      aria-label="Delete payment"
                      onClick={() => deletePayment(payment)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredPayments.length === 0 && (
          <div className="payments-empty">
            <Receipt size={35} />
            <h3>No payments found</h3>
            <p>Try another search or record a new payment.</p>
          </div>
        )}
      </div>

      <div className="payments-mobile-list">
        {filteredPayments.map((payment) => (
          <div className="payment-mobile-card" key={payment.id}>
            <div className="payment-mobile-top">
              <div className="payment-reference-icon">
                <Receipt size={17} />
              </div>

              <div className="payment-mobile-customer">
                <strong>{payment.customer}</strong>
                <span>
                  PAY-{String(payment.id).padStart(4, "0")}
                </span>
              </div>

              <strong className="payment-amount">
                {formatCurrency(payment.amount)}
              </strong>
            </div>

            <div className="payment-mobile-details">
              <span>
                Order: {payment.orderId ? `#${payment.orderId}` : "General"}
              </span>
              <span>{payment.date}</span>
              <span>{payment.method}</span>
            </div>

            <div className="payment-mobile-actions">
              <button onClick={() => openEditModal(payment)}>
                <Pencil size={15} />
                Edit
              </button>

              <button
                className="delete"
                onClick={() => deletePayment(payment)}
              >
                <Trash2 size={15} />
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div
          className="payment-modal-overlay"
          onClick={closeModal}
        >
          <div
            className="payment-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="payment-modal-header">
              <div>
                <h3>
                  {editingId !== null ? "Edit Payment" : "Record Payment"}
                </h3>
                <p>Enter the payment information.</p>
              </div>

              <button
                type="button"
                className="payment-close-btn"
                onClick={closeModal}
                disabled={saving}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="payment-form-group">
                <label>Customer *</label>
                <select
                  value={form.customerId}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      customerId: event.target.value,
                      orderId: "",
                    })
                  }
                  required
                >
                  <option value="">Select customer</option>
                  {activeCustomers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="payment-form-group">
                <label>Related Order</label>
                <select
                  value={form.orderId}
                  onChange={(event) =>
                    setForm({ ...form, orderId: event.target.value })
                  }
                  disabled={!form.customerId}
                >
                  <option value="">General payment</option>
                  {customerOrders.map((order) => (
                    <option key={order.id} value={order.id}>
                      Order #{order.id} — Unpaid:{" "}
                      {formatCurrency(order.unpaidAmount)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="payment-form-grid">
                <div className="payment-form-group">
                  <label>Amount (Rs.) *</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    placeholder="Enter amount"
                    value={form.amount}
                    onChange={(event) =>
                      setForm({ ...form, amount: event.target.value })
                    }
                    required
                  />
                </div>

                <div className="payment-form-group">
                  <label>Payment Date *</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(event) =>
                      setForm({ ...form, date: event.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <div className="payment-form-group">
                <label>Payment Method *</label>
                <select
                  value={form.method}
                  onChange={(event) =>
                    setForm({ ...form, method: event.target.value })
                  }
                  required
                >
                  {methods.map((method) => (
                    <option key={method} value={method}>
                      {method}
                    </option>
                  ))}
                </select>
              </div>

              <div className="payment-form-group">
                <label>Notes</label>
                <textarea
                  rows="3"
                  placeholder="Payment details..."
                  value={form.notes}
                  onChange={(event) =>
                    setForm({ ...form, notes: event.target.value })
                  }
                />
              </div>

              <div className="payment-modal-actions">
                <button
                  type="button"
                  className="payment-cancel-btn"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="payment-save-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId !== null
                      ? "Save Changes"
                      : "Record Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Payments;
