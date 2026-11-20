
import { useMemo, useState } from "react";
import {
  Plus,
  Search,
  ShoppingBag,
  CalendarDays,
  Clock,
  CheckCircle2,
  X,
  Pencil,
  Trash2,
  UserRound,
  Package,
  Minus,
} from "lucide-react";
import "../styles/Orders.css";

const initialOrders = [
  {
    id: 1001,
    customer: "Ahmed Khan",
    phone: "0300 1234567",
    orderDate: "2026-11-18",
    deliveryDate: "2026-11-25",
    status: "In Progress",
    items: [
      { garment: "Shalwar Kameez", quantity: 2, price: 2500 },
      { garment: "Waistcoat", quantity: 1, price: 1800 },
    ],
    advance: 3000,
    notes: "Blue fabric for shalwar kameez",
  },
  {
    id: 1002,
    customer: "Bilal Ahmad",
    phone: "0312 7654321",
    orderDate: "2026-11-19",
    deliveryDate: "2026-11-23",
    status: "Ready",
    items: [
      { garment: "Formal Shirt", quantity: 2, price: 1500 },
    ],
    advance: 3000,
    notes: "",
  },
  {
    id: 1003,
    customer: "Usman Ali",
    phone: "0333 9876543",
    orderDate: "2026-11-20",
    deliveryDate: "2026-11-28",
    status: "Pending",
    items: [
      { garment: "Formal Suit", quantity: 1, price: 8500 },
    ],
    advance: 2000,
    notes: "Black suit",
  },
];

const customerOptions = [
  { name: "Ahmed Khan", phone: "0300 1234567" },
  { name: "Bilal Ahmad", phone: "0312 7654321" },
  { name: "Usman Ali", phone: "0333 9876543" },
  { name: "Hamza Khan", phone: "0345 1122334" },
];

const garmentOptions = [
  "Shalwar Kameez",
  "Kurta",
  "Waistcoat",
  "Sherwani",
  "Prince Coat",
  "Formal Shirt",
  "Formal Pant",
  "Formal Suit",
  "Blazer",
  "Tuxedo",
  "Casual Shirt",
  "Casual Pant",
  "Jeans",
  "Polo Shirt",
  "Jacket",
  "Overcoat",
];

const statuses = ["Pending", "In Progress", "Ready", "Delivered"];

function getTotal(items) {
  return items.reduce(
    (sum, item) => sum + Number(item.quantity || 0) * Number(item.price || 0),
    0
  );
}

function formatCurrency(amount) {
  return `Rs. ${Number(amount || 0).toLocaleString("en-PK")}`;
}

function Orders() {
  const [orders, setOrders] = useState(initialOrders);
  const [search, setSearch] = useState("");
  const [activeStatus, setActiveStatus] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const emptyForm = {
    customer: "",
    phone: "",
    orderDate: new Date().toISOString().slice(0, 10),
    deliveryDate: "",
    status: "Pending",
    items: [{ garment: "Shalwar Kameez", quantity: 1, price: "" }],
    advance: 0,
    notes: "",
  };

  const [form, setForm] = useState(emptyForm);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesStatus =
        activeStatus === "All" || order.status === activeStatus;

      const searchText = search.toLowerCase();

      const matchesSearch =
        order.customer.toLowerCase().includes(searchText) ||
        String(order.id).includes(searchText) ||
        order.phone.includes(searchText);

      return matchesStatus && matchesSearch;
    });
  }, [orders, search, activeStatus]);

  const totalUnpaid = orders.reduce(
    (sum, order) => sum + Math.max(0, getTotal(order.items) - Number(order.advance || 0)),
    0
  );

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      orderDate: new Date().toISOString().slice(0, 10),
      items: [{ garment: "Shalwar Kameez", quantity: 1, price: "" }],
    });
    setShowModal(true);
  };

  const openEditModal = (order) => {
    setEditingId(order.id);
    setForm({
      customer: order.customer,
      phone: order.phone,
      orderDate: order.orderDate,
      deliveryDate: order.deliveryDate,
      status: order.status,
      items: order.items.map((item) => ({ ...item })),
      advance: order.advance,
      notes: order.notes || "",
    });
    setShowModal(true);
  };

  const updateItem = (index, field, value) => {
    setForm((previous) => ({
      ...previous,
      items: previous.items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  const addItem = () => {
    setForm((previous) => ({
      ...previous,
      items: [
        ...previous.items,
        { garment: "Shalwar Kameez", quantity: 1, price: "" },
      ],
    }));
  };

  const removeItem = (index) => {
    setForm((previous) => ({
      ...previous,
      items:
        previous.items.length === 1
          ? previous.items
          : previous.items.filter((_, i) => i !== index),
    }));
  };

  const handleCustomerChange = (name) => {
    const selected = customerOptions.find((customer) => customer.name === name);

    setForm((previous) => ({
      ...previous,
      customer: name,
      phone: selected?.phone || previous.phone,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!form.customer || !form.deliveryDate) {
      alert("Please select a customer and delivery date.");
      return;
    }

    const validItems = form.items.every(
      (item) =>
        item.garment &&
        Number(item.quantity) > 0 &&
        Number(item.price) >= 0 &&
        item.price !== ""
    );

    if (!validItems) {
      alert("Please enter valid garment quantities and prices.");
      return;
    }

    const total = getTotal(form.items);

    if (Number(form.advance) < 0 || Number(form.advance) > total) {
      alert("Advance payment cannot be negative or greater than the order total.");
      return;
    }

    const orderData = {
      ...form,
      items: form.items.map((item) => ({
        ...item,
        quantity: Number(item.quantity),
        price: Number(item.price),
      })),
      advance: Number(form.advance),
    };

    if (editingId !== null) {
      setOrders((previous) =>
        previous.map((order) =>
          order.id === editingId ? { ...order, ...orderData } : order
        )
      );
    } else {
      setOrders((previous) => [
        {
          id: previous.length
            ? Math.max(...previous.map((order) => order.id)) + 1
            : 1001,
          ...orderData,
        },
        ...previous,
      ]);
    }

    setShowModal(false);
  };

  const deleteOrder = (id) => {
    if (window.confirm("Are you sure you want to delete this order?")) {
      setOrders((previous) => previous.filter((order) => order.id !== id));
    }
  };

  const changeStatus = (id, status) => {
    setOrders((previous) =>
      previous.map((order) =>
        order.id === id ? { ...order, status } : order
      )
    );
  };

  const countStatus = (status) => {
    if (status === "All") return orders.length;
    return orders.filter((order) => order.status === status).length;
  };

  return (
    <div className="orders-page">
      <div className="orders-heading">
        <div>
          <h2>Orders</h2>
          <p>Create and manage customer clothing orders.</p>
        </div>

        <button className="order-add-btn" onClick={openAddModal}>
          <Plus size={19} />
          New Order
        </button>
      </div>

      <div className="orders-stats">
        <div className="order-stat-card">
          <div className="order-stat-icon purple">
            <ShoppingBag size={21} />
          </div>
          <div>
            <span>Total Orders</span>
            <h3>{orders.length}</h3>
          </div>
        </div>

        <div className="order-stat-card">
          <div className="order-stat-icon orange">
            <Clock size={21} />
          </div>
          <div>
            <span>Active Orders</span>
            <h3>
              {orders.filter((order) =>
                ["Pending", "In Progress"].includes(order.status)
              ).length}
            </h3>
          </div>
        </div>

        <div className="order-stat-card">
          <div className="order-stat-icon green">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Ready Orders</span>
            <h3>{countStatus("Ready")}</h3>
          </div>
        </div>

        <div className="order-stat-card">
          <div className="order-stat-icon blue">
            <Package size={21} />
          </div>
          <div>
            <span>Total Unpaid</span>
            <h3>{formatCurrency(totalUnpaid)}</h3>
          </div>
        </div>
      </div>

      <div className="orders-toolbar">
        <div className="order-search">
          <Search size={19} />
          <input
            type="text"
            placeholder="Search customer or order number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="order-status-tabs">
        {["All", ...statuses].map((status) => (
          <button
            key={status}
            className={activeStatus === status ? "active" : ""}
            onClick={() => setActiveStatus(status)}
          >
            {status}
            <span>{countStatus(status)}</span>
          </button>
        ))}
      </div>

      <div className="orders-list">
        {filteredOrders.map((order) => {
          const total = getTotal(order.items);
          const unpaid = total - Number(order.advance || 0);

          return (
            <div className="order-card" key={order.id}>
              <div className="order-card-main">
                <div className="order-card-icon">
                  <ShoppingBag size={22} />
                </div>

                <div className="order-customer-info">
                  <div className="order-title-row">
                    <h3>{order.customer}</h3>
                    <span className={`order-status ${order.status.toLowerCase().replace(" ", "-")}`}>
                      {order.status}
                    </span>
                  </div>

                  <span className="order-number">Order #{order.id}</span>

                  <div className="order-meta">
                    <span>
                      <UserRound size={14} />
                      {order.phone}
                    </span>
                    <span>
                      <CalendarDays size={14} />
                      Delivery: {order.deliveryDate}
                    </span>
                  </div>
                </div>

                <div className="order-financials">
                  <div>
                    <span>Total Amount</span>
                    <strong>{formatCurrency(total)}</strong>
                  </div>
                  <div>
                    <span>Advance</span>
                    <strong>{formatCurrency(order.advance)}</strong>
                  </div>
                  <div>
                    <span>Unpaid</span>
                    <strong className="order-unpaid">{formatCurrency(unpaid)}</strong>
                  </div>
                </div>
              </div>

              <div className="order-card-bottom">
                <div className="order-items-preview">
                  {order.items.map((item, index) => (
                    <span key={index}>
                      {item.garment} × {item.quantity}
                    </span>
                  ))}
                </div>

                <div className="order-card-actions">
                  <select
                    aria-label="Change order status"
                    value={order.status}
                    onChange={(e) => changeStatus(order.id, e.target.value)}
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>

                  <button onClick={() => openEditModal(order)}>
                    <Pencil size={15} />
                    Edit
                  </button>

                  <button
                    className="order-delete-btn"
                    onClick={() => deleteOrder(order.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {filteredOrders.length === 0 && (
          <div className="orders-empty">
            <ShoppingBag size={36} />
            <h3>No orders found</h3>
            <p>Try another search or create a new order.</p>
          </div>
        )}
      </div>

      {showModal && (
        <div
          className="order-modal-overlay"
          onClick={() => setShowModal(false)}
        >
          <div
            className="order-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="order-modal-header">
              <div>
                <h3>{editingId !== null ? "Edit Order" : "Create New Order"}</h3>
                <p>Enter customer and garment details.</p>
              </div>
              <button
                className="order-close-btn"
                type="button"
                onClick={() => setShowModal(false)}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="order-form-grid">
                <div className="order-form-group">
                  <label>Customer *</label>
                  <select
                    value={form.customer}
                    onChange={(e) => handleCustomerChange(e.target.value)}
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

                <div className="order-form-group">
                  <label>Phone Number</label>
                  <input
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    placeholder="Customer phone"
                  />
                </div>

                <div className="order-form-group">
                  <label>Order Date</label>
                  <input
                    type="date"
                    value={form.orderDate}
                    onChange={(e) =>
                      setForm({ ...form, orderDate: e.target.value })
                    }
                  />
                </div>

                <div className="order-form-group">
                  <label>Delivery Date *</label>
                  <input
                    type="date"
                    value={form.deliveryDate}
                    onChange={(e) =>
                      setForm({ ...form, deliveryDate: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <div className="order-items-heading">
                <h4>Garment Items</h4>
                <button type="button" onClick={addItem}>
                  <Plus size={15} />
                  Add Item
                </button>
              </div>

              <div className="order-form-items">
                {form.items.map((item, index) => (
                  <div className="order-item-row" key={index}>
                    <div className="order-form-group garment-select">
                      <label>Garment</label>
                      <select
                        value={item.garment}
                        onChange={(e) =>
                          updateItem(index, "garment", e.target.value)
                        }
                      >
                        {garmentOptions.map((garment) => (
                          <option key={garment} value={garment}>
                            {garment}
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
                          updateItem(index, "quantity", e.target.value)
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
                          updateItem(index, "price", e.target.value)
                        }
                        required
                      />
                    </div>

                    <button
                      type="button"
                      className="remove-order-item"
                      onClick={() => removeItem(index)}
                      disabled={form.items.length === 1}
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
                    value={form.advance}
                    onChange={(e) =>
                      setForm({ ...form, advance: e.target.value })
                    }
                  />
                </div>

                <div className="order-form-group">
                  <label>Order Status</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value })
                    }
                  >
                    {statuses.map((status) => (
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
                  value={form.notes}
                  onChange={(e) =>
                    setForm({ ...form, notes: e.target.value })
                  }
                />
              </div>

              <div className="order-total-preview">
                <div>
                  <span>Total Amount</span>
                  <strong>{formatCurrency(getTotal(form.items))}</strong>
                </div>
                <div>
                  <span>Remaining Unpaid</span>
                  <strong>
                    {formatCurrency(
                      getTotal(form.items) - Number(form.advance || 0)
                    )}
                  </strong>
                </div>
              </div>

              <div className="order-modal-actions">
                <button
                  type="button"
                  className="order-cancel-btn"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="order-save-btn">
                  {editingId !== null ? "Save Changes" : "Create Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Orders;
