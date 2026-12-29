import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Plus,
  Search,
  X,
  Pencil,
  Trash2,
  Upload,
  Download,
  Receipt,
  Wallet,
  TrendingUp,
  Filter,
  CreditCard,
} from "lucide-react";

import db from "../database/localDb";
import "../styles/Payments.css";

const paymentMethods = ["Cash", "Bank Transfer", "Easypaisa", "JazzCash"];
const emptyList = [];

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

function isWithinPeriod(dateValue, period) {
  if (period === "all") return true;
  if (!dateValue) return false;

  const value = String(dateValue).slice(0, 10);
  const today = getToday();

  if (period === "today") return value === today;
  if (period === "week") return value >= new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10) && value <= today;
  if (period === "month") return value.slice(0, 7) === today.slice(0, 7);

  return true;
}

function escapeCsv(value) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

export default function Payments({ initialAction = null, onIntentHandled } = {}) {
  const data = useLiveQuery(async () => {
    const [payments, customers, orders, orderItems] = await Promise.all([
      db.payments.toArray(),
      db.customers.toArray(),
      db.orders.toArray(),
      db.orderItems.toArray(),
    ]);

    return { payments, customers, orders, orderItems };
  }, [], null);

  const payments = data?.payments ?? emptyList;
  const customers = data?.customers ?? emptyList;
  const orders = data?.orders ?? emptyList;
  const orderItems = data?.orderItems ?? emptyList;

  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState("All");
  const [period, setPeriod] = useState("all");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const emptyForm = {
    customerId: "",
    orderId: "",
    amount: "",
    method: "Cash",
    date: getToday(),
    notes: "",
  };

  const [form, setForm] = useState(emptyForm);

  const customerById = useMemo(() => {
    const map = new Map();
    customers.forEach((customer) => map.set(customer.id, customer));
    return map;
  }, [customers]);

  const orderById = useMemo(() => {
    const map = new Map();
    orders.forEach((order) => map.set(order.id, order));
    return map;
  }, [orders]);

  const itemsByOrder = useMemo(() => {
    const map = new Map();
    orderItems.forEach((item) => {
      if (!map.has(item.orderId)) map.set(item.orderId, []);
      map.get(item.orderId).push(item);
    });
    return map;
  }, [orderItems]);

  const records = useMemo(() => {
    return payments
      .map((payment) => {
        const customer = customerById.get(Number(payment.customerId));
        const order = payment.orderId
          ? orderById.get(Number(payment.orderId))
          : null;

        const items = order ? itemsByOrder.get(order.id) || [] : [];

        return {
          ...payment,
          customerName:
            payment.customerName ||
            payment.customer ||
            customer?.name ||
            "Unknown customer",
          orderLabel: order
            ? `Order #${order.id}${items.length ? ` · ${items.map((item) => item.garmentName || "Garment").join(", ")}` : ""}`
            : "General payment",
        };
      })
      .sort(
        (a, b) =>
          new Date(getPaymentDate(b) || 0) - new Date(getPaymentDate(a) || 0)
      );
  }, [payments, customerById, orderById, itemsByOrder]);

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim();

    return records.filter((record) => {
      const matchesMethod =
        methodFilter === "All" || record.method === methodFilter;

      const matchesPeriod = isWithinPeriod(getPaymentDate(record), period);

      const matchesSearch =
        !term ||
        record.customerName.toLowerCase().includes(term) ||
        record.method.toLowerCase().includes(term) ||
        record.orderLabel.toLowerCase().includes(term) ||
        String(record.amount).includes(term) ||
        (record.notes || "").toLowerCase().includes(term);

      return matchesMethod && matchesPeriod && matchesSearch;
    });
  }, [records, search, methodFilter, period]);

  const stats = useMemo(() => {
    const totalCollected = filtered.reduce(
      (sum, record) => sum + Number(record.amount || 0),
      0
    );

    const thisMonth = records
      .filter((record) => isWithinPeriod(getPaymentDate(record), "month"))
      .reduce((sum, record) => sum + Number(record.amount || 0), 0);

    const methods = new Set(records.map((record) => record.method));

    return {
      totalCollected,
      count: filtered.length,
      thisMonth,
      methodCount: methods.size,
      average: filtered.length ? totalCollected / filtered.length : 0,
    };
  }, [filtered, records]);

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      customerId: String(customers[0]?.id || ""),
      date: getToday(),
    });
    setShowModal(true);
  };

  // Support deep links such as the dashboard "Record Payment" quick action.
  useEffect(() => {
    if (initialAction === "record-payment" && customers.length > 0) {
      openAddModal();
      onIntentHandled?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAction, customers.length]);

  const openEditModal = (record) => {
    setEditingId(record.id);
    setForm({
      customerId: String(record.customerId || ""),
      orderId: record.orderId ? String(record.orderId) : "",
      amount: String(record.amount || ""),
      method: record.method || "Cash",
      date: getPaymentDate(record) || getToday(),
      notes: record.notes || "",
    });
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;
    setShowModal(false);
    setEditingId(null);
  };

  const customerOrders = useMemo(() => {
    if (!form.customerId) return [];

    return orders
      .filter(
        (order) =>
          Number(order.customerId) === Number(form.customerId) &&
          order.status !== "Cancelled"
      )
      .sort(
        (a, b) =>
          new Date(b.orderDate || 0) - new Date(a.orderDate || 0)
      );
  }, [orders, form.customerId]);

  const remainingBalance = (order) => {
    if (!order) return 0;

    const total = Number(order.totalAmount || 0);
    const paid = payments
      .filter(
        (payment) =>
          Number(payment.orderId) === Number(order.id) &&
          Number(payment.id) !== Number(editingId)
      )
      .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);

    const legacy =
      payments.some((payment) => Number(payment.orderId) === Number(order.id))
        ? 0
        : Number(order.advance || 0);

    return Math.max(0, total - paid - legacy);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    const amount = Number(form.amount);

    if (!form.customerId || !form.date || !Number.isFinite(amount) || amount <= 0) {
      window.alert("Please select a customer and enter a valid amount and date.");
      return;
    }

    const selectedOrder = form.orderId
      ? orders.find((order) => Number(order.id) === Number(form.orderId))
      : null;

    if (form.orderId && !selectedOrder) {
      window.alert("Please select a valid order.");
      return;
    }

    if (selectedOrder) {
      if (Number(selectedOrder.customerId) !== Number(form.customerId)) {
        window.alert("This order does not belong to the selected customer.");
        return;
      }

      if (amount > remainingBalance(selectedOrder) + 0.001) {
        window.alert(
          `This payment exceeds the remaining order balance. Remaining balance: ${formatCurrency(remainingBalance(selectedOrder))}`
        );
        return;
      }
    }

    try {
      setSaving(true);

      const customer = customerById.get(Number(form.customerId));
      const now = new Date().toISOString();
      const orderId = form.orderId ? Number(form.orderId) : null;

      const paymentData = {
        customerId: Number(form.customerId),
        customerName: customer?.name || "",
        customer: customer?.name || "",
        orderId,
        amount,
        method: form.method,
        paymentDate: form.date,
        date: form.date,
        notes: form.notes.trim(),
        updatedAt: now,
      };

      await db.transaction("rw", db.payments, db.orders, async () => {
        const previous = editingId !== null
          ? await db.payments.get(editingId)
          : null;

        if (editingId !== null) {
          await db.payments.update(editingId, paymentData);
        } else {
          await db.payments.add({
            ...paymentData,
            createdAt: now,
          });
        }

        const affectedOrderIds = new Set(
          [previous?.orderId, orderId]
            .filter((value) => value !== null && value !== undefined)
            .map(Number)
        );

        for (const affectedId of affectedOrderIds) {
          const order = await db.orders.get(affectedId);
          if (!order) continue;

          const orderPayments = await db.payments
            .where("orderId")
            .equals(affectedId)
            .toArray();

          const paidAmount = orderPayments.reduce(
            (sum, payment) => sum + Number(payment.amount || 0),
            0
          );

          await db.orders.update(affectedId, {
            advance: paidAmount,
            unpaidAmount: Math.max(0, Number(order.totalAmount || 0) - paidAmount),
            updatedAt: now,
          });
        }
      });

      closeModal();
    } catch (error) {
      console.error("Payment save error:", error);
      window.alert(error.message || "Unable to save payment.");
    } finally {
      setSaving(false);
    }
  };

  const deletePayment = async (record) => {
    if (deletingId !== null) return;

    const confirmed = window.confirm(
      `Delete this ${formatCurrency(record.amount)} payment from ${record.customerName}? The related order balance will be updated.`
    );

    if (!confirmed) return;

    try {
      setDeletingId(record.id);

      await db.transaction("rw", db.payments, db.orders, async () => {
        await db.payments.delete(record.id);

        const orderId = record.orderId ? Number(record.orderId) : null;

        if (orderId) {
          const order = await db.orders.get(orderId);

          if (order) {
            const orderPayments = await db.payments
              .where("orderId")
              .equals(orderId)
              .toArray();

            const paidAmount = orderPayments.reduce(
              (sum, payment) => sum + Number(payment.amount || 0),
              0
            );

            await db.orders.update(orderId, {
              advance: paidAmount,
              unpaidAmount: Math.max(0, Number(order.totalAmount || 0) - paidAmount),
              updatedAt: new Date().toISOString(),
            });
          }
        }
      });
    } catch (error) {
      console.error("Delete payment error:", error);
      window.alert(error.message || "Unable to delete payment.");
    } finally {
      setDeletingId(null);
    }
  };

  const exportCsv = () => {
    if (!filtered.length) return;

    const rows = [
      ["Payment ID", "Date", "Customer", "Order", "Amount", "Method", "Notes"],
      ...filtered.map((record) => [
        record.id,
        getPaymentDate(record),
        record.customerName,
        record.orderId ? `#${record.orderId}` : "General",
        record.amount,
        record.method || "",
        record.notes || "",
      ]),
    ];

    const csv = rows
      .map((row) => row.map(escapeCsv).join(","))
      .join("\r\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `payments-${getToday()}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="payments-page">
      <div className="payments-heading">
        <div>
          <h2>Payments</h2>
          <p>Track every customer payment and transaction in one ledger.</p>
        </div>

        <div className="payments-heading-actions">
          <button
            type="button"
            className="payments-export-btn"
            onClick={exportCsv}
            disabled={!filtered.length}
          >
            <Download size={17} />
            Export CSV
          </button>

          <button
            type="button"
            className="payments-add-btn"
            onClick={openAddModal}
            disabled={!customers.length}
            title={!customers.length ? "Add a customer first" : ""}
          >
            <Plus size={19} />
            Record Payment
          </button>
        </div>
      </div>

      <div className="payments-stats">
        <div className="payment-stat-card">
          <div className="payment-stat-icon purple">
            <Wallet size={21} />
          </div>
          <div>
            <span>Collected (filtered)</span>
            <h3>{formatCurrency(stats.totalCollected)}</h3>
          </div>
        </div>

        <div className="payment-stat-card">
          <div className="payment-stat-icon green">
            <Receipt size={21} />
          </div>
          <div>
            <span>Transactions</span>
            <h3>{stats.count}</h3>
          </div>
        </div>

        <div className="payment-stat-card">
          <div className="payment-stat-icon orange">
            <TrendingUp size={21} />
          </div>
          <div>
            <span>This Month</span>
            <h3>{formatCurrency(stats.thisMonth)}</h3>
          </div>
        </div>

        <div className="payment-stat-card">
          <div className="payment-stat-icon blue">
            <CreditCard size={21} />
          </div>
          <div>
            <span>Average Payment</span>
            <h3>{formatCurrency(stats.average)}</h3>
          </div>
        </div>
      </div>

      <div className="payments-toolbar">
        <div className="payment-search">
          <Search size={19} />
          <input
            type="text"
            placeholder="Search customer, order, amount or notes..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {search && (
            <button
              type="button"
              className="payment-search-clear"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="payment-filters">
          <div className="payment-filter-select">
            <Filter size={15} />
            <select
              aria-label="Filter by method"
              value={methodFilter}
              onChange={(event) => setMethodFilter(event.target.value)}
            >
              <option value="All">All methods</option>
              {paymentMethods.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </div>

          <div className="payment-filter-select">
            <select
              aria-label="Filter by period"
              value={period}
              onChange={(event) => setPeriod(event.target.value)}
            >
              <option value="all">All time</option>
              <option value="today">Today</option>
              <option value="week">Last 7 days</option>
              <option value="month">This month</option>
            </select>
          </div>
        </div>
      </div>

      {!data ? (
        <div className="payments-empty">
          <p>Loading payments...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="payments-empty">
          <Receipt size={36} />
          <h3>
            {records.length === 0
              ? "No payments recorded yet"
              : "No matching payments"}
          </h3>
          <p>
            {records.length === 0
              ? "Record your first payment to start tracking cash flow."
              : "Try another search, method or date range."}
          </p>
        </div>
      ) : (
        <>
          <div className="payments-table-wrapper">
            <table className="payments-table">
              <thead>
                <tr>
                  <th>Payment</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Order</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Notes</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((record) => (
                  <tr key={record.id}>
                    <td className="payment-id">
                      PAY-{String(record.id).padStart(4, "0")}
                    </td>
                    <td>{formatDate(getPaymentDate(record))}</td>
                    <td className="payment-customer">{record.customerName}</td>
                    <td>{record.orderId ? `#${record.orderId}` : "General"}</td>
                    <td>
                      <strong>{formatCurrency(record.amount)}</strong>
                    </td>
                    <td>
                      <span
                        className={`payment-method-badge ${String(
                          record.method || "Cash"
                        )
                          .toLowerCase()
                          .replace(/\s+/g, "-")}`}
                      >
                        {record.method || "Cash"}
                      </span>
                    </td>
                    <td className="payment-notes">{record.notes || "—"}</td>
                    <td>
                      <div className="payment-actions">
                        <button
                          type="button"
                          onClick={() => openEditModal(record)}
                          aria-label="Edit payment"
                          title="Edit"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="payment-delete-btn"
                          onClick={() => deletePayment(record)}
                          disabled={deletingId !== null}
                          aria-label="Delete payment"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="payments-mobile-list">
            {filtered.map((record) => (
              <article className="payment-mobile-card" key={record.id}>
                <div className="payment-mobile-top">
                  <div>
                    <strong>{record.customerName}</strong>
                    <span>PAY-{String(record.id).padStart(4, "0")}</span>
                  </div>
                  <strong className="payment-mobile-amount">
                    {formatCurrency(record.amount)}
                  </strong>
                </div>

                <div className="payment-mobile-meta">
                  <span>{formatDate(getPaymentDate(record))}</span>
                  <span>{record.method || "Cash"}</span>
                  <span>{record.orderId ? `Order #${record.orderId}` : "General"}</span>
                </div>

                {record.notes && (
                  <p className="payment-mobile-notes">{record.notes}</p>
                )}

                <div className="payment-mobile-actions">
                  <button type="button" onClick={() => openEditModal(record)}>
                    <Pencil size={14} /> Edit
                  </button>
                  <button
                    type="button"
                    className="payment-delete-btn"
                    onClick={() => deletePayment(record)}
                    disabled={deletingId !== null}
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {showModal && (
        <div className="payment-modal-overlay" onClick={closeModal}>
          <div
            className="payment-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="payment-modal-header">
              <div>
                <h3>{editingId !== null ? "Edit Payment" : "Record Payment"}</h3>
                <p>Enter the payment details below.</p>
              </div>

              <button
                type="button"
                className="payment-close-btn"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="payment-form-grid">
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
                    {customers.map((customer) => (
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
                  >
                    <option value="">General payment (no order)</option>
                    {customerOrders.map((order) => (
                      <option key={order.id} value={order.id}>
                        Order #{order.id} — Remaining:{" "}
                        {formatCurrency(remainingBalance(order))}
                      </option>
                    ))}
                  </select>
                </div>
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
                  {paymentMethods.map((method) => (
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
                  placeholder="Payment details, receipt number..."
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
                  <Upload size={16} />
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
