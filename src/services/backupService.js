
import db from "../database/localDb";

const BACKUP_FORMAT = "TAILOR_DESK_BACKUP";
const BACKUP_VERSION = 1;

const TABLES = [
  "customers",
  "garmentTypes",
  "measurementTemplates",
  "measurementProfiles",
  "orders",
  "orderItems",
  "payments",
  "settings",
];

// Export all database records
export const exportBackup = async () => {
  const data = {};
  const tables = TABLES.map((name) => db.table(name));

  await db.transaction("r", ...tables, async () => {
    for (const tableName of TABLES) {
      data[tableName] = await db.table(tableName).toArray();
    }
  });

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data,
  };
};

// Download backup as JSON
export const downloadBackup = async () => {
  const backup = await exportBackup();

  const blob = new Blob(
    [JSON.stringify(backup, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `tailor-desk-backup-${new Date()
    .toISOString()
    .slice(0, 10)}.json`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return true;
};

// Validate backup file
export const validateBackup = (backup) => {
  if (!backup || backup.format !== BACKUP_FORMAT) {
    throw new Error("Invalid Tailor Desk backup file.");
  }

  if (backup.version !== BACKUP_VERSION) {
    throw new Error("Unsupported backup version.");
  }

  if (!backup.data || typeof backup.data !== "object") {
    throw new Error("Backup data is missing.");
  }

  for (const tableName of TABLES) {
    if (!Array.isArray(backup.data[tableName])) {
      throw new Error(`Invalid or missing ${tableName} data.`);
    }
  }

  return true;
};

// Restore backup and replace existing data
export const restoreBackup = async (backup) => {
  validateBackup(backup);

  const tables = TABLES.map((name) => db.table(name));

  await db.transaction("rw", ...tables, async () => {
    for (const tableName of TABLES) {
      await db.table(tableName).clear();
    }

    for (const tableName of TABLES) {
      if (backup.data[tableName].length > 0) {
        await db.table(tableName).bulkAdd(backup.data[tableName]);
      }
    }
  });

  return true;
};

// Read backup JSON file
export const readBackupFile = async (file) => {
  if (!file) {
    throw new Error("Please select a backup file.");
  }

  const text = await file.text();

  let backup;

  try {
    backup = JSON.parse(text);
  } catch {
    throw new Error("The selected file is not valid JSON.");
  }

  validateBackup(backup);

  return backup;
};
