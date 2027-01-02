
import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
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
  Wallet,
  Ruler,
} from "lucide-react";

import db from "../database/localDb";
import {
  getMeasurementIconComponent,
  guessDefaultMeasurementIcon,
  normalizeTemplateFields,
} from "../utils/measurementIcons";
import "../styles/Orders.css";

const statuses = ["Pending", "In Progress", "Ready", "Delivered"];

const emptyForm = {
  customerId: "",
  phone: "",
  orderDate: new Date().toISOString().slice(0, 10),
  deliveryDate: "",
  status: "Pending",
  items: [{ garmentTypeId: "", quantity: 1, price: "" }],
  advance: "0",
  paymentMethod: "Cash",
  notes: "",
};

function getTotal(items) {
  return (items || []).reduce(
    (sum, item) =>
      sum +
      Number(item.quantity || 0) * Number(item.price || 0),
    0
  );
}

function formatCurrency(amount) {
  return `Rs. ${Number(amount || 0).toLocaleString("en-PK")}`;
}

function getPaidAmount(payments, order) {
  if (payments.length > 0) {
    return payments.reduce(
      (sum, payment) => sum + Number(payment.amount || 0),
      0
    );
  }

  // Supports orders created before advance payments were recorded
  // as separate payment transactions.
  return Number(order.advance || 0);
}

function Orders() {
  const data = useLiveQuery(async () => {
    const [
      customers,
      garments,
      orders,
      orderItems,
      payments,
      measurementProfiles,
      measurementTemplates,
    ] = await Promise.all([
      db.customers.toArray(),
      db.garmentTypes.toArray(),
      db.orders.toArray(),
      db.orderItems.toArray(),
      db.payments.toArray(),
      db.measurementProfiles.toArray(),
      db.measurementTemplates.toArray(),
    ]);

    return {
      customers: customers.filter(
        (customer) => customer.isActive !== false
      ),
      garments: garments.filter(
        (garment) => garment.isActive !== false
      ),
      orders: orders.sort(
        (a, b) =>
          new Date(b.orderDate || b.createdAt || 0) -
          new Date(a.orderDate || a.createdAt || 0)
      ),
      orderItems,
      payments,
      measurementProfiles,
      measurementTemplates,
    };
  }, [], {
    customers: [],
    garments: [],
    orders: [],
    orderItems: [],
    payments: [],
    measurementProfiles: [],
    measurementTemplates: [],
  });

  const customers = data?.customers || [];
  const garments = data?.garments || [];
  const orders = data?.orders || [];
  const orderItems = data?.orderItems || [];
  const payments = data?.payments || [];
  const measurementProfiles = data?.measurementProfiles || [];
  const measurementTemplates = data?.measurementTemplates || [];

  const [search, setSearch] = useState("");
  const [activeStatus, setActiveStatus] = useState("Pending");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState(emptyForm);

  const orderRecords = useMemo(() => {
    return orders.map((order) => {
      const items = orderItems.filter(
        (item) => item.orderId === order.id
      );

      const orderPayments = payments.filter(
        (payment) => payment.orderId === order.id
      );

      const customer =
        customers.find(
          (item) => item.id === order.customerId
        );

      const customerMeasurements = measurementProfiles
        .filter(
          (profile) =>
            Number(profile.customerId) === Number(order.customerId)
        )
        .sort(
          (a, b) =>
            new Date(b.updatedAt || b.createdAt || 0) -
            new Date(a.updatedAt || a.createdAt || 0)
        );

      const paid = getPaidAmount(orderPayments, order);
      const total = items.reduce(
        (sum, item) =>
          sum +
          Number(item.quantity || 0) * Number(item.price || 0),
        0
      );

      return {
        ...order,
        customer:
          order.customerName ||
          customer?.name ||
          "Unknown Customer",
        phone:
          order.phone ||
          customer?.phone ||
          customer?.phoneNumber ||
          "",
        items,
        customerMeasurements,
        total,
        paid,
        unpaid: Math.max(0, total - paid),
        payments: orderPayments,
      };
    });
  }, [orders, orderItems, payments, customers, measurementProfiles]);

  const getFieldIcon = (garmentTypeId, fieldName) => {
    const template = measurementTemplates.find(
      (item) => Number(item.garmentTypeId) === Number(garmentTypeId)
    );
    const fields = normalizeTemplateFields(template?.fields);
    const match = fields.find(
      (item) => item.name.toLowerCase() === String(fieldName).toLowerCase()
    );
    return match?.icon || guessDefaultMeasurementIcon(fieldName);
  };

  const filteredOrders = useMemo(() => {
    return orderRecords.filter((order) => {
      const matchesStatus = order.status === activeStatus;

      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        order.customer.toLowerCase().includes(searchText) ||
        String(order.id).includes(searchText) ||
        String(order.phone).toLowerCase().includes(searchText);

      return matchesStatus && matchesSearch;
    });
  }, [orderRecords, search, activeStatus]);

  const totalUnpaid = orderRecords.reduce(
    (sum, order) => sum + order.unpaid,
    0
  );

  const [paymentOrder, setPaymentOrder] = useState(null);
  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    method: "Cash",
    date: new Date().toISOString().slice(0, 10),
    notes: "",
  });
  const [savingPayment, setSavingPayment] = useState(false);

  const openPaymentModal = (order) => {
    if (order.unpaid <= 0) {
      alert("This order is fully paid.");
      return;
    }

    setPaymentOrder(order);
    setPaymentForm({
      amount: "",
      method: "Cash",
      date: new Date().toISOString().slice(0, 10),
      notes: "",
    });
  };

  const closePaymentModal = () => {
    if (savingPayment) return;
    setPaymentOrder(null);
  };

  const handlePaymentSubmit = async (event) => {
    event.preventDefault();

    if (savingPayment || !paymentOrder) return;

    const amount = Number(paymentForm.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      alert("Please enter a valid payment amount.");
      return;
    }

    if (amount > paymentOrder.unpaid + 0.001) {
      alert(
        `Payment exceeds the remaining balance (${formatCurrency(paymentOrder.unpaid)}).`
      );
      return;
    }

    try {
      setSavingPayment(true);

      const now = new Date().toISOString();
      const orderId = paymentOrder.id;

      await db.transaction("rw", db.payments, db.orders, async () => {
        await db.payments.add({
          customerId: Number(paymentOrder.customerId),
          customerName: paymentOrder.customer,
          customer: paymentOrder.customer,
          orderId,
          amount,
          method: paymentForm.method,
          paymentDate: paymentForm.date,
          date: paymentForm.date,
          notes:
            paymentForm.notes.trim() ||
            `Payment for order #${orderId}`,
          createdAt: now,
          updatedAt: now,
        });

        const orderPayments = await db.payments
          .where("orderId")
          .equals(orderId)
          .toArray();

        const paidAmount = orderPayments.reduce(
          (sum, payment) => sum + Number(payment.amount || 0),
          0
        );

        const storedOrder = await db.orders.get(orderId);

        await db.orders.update(orderId, {
          advance: paidAmount,
          unpaidAmount: Math.max(
            0,
            Number(storedOrder?.totalAmount || 0) - paidAmount
          ),
          updatedAt: now,
        });
      });

      setPaymentOrder(null);
    } catch (error) {
      console.error("Order payment save error:", error);
      alert(error.message || "Unable to save payment.");
    } finally {
      setSavingPayment(false);
    }
  };

  const openEditModal = (order) => {
    setEditingId(order.id);

    setForm({
      customerId: String(order.customerId),
      phone: order.phone || "",
      orderDate: order.orderDate || "",
      deliveryDate: order.deliveryDate || "",
      status: order.status || "Pending",
      items: order.items.map((item) => {
        const garment = garments.find(
          (g) =>
            g.id === item.garmentTypeId ||
            g.name === item.garmentName
        );

        return {
          garmentTypeId: String(
            item.garmentTypeId || garment?.id || ""
          ),
          quantity: item.quantity,
          price: item.price,
        };
      }),
      advance: String(order.paid),
      paymentMethod: "Cash",
      notes: order.notes || "",
    });

    setShowModal(true);
  };

  const updateItem = (index, field, value) => {
    setForm((previous) => ({
      ...previous,
      items: previous.items.map((item, i) =>
        i === index
          ? { ...item, [field]: value }
          : item
      ),
    }));
  };

  const addItem = () => {
    setForm((previous) => ({
      ...previous,
      items: [
        ...previous.items,
        {
          garmentTypeId: String(garments[0]?.id || ""),
          quantity: 1,
          price: "",
        },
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

  const handleCustomerChange = (id) => {
    const selected = customers.find(
      (customer) => String(customer.id) === String(id)
    );

    setForm((previous) => ({
      ...previous,
      customerId: id,
      phone:
        selected?.phone ||
        selected?.phoneNumber ||
        "",
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (saving) return;

    const selectedCustomer = customers.find(
      (customer) =>
        String(customer.id) === String(form.customerId)
    );

    if (!selectedCustomer || !form.deliveryDate) {
      alert("Please select a customer and delivery date.");
      return;
    }

    if (
      form.items.length === 0 ||
      !form.items.every(
        (item) =>
          item.garmentTypeId &&
          Number(item.quantity) > 0 &&
          item.price !== "" &&
          Number(item.price) >= 0
      )
    ) {
      alert("Please enter valid garment quantities and prices.");
      return;
    }

    const preparedItems = form.items.map((item) => {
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

    const total = getTotal(preparedItems);
    const enteredAdvance = Number(form.advance || 0);

    if (
      !Number.isFinite(enteredAdvance) ||
      enteredAdvance < 0 ||
      enteredAdvance > total
    ) {
      alert("Advance payment cannot be negative or greater than the order total.");
      return;
    }

    try {
      setSaving(true);

      await db.transaction(
        "rw",
        db.orders,
        db.orderItems,
        db.payments,
        async () => {
          const now = new Date().toISOString();

          if (editingId !== null) {
            const existingOrder = await db.orders.get(editingId);

            if (!existingOrder) {
              throw new Error("Order not found.");
            }

            const existingPayments = await db.payments
              .where("orderId")
              .equals(editingId)
              .toArray();

            const alreadyPaid = getPaidAmount(
              existingPayments,
              existingOrder
            );

            if (enteredAdvance < alreadyPaid) {
              throw new Error(
                "You cannot reduce the amount already paid. Please keep the paid amount unchanged."
              );
            }

            if (enteredAdvance > total) {
              throw new Error(
                "The order total cannot be less than the amount already paid."
              );
            }

            // Convert an older stored advance into a payment
            // transaction if it has no payment record yet.
            if (
              existingPayments.length === 0 &&
              Number(existingOrder.advance || 0) > 0
            ) {
              await db.payments.add({
                customerId: existingOrder.customerId,
                orderId: editingId,
                amount: Number(existingOrder.advance),
                method: "Cash",
                paymentDate: existingOrder.orderDate || now.slice(0, 10),
                notes: `Previously recorded advance for order #${editingId}`,
                createdAt: now,
              });
            }

            const additionalPayment = enteredAdvance - alreadyPaid;

            if (additionalPayment > 0) {
              await db.payments.add({
                customerId: selectedCustomer.id,
                orderId: editingId,
                amount: additionalPayment,
                method: form.paymentMethod,
                paymentDate: now.slice(0, 10),
                notes: `Additional advance for order #${editingId}`,
                createdAt: now,
              });
            }

            await db.orders.update(editingId, {
              customerId: selectedCustomer.id,
              customerName: selectedCustomer.name,
              phone: form.phone,
              orderDate: form.orderDate,
              deliveryDate: form.deliveryDate,
              status: form.status,
              totalAmount: total,
              advance: enteredAdvance,
              unpaidAmount: total - enteredAdvance,
              notes: form.notes.trim(),
              updatedAt: now,
            });

            await db.orderItems
              .where("orderId")
              .equals(editingId)
              .delete();

            await db.orderItems.bulkAdd(
              preparedItems.map((item) => ({
                ...item,
                orderId: editingId,
              }))
            );
          } else {
            const orderId = await db.orders.add({
              customerId: selectedCustomer.id,
              customerName: selectedCustomer.name,
              phone: form.phone,
              orderDate: form.orderDate,
              deliveryDate: form.deliveryDate,
              status: form.status,
              totalAmount: total,
              advance: enteredAdvance,
              unpaidAmount: total - enteredAdvance,
              notes: form.notes.trim(),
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
                customerId: selectedCustomer.id,
                orderId,
                amount: enteredAdvance,
                method: form.paymentMethod,
                paymentDate: now.slice(0, 10),
                notes: `Advance payment for order #${orderId}`,
                createdAt: now,
              });
            }
          }
        }
      );

      setShowModal(false);
      setEditingId(null);
      setForm(emptyForm);
    } catch (error) {
      console.error("Order save error:", error);
      alert(error.message || "Unable to save order. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const deleteOrder = async (id) => {
    const order = orderRecords.find((item) => item.id === id);

    if (!order) return;

    if (order.payments.length > 0 || order.paid > 0) {
      alert(
        "This order has payment history and cannot be permanently deleted. Its financial records must be preserved."
      );
      return;
    }

    if (!window.confirm("Are you sure you want to delete this order?")) {
      return;
    }

    try {
      await db.transaction(
        "rw",
        db.orders,
        db.orderItems,
        async () => {
          await db.orderItems
            .where("orderId")
            .equals(id)
            .delete();

          await db.orders.delete(id);
        }
      );
    } catch (error) {
      console.error("Delete order error:", error);
      alert("Unable to delete this order.");
    }
  };

  const changeStatus = async (id, status) => {
    try {
      await db.orders.update(id, {
        status,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Status update error:", error);
      alert("Unable to update order status.");
    }
  };

  const countStatus = (status) => {
    return orderRecords.filter(
      (order) => order.status === status
    ).length;
  };

  return (
    <div className="orders-page">
      <div className="orders-stats">
        <div className="order-stat-card">
          <div className="order-stat-icon purple">
            <ShoppingBag size={21} />
          </div>
          <div>
            <span>Total Orders</span>
            <h3>{orderRecords.length}</h3>
          </div>
        </div>

        <div className="order-stat-card">
          <div className="order-stat-icon orange">
            <Clock size={21} />
          </div>
          <div>
            <span>Active Orders</span>
            <h3>
              {
                orderRecords.filter((order) =>
                  ["Pending", "In Progress"].includes(order.status)
                ).length
              }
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

        <div className="order-stat-card order-unpaid-stat-card">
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
        {statuses.map((status) => (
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
        {filteredOrders.map((order) => (
          <div className="order-card" key={order.id}>
            <div className="order-card-main">
              <div className="order-card-left">
                <div className="order-card-icon">
                  <ShoppingBag size={22} />
                </div>

                <div className="order-customer-info">
                  <div className="order-title-row">
                    <h3>{order.customer}</h3>
                    <span
                      className={`order-status ${String(order.status || "pending").toLowerCase().replace(" ", "-")}`}
                    >
                      {order.status}
                    </span>
                  </div>

                  <div className="order-meta">
                    <span>
                      <UserRound size={14} />
                      {order.phone || "No phone"}
                    </span>
                    <span>
                      <CalendarDays size={14} />
                      Delivery: {order.deliveryDate}
                    </span>
                  </div>

                </div>
              </div>

              <div className="order-identifiers">
                <div className="order-number">Order #{order.id}</div>
                <div className="order-items-preview">
                  {order.items.map((item, index) => (
                    <span key={item.id || index}>
                      {item.garmentName || "Garment"} × {item.quantity}
                    </span>
                  ))}
                </div>
              </div>

              <div className="order-financials">
                <div>
                  <span>Total Amount</span>
                  <strong>{formatCurrency(order.total)}</strong>
                </div>
                <div>
                  <span>Paid</span>
                  <strong>{formatCurrency(order.paid)}</strong>
                </div>
                <div>
                  <span>Unpaid</span>
                  <strong className="order-unpaid">
                    {formatCurrency(order.unpaid)}
                  </strong>
                </div>
              </div>

            </div>

            <div className="order-measurements-box">
              <div className="order-measurements-heading">
                <Ruler size={14} />
                <span>Customer Measurements</span>
              </div>

              {order.customerMeasurements.length === 0 ? (
                <p className="order-measurements-empty">
                  No measurements saved for this customer.
                </p>
              ) : (
                <div className="order-measurement-groups">
                  {order.customerMeasurements.map((profile) => {
                    const entries = Object.entries(
                      profile.measurements || {}
                    );

                    return (
                      <div
                        className="order-measurement-group"
                        key={profile.id}
                      >
                        <div className="order-measurement-garment">
                          {profile.garmentName || "Garment"}
                        </div>

                        {entries.length === 0 ? (
                          <p className="order-measurements-empty">
                            No values recorded.
                          </p>
                        ) : (
                          <div className="order-measurements-grid">
                            {entries.map(([name, value]) => {
                              const FieldIcon = getMeasurementIconComponent(
                                getFieldIcon(profile.garmentTypeId, name)
                              );

                              return (
                                <div
                                  className="order-measurement-item"
                                  key={name}
                                >
                                  <span>
                                    <FieldIcon size={12} />
                                    {name}
                                  </span>
                                  <strong>{value}</strong>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="order-card-bottom">
              <div className="order-card-actions">
                <select
                  aria-label="Change order status"
                  value={order.status}
                  onChange={(e) =>
                    changeStatus(order.id, e.target.value)
                  }
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>

                <button
                  className="order-payment-btn"
                  onClick={() => openPaymentModal(order)}
                  disabled={order.unpaid <= 0}
                  title={
                    order.unpaid <= 0
                      ? "Order is fully paid"
                      : "Record a payment for this order"
                  }
                >
                  <Wallet size={15} />
                  Record Payment
                </button>

                <button onClick={() => openEditModal(order)}>
                  <Pencil size={15} />
                  Edit
                </button>

                <button
                  className="order-delete-btn"
                  onClick={() => deleteOrder(order.id)}
                  title="Delete order"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          </div>
        ))}

        {filteredOrders.length === 0 && (
          <div className="orders-empty">
            <ShoppingBag size={36} />
            <h3>No orders found</h3>
            <p>Try another search or create a new order from a customer profile.</p>
          </div>
        )}
      </div>

      {showModal && (
        <div
          className="order-modal-overlay"
          onClick={() => !saving && setShowModal(false)}
        >
          <div
            className="order-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="order-modal-header">
              <div>
                <h3>
                  {editingId !== null ? "Edit Order" : "Create New Order"}
                </h3>
                <p>Enter customer and garment details.</p>
              </div>

              <button
                className="order-close-btn"
                type="button"
                onClick={() => setShowModal(false)}
                disabled={saving}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="order-form-grid">
                <div className="order-form-group">
                  <label>Customer *</label>
                  <select
                    value={form.customerId}
                    onChange={(e) =>
                      handleCustomerChange(e.target.value)
                    }
                    required
                  >
                    <option value="">Select customer</option>
                    {customers.map((customer) => (
                      <option
                        key={customer.id}
                        value={customer.id}
                      >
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
                        value={item.garmentTypeId}
                        onChange={(e) =>
                          updateItem(
                            index,
                            "garmentTypeId",
                            e.target.value
                          )
                        }
                        required
                      >
                        <option value="">Select garment</option>
                        {garments.map((garment) => (
                          <option
                            key={garment.id}
                            value={garment.id}
                          >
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
                  <label>
                    {editingId !== null
                      ? "Total Paid (Rs.)"
                      : "Advance Payment (Rs.)"}
                  </label>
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
                  <label>Payment Method</label>
                  <select
                    value={form.paymentMethod}
                    onChange={(e) =>
                      setForm({
                        ...form,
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
                  <strong>
                    {formatCurrency(getTotal(
                      form.items.map((item) => ({
                        ...item,
                        quantity: Number(item.quantity),
                        price: Number(item.price || 0),
                      }))
                    ))}
                  </strong>
                </div>

                <div>
                  <span>Remaining Unpaid</span>
                  <strong>
                    {formatCurrency(
                      Math.max(
                        0,
                        getTotal(
                          form.items.map((item) => ({
                            ...item,
                            quantity: Number(item.quantity),
                            price: Number(item.price || 0),
                          }))
                        ) - Number(form.advance || 0)
                      )
                    )}
                  </strong>
                </div>
              </div>

              <div className="order-modal-actions">
                <button
                  type="button"
                  className="order-cancel-btn"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="order-save-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId !== null
                    ? "Save Changes"
                    : "Create Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {paymentOrder && (
        <div
          className="order-modal-overlay"
          onClick={closePaymentModal}
        >
          <div
            className="order-modal order-payment-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="order-modal-header">
              <div>
                <h3>Record Payment</h3>
                <p>
                  Order #{paymentOrder.id} · {paymentOrder.customer}
                </p>
              </div>

              <button
                type="button"
                className="order-close-btn"
                onClick={closePaymentModal}
                disabled={savingPayment}
                aria-label="Close"
              >
                <X size={19} />
              </button>
            </div>

            <div className="order-payment-summary">
              <div>
                <span>Order Total</span>
                <strong>{formatCurrency(paymentOrder.total)}</strong>
              </div>
              <div>
                <span>Paid</span>
                <strong>{formatCurrency(paymentOrder.paid)}</strong>
              </div>
              <div>
                <span>Remaining</span>
                <strong className="order-payment-remaining">
                  {formatCurrency(paymentOrder.unpaid)}
                </strong>
              </div>
            </div>

            <form onSubmit={handlePaymentSubmit}>
              <div className="order-form-grid">
                <div className="order-form-group">
                  <label>Amount (Rs.) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={paymentForm.amount}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        amount: e.target.value,
                      })
                    }
                    placeholder="Enter payment amount"
                    required
                    autoFocus
                  />
                </div>

                <div className="order-form-group">
                  <label>Payment Date *</label>
                  <input
                    type="date"
                    value={paymentForm.date}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        date: e.target.value,
                      })
                    }
                    required
                  />
                </div>
              </div>

              <div className="order-form-grid">
                <div className="order-form-group">
                  <label>Payment Method</label>
                  <select
                    value={paymentForm.method}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        method: e.target.value,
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
                  <label>Notes</label>
                  <input
                    type="text"
                    value={paymentForm.notes}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        notes: e.target.value,
                      })
                    }
                    placeholder="Optional payment note"
                  />
                </div>
              </div>

              <div className="order-modal-actions">
                <button
                  type="button"
                  className="order-cancel-btn"
                  onClick={closePaymentModal}
                  disabled={savingPayment}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="order-save-btn"
                  disabled={savingPayment}
                >
                  {savingPayment ? "Saving..." : "Save Payment"}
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
