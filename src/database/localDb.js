import Dexie from "dexie";

export const db = new Dexie("TailorDeskDB");

db.version(1).stores({
  customers: "++id, name, phone, createdAt",

  garmentTypes: "++id, name, category, isActive",

  measurementTemplates: "++id, garmentTypeId, name",

  measurementProfiles:
    "++id, customerId, garmentTypeId, [customerId+garmentTypeId], createdAt",

  orders:
    "++id, customerId, orderDate, deliveryDate, status",

  orderItems:
    "++id, orderId, garmentTypeId",

  payments:
    "++id, customerId, orderId, paymentDate, method",

  settings: "++id, key",
});

export default db;