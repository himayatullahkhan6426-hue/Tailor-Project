import { useLiveQuery } from "dexie-react-hooks";
import db from "../database/localDb";

// Get all records and automatically refresh when data changes
export const useTableRecords = (tableName) => {
  const records = useLiveQuery(
    () => db.table(tableName).toArray(),
    [tableName],
    []
  );

  return records;
};

// Get a single record by ID
export const useTableRecord = (tableName, id) => {
  const record = useLiveQuery(
    () => {
      if (id === undefined || id === null) return undefined;

      return db.table(tableName).get(id);
    },
    [tableName, id]
  );

  return record;
};