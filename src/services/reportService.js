import db from "../database/localDb";

// Get financial summary
export const getFinancialSummary = async () => {
  const [orders, payments] = await Promise.all([
    db.orders.toArray(),
    db.payments.toArray(),
  ]);

  const totalSales = orders.reduce(
    (sum, order) => sum + (Number(order.totalAmount) || 0),
    0
  );

  const totalUnpaid = orders.reduce(
    (sum, order) => sum + (Number(order.unpaidAmount) || 0),
    0
  );

  const totalCollected = payments.reduce(
    (sum, payment) => sum + (Number(payment.amount) || 0),
    0
  );

  return {
    totalSales,
    totalCollected,
    totalUnpaid,
    totalOrders: orders.length,
  };
};

// Get order status summary
export const getOrderStatusSummary = async () => {
  const orders = await db.orders.toArray();

  return {
    pending: orders.filter((order) => order.status === "Pending").length,
    inProgress: orders.filter((order) => order.status === "In Progress").length,
    ready: orders.filter((order) => order.status === "Ready").length,
    delivered: orders.filter((order) => order.status === "Delivered").length,
  };
};

// Get popular garments
export const getPopularGarments = async () => {
  const items = await db.orderItems.toArray();
  const garments = await db.garmentTypes.toArray();

  const counts = {};

  items.forEach((item) => {
    const id = item.garmentTypeId;

    counts[id] = (counts[id] || 0) + (Number(item.quantity) || 0);
  });

  return Object.entries(counts)
    .map(([id, quantity]) => ({
      garmentTypeId: Number(id),
      name:
        garments.find((garment) => garment.id === Number(id))?.name ||
        "Unknown Garment",
      quantity,
    }))
    .sort((a, b) => b.quantity - a.quantity);
};

// Get payments within a date range
export const getPaymentsByDateRange = async (startDate, endDate) => {
  const payments = await db.payments.toArray();

  return payments.filter((payment) => {
    const date = payment.paymentDate.slice(0, 10);

    return date >= startDate && date <= endDate;
  });
};

// Get orders within a date range
export const getOrdersByDateRange = async (startDate, endDate) => {
  const orders = await db.orders.toArray();

  return orders.filter((order) => {
    const date = order.orderDate.slice(0, 10);

    return date >= startDate && date <= endDate;
  });
};