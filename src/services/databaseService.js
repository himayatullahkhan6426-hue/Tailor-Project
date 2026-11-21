import db from "../database/localDb";

// Get all records from a table
export const getAllRecords = async (tableName) => {
  return await db.table(tableName).toArray();
};

// Get one record by ID
export const getRecordById = async (tableName, id) => {
  return await db.table(tableName).get(id);
};

// Add a new record
export const addRecord = async (tableName, data) => {
  return await db.table(tableName).add({
    ...data,
    createdAt: new Date().toISOString(),
  });
};

// Update an existing record
export const updateRecord = async (tableName, id, data) => {
  return await db.table(tableName).update(id, {
    ...data,
    updatedAt: new Date().toISOString(),
  });
};

// Delete a record
export const deleteRecord = async (tableName, id) => {
  return await db.table(tableName).delete(id);
};

// Delete all records from a table
export const clearTable = async (tableName) => {
  return await db.table(tableName).clear();
};

// Add multiple records
export const addMultipleRecords = async (tableName, records) => {
  return await db.table(tableName).bulkAdd(records);
};