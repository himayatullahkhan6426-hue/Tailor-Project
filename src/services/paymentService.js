import db from "../database/localDb";

// Get all payments
export const getPayments = async () => {
  return await db.payments
    .orderBy("paymentDate")
    .reverse()
    .toArray();
};

// Get payments for a customer
export const getCustomerPayments = async (customerId) => {
  return await db.payments
    .where("customerId")
    .equals(Number(customerId))
    .toArray();
};

// Get payments for an order
export const getOrderPayments = async (orderId) => {
  return await db.payments
    .where("orderId")
    .equals(Number(orderId))
    .toArray();
};

// Record a payment and update the order balance
export const addPayment = async (paymentData) => {
  return await db.transaction(
    "rw",
    db.payments,
    db.orders,
    async () => {
      const orderId = Number(paymentData.orderId);
      const order = await db.orders.get(orderId);
      const amount = Number(paymentData.amount);

      if (!order) {
        throw new Error("Order not found.");
      }

      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error("Enter a valid payment amount.");
      }

      if (amount > order.unpaidAmount) {
        throw new Error("Payment cannot exceed the unpaid balance.");
      }

      const now = new Date().toISOString();

      const paymentId = await db.payments.add({
        customerId: order.customerId,
        orderId,
        amount,
        method: paymentData.method || "Cash",
        paymentDate: paymentData.paymentDate || now,
        notes: paymentData.notes || "",
        createdAt: now,
      });

      await db.orders.update(orderId, {
        unpaidAmount: order.unpaidAmount - amount,
        updatedAt: now,
      });

      return paymentId;
    }
  );
};

// Delete a payment and restore the order balance
export const deletePayment = async (id) => {
  return await db.transaction(
    "rw",
    db.payments,
    db.orders,
    async () => {
      const paymentId = Number(id);
      const payment = await db.payments.get(paymentId);

      if (!payment) {
        throw new Error("Payment not found.");
      }

      const order = await db.orders.get(payment.orderId);

      if (order) {
        await db.orders.update(order.id, {
          unpaidAmount: order.unpaidAmount + payment.amount,
          updatedAt: new Date().toISOString(),
        });
      }

      await db.payments.delete(paymentId);
    }
  );
};

// Get total collected amount
export const getTotalCollected = async () => {
  return await db.payments
    .toArray()
    .then((payments) =>
      payments.reduce((total, payment) => total + payment.amount, 0)
    );
};