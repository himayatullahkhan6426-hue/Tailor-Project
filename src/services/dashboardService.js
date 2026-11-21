
import db from "../database/localDb";

// Calculate how much has been paid against an order
const getOrderPaidAmount = (order, payments) => {
  const orderPayments = payments.filter(
    (payment) => Number(payment.orderId) === Number(order.id)
  );

  if (orderPayments.length > 0) {
    return orderPayments.reduce(
      (total, payment) => total + (Number(payment.amount) || 0),
      0
    );
  }

  return Number(order.advance) || 0;
};

// Calculate remaining unpaid amount
const getOrderUnpaidAmount = (order, payments) => {
  const storedUnpaid = Number(order.unpaidAmount);

  if (Number.isFinite(storedUnpaid)) {
    return Math.max(0, storedUnpaid);
  }

  const total = Number(order.totalAmount) || 0;
  const paid = getOrderPaidAmount(order, payments);

  return Math.max(0, total - paid);
};

// Attach garment items to orders
const attachOrderItems = (orders, orderItems) => {
  return orders.map((order) => ({
    ...order,
    items: orderItems.filter(
      (item) => Number(item.orderId) === Number(order.id)
    ),
  }));
};

// Get all dashboard statistics
export const getDashboardStats = async () => {
  const [customers, orders, payments] = await Promise.all([
    db.customers.toArray(),
    db.orders.toArray(),
    db.payments.toArray(),
  ]);

  const activeOrders = orders.filter((order) =>
    ["pending", "in progress"].includes(
      String(order.status || "").toLowerCase()
    )
  );

  const readyOrders = orders.filter(
    (order) =>
      String(order.status || "").toLowerCase() === "ready"
  );

  const totalUnpaid = orders
    .filter(
      (order) =>
        String(order.status || "").toLowerCase() !== "cancelled"
    )
    .reduce(
      (total, order) =>
        total + getOrderUnpaidAmount(order, payments),
      0
    );

  const totalCollected = payments.reduce(
    (total, payment) =>
      total + (Number(payment.amount) || 0),
    0
  );

  return {
    totalCustomers: customers.length,
    activeOrders: activeOrders.length,
    readyOrders: readyOrders.length,
    totalUnpaid,
    totalCollected,
    totalOrders: orders.length,
  };
};

// Get recent orders with garment details
export const getRecentOrders = async (limit = 5) => {
  const [orders, orderItems] = await Promise.all([
    db.orders.toArray(),
    db.orderItems.toArray(),
  ]);

  const sortedOrders = orders.sort(
    (a, b) =>
      new Date(b.orderDate || b.createdAt || 0) -
      new Date(a.orderDate || a.createdAt || 0)
  );

  return attachOrderItems(
    sortedOrders.slice(0, limit),
    orderItems
  );
};

// Get upcoming deliveries with garment details
export const getUpcomingDeliveries = async (limit = 5) => {
  const [orders, orderItems] = await Promise.all([
    db.orders.toArray(),
    db.orderItems.toArray(),
  ]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcomingOrders = orders
    .filter((order) => {
      const status = String(order.status || "").toLowerCase();

      if (["delivered", "cancelled"].includes(status)) {
        return false;
      }

      if (!order.deliveryDate) {
        return false;
      }

      const deliveryDate = new Date(order.deliveryDate);
      deliveryDate.setHours(0, 0, 0, 0);

      return deliveryDate >= today;
    })
    .sort(
      (a, b) =>
        new Date(a.deliveryDate) - new Date(b.deliveryDate)
    );

  return attachOrderItems(
    upcomingOrders.slice(0, limit),
    orderItems
  );
};

// Get complete dashboard data
export const getDashboardData = async () => {
  const [stats, recentOrders, upcomingDeliveries] =
    await Promise.all([
      getDashboardStats(),
      getRecentOrders(5),
      getUpcomingDeliveries(5),
    ]);

  return {
    stats,
    recentOrders,
    upcomingDeliveries,
  };
};
