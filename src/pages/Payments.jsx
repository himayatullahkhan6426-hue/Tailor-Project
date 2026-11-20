
import { useMemo, useState } from "react";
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
  Banknote,
  CreditCard,
} from "lucide-react";
import "../styles/Payments.css";

const initialPayments = [
  {
    id: 1,
    customer: "Ahmed Khan",
    orderId: 1001,
    date: "2026-11-18",
    amount: 3000,
    method: "Cash",
    notes: "Advance payment",
  },
  {
    id: 2,
    customer: "Bilal Ahmad",
    orderId: 1002,
    date: "2026-11-19",
    amount: 3000,
    method: "Easypaisa",
    notes: "Full payment",
  },
  {
    id: 3,
    customer: "Usman Ali",
    orderId: 1003,
    date: "2026-11-20",
    amount: 2000,
    method: "JazzCash",
    notes: "Advance payment",
  },
];

const customerOptions = [
  { name: "Ahmed Khan", orders: [1001] },
  { name: "Bilal Ahmad", orders: [1002] },
  { name: "Usman Ali", orders: [1003] },
  { name: "Hamza Khan", orders: [] },
];

const methods = ["Cash", "Bank Transfer", "Easypaisa", "JazzCash"];

const formatCurrency = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString("en-PK")}`;

function Payments() {
  const [payments, setPayments] = useState(initialPayments);
  const [search, setSearch] = useState("");
  const [activeMethod, setActiveMethod] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const emptyForm = {
    customer: "",
    orderId: "",
    date: new Date().toISOString().slice(0, 10),
    amount: "",
    method: "Cash",
    notes: "",
  };

  const [form, setForm] = useState(emptyForm);

  const filteredPayments = useMemo(() => {
    return payments.filter((payment) => {
      const matchesMethod =
        activeMethod === "All" || payment.method === activeMethod;

      const searchText = search.toLowerCase();

      const matchesSearch =
        payment.customer.toLowerCase().includes(searchText) ||
        String(payment.orderId).includes(searchText) ||
        String(payment.id).includes(searchText);

      return matchesMethod && matchesSearch;
    });
  }, [payments, search, activeMethod]);

  const totalCollected = payments.reduce(
    (sum, payment) => sum + Number(payment.amount || 0),
    0
  );

  const currentMonthCollected = payments
    .filter((payment) => {
      const paymentDate = new Date(`${payment.date}T00:00:00`);
      const today = new Date();

      return (
        paymentDate.getMonth() === today.getMonth() &&
        paymentDate.getFullYear() === today.getFullYear()
      );
    })
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      date: new Date().toISOString().slice(0, 10),
    });
    setShowModal(true);
  };

  const openEditModal = (payment) => {
    setEditingId(payment.id);
    setForm({
      customer: payment.customer,
      orderId: String(payment.orderId || ""),
      date: payment.date,
      amount: String(payment.amount),
      method: payment.method,
      notes: payment.notes || "",
    });
    setShowModal(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const amount = Number(form.amount);

    if (!form.customer || !form.date || !form.amount || amount <= 0) {
      alert("Please enter valid payment details.");
      return;
    }

    const paymentData = {
      ...form,
      orderId: form.orderId ? Number(form.orderId) : null,
      amount,
    };

    if (editingId !== null) {
      setPayments((previous) =>
        previous.map((payment) =>
          payment.id === editingId
            ? { ...payment, ...paymentData }
            : payment
        )
      );
    } else {
      setPayments((previous) => [
        {
          id: previous.length
            ? Math.max(...previous.map((payment) => payment.id)) + 1
            : 1,
          ...paymentData,
        },
        ...previous,
      ]);
    }

    setShowModal(false);
  };

  const deletePayment = (id) => {
    if (
      window.confirm(
        "Are you sure you want to delete this payment record?"
      )
    ) {
      setPayments((previous) =>
        previous.filter((payment) => payment.id !== id)
      );
    }
  };

  const getCustomerOrders = () => {
    const customer = customerOptions.find(
      (item) => item.name === form.customer
    );

    return customer?.orders || [];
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
            onChange={(e) => setSearch(e.target.value)}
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
                      <strong>PAY-{String(payment.id).padStart(4, "0")}</strong>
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
                    {payment.date}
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
                      onClick={() => deletePayment(payment.id)}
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
                <span>PAY-{String(payment.id).padStart(4, "0")}</span>
              </div>
              <strong className="payment-amount">
                {formatCurrency(payment.amount)}
              </strong>
            </div>

            <div className="payment-mobile-details">
              <span>Order: {payment.orderId ? `#${payment.orderId}` : "General"}</span>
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
                onClick={() => deletePayment(payment.id)}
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
          onClick={() => setShowModal(false)}
        >
          <div
            className="payment-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="payment-modal-header">
              <div>
                <h3>{editingId !== null ? "Edit Payment" : "Record Payment"}</h3>
                <p>Enter the payment information.</p>
              </div>

              <button
                type="button"
                className="payment-close-btn"
                onClick={() => setShowModal(false)}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="payment-form-group">
                <label>Customer *</label>
                <select
                  value={form.customer}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      customer: e.target.value,
                      orderId: "",
                    })
                  }
                  required
                >
                  <option value="">Select customer</option>
                  {customerOptions.map((customer) => (
                    <option key={customer.name} value={customer.name}>
                      {customer.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="payment-form-group">
                <label>Related Order</label>
                <select
                  value={form.orderId}
                  onChange={(e) =>
                    setForm({ ...form, orderId: e.target.value })
                  }
                  disabled={!form.customer}
                >
                  <option value="">General payment</option>
                  {getCustomerOrders().map((orderId) => (
                    <option key={orderId} value={orderId}>
                      Order #{orderId}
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
                    placeholder="Enter amount"
                    value={form.amount}
                    onChange={(e) =>
                      setForm({ ...form, amount: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="payment-form-group">
                  <label>Payment Date *</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) =>
                      setForm({ ...form, date: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <div className="payment-form-group">
                <label>Payment Method *</label>
                <select
                  value={form.method}
                  onChange={(e) =>
                    setForm({ ...form, method: e.target.value })
                  }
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
                  onChange={(e) =>
                    setForm({ ...form, notes: e.target.value })
                  }
                />
              </div>

              <div className="payment-modal-actions">
                <button
                  type="button"
                  className="payment-cancel-btn"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="payment-save-btn">
                  {editingId !== null ? "Save Changes" : "Record Payment"}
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
