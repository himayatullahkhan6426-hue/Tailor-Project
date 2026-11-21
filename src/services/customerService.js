import db from "../database/localDb";

// Get all customers
export const getCustomers = async () => {
  return await db.customers.orderBy("name").toArray();
};

// Get customer by ID
export const getCustomer = async (id) => {
  return await db.customers.get(id);
};

// Add customer
export const addCustomer = async (customerData) => {
  const customer = {
    name: customerData.name.trim(),
    phone: customerData.phone?.trim() || "",
    address: customerData.address?.trim() || "",
    createdAt: new Date().toISOString(),
    updatedAt: null,
  };

  return await db.customers.add(customer);
};

// Update customer
export const updateCustomer = async (id, customerData) => {
  return await db.customers.update(id, {
    name: customerData.name.trim(),
    phone: customerData.phone?.trim() || "",
    address: customerData.address?.trim() || "",
    updatedAt: new Date().toISOString(),
  });
};

// Delete customer
export const deleteCustomer = async (id) => {
  return await db.customers.delete(id);
};

// Search customers
export const searchCustomers = async (searchText) => {
  const customers = await db.customers.toArray();

  const search = searchText.toLowerCase().trim();

  if (!search) return customers;

  return customers.filter(
    (customer) =>
      customer.name.toLowerCase().includes(search) ||
      customer.phone.includes(search)
  );
};