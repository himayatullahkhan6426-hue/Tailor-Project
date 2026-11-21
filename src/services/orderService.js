import db from "../database/localDb";

// Get all orders
export const getOrders = async () => {
  return await db.orders
    .orderBy("orderDate")
    .reverse()
    .toArray();
};

// Get orders for a customer
export const getCustomerOrders = async (customerId) => {
  return await db.orders
    .where("customerId")
    .equals(Number(customerId))
    .toArray();
};

// Get one order
export const getOrder = async (id) => {
  return await db.orders.get(id);
};

// Get order items
export const getOrderItems = async (orderId) => {
  return await db.orderItems
    .where("orderId")
    .equals(Number(orderId))
    .toArray();
};

// Create order with its garments
export const addOrder = async (orderData) => {
  return await db.transaction(
    "rw",
    db.orders,
    db.orderItems,
    async () => {
      const now = new Date().toISOString();

      const items = (orderData.items || []).map((item) => ({
        garmentTypeId: Number(item.garmentTypeId),
        quantity: Number(item.quantity) || 1,
        price: Number(item.price) || 0,
        measurements: item.measurements || {},
        notes: item.notes || "",
      }));

      const totalAmount = items.reduce(
        (sum, item) => sum + item.quantity * item.price,
        0
      );

      const advance = Math.max(
        0,
        Number(orderData.advance) || 0
      );

      if (advance > totalAmount) {
        throw new Error("Advance cannot exceed the total amount.");
      }

      const orderId = await db.orders.add({
        customerId: Number(orderData.customerId),
        orderDate: orderData.orderDate || now,
        deliveryDate: orderData.deliveryDate || "",
        status: orderData.status || "Pending",
        totalAmount,
        advance,
        unpaidAmount: totalAmount - advance,
        notes: orderData.notes || "",
        createdAt: now,
        updatedAt: null,
      });

      await db.orderItems.bulkAdd(
        items.map((item) => ({
          ...item,
          orderId,
        }))
      );

      return orderId;
    }
  );
};

// Update order and its garments
export const updateOrder = async (id, orderData) => {
  return await db.transaction(
    "rw",
    db.orders,
    db.orderItems,
    async () => {
      const orderId = Number(id);
      const existingOrder = await db.orders.get(orderId);

      if (!existingOrder) {
        throw new Error("Order not found.");
      }

      const items = (orderData.items || []).map((item) => ({
        orderId,
        garmentTypeId: Number(item.garmentTypeId),
        quantity: Number(item.quantity) || 1,
        price: Number(item.price) || 0,
        measurements: item.measurements || {},
        notes: item.notes || "",
      }));

      const totalAmount = items.reduce(
        (sum, item) => sum + item.quantity * item.price,
        0
      );

      const advance = Math.max(
        0,
        Number(orderData.advance) || 0
      );

      if (advance > totalAmount) {
        throw new Error("Advance cannot exceed the total amount.");
      }

      await db.orders.update(orderId, {
        customerId: Number(orderData.customerId),
        deliveryDate: orderData.deliveryDate || "",
        status: orderData.status || existingOrder.status,
        totalAmount,
        advance,
        unpaidAmount: Math.max(0, totalAmount - advance),
        notes: orderData.notes || "",
        updatedAt: new Date().toISOString(),
      });

      await db.orderItems.where("orderId").equals(orderId).delete();

      if (items.length) {
        await db.orderItems.bulkAdd(items);
      }
    }
  );
};

// Update order status
export const updateOrderStatus = async (id, status) => {
  return await db.orders.update(Number(id), {
    status,
    updatedAt: new Date().toISOString(),
  });
};

// Delete order and its items
export const deleteOrder = async (id) => {
  return await db.transaction(
    "rw",
    db.orders,
    db.orderItems,
    async () => {
      const orderId = Number(id);

      await db.orderItems
        .where("orderId")
        .equals(orderId)
        .delete();

      await db.orders.delete(orderId);
    }
  );
};