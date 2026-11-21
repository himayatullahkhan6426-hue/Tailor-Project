import db from "../database/localDb";

// Get a setting by key
export const getSetting = async (key) => {
  const setting = await db.settings
    .where("key")
    .equals(key)
    .first();

  return setting ? setting.value : null;
};

// Save or update a setting
export const saveSetting = async (key, value) => {
  const existing = await db.settings
    .where("key")
    .equals(key)
    .first();

  const data = {
    key,
    value,
    updatedAt: new Date().toISOString(),
  };

  if (existing) {
    return await db.settings.update(existing.id, data);
  }

  return await db.settings.add(data);
};

// Get all settings
export const getAllSettings = async () => {
  const settings = await db.settings.toArray();

  return settings.reduce((result, setting) => {
    result[setting.key] = setting.value;
    return result;
  }, {});
};

// Save multiple settings
export const saveMultipleSettings = async (settingsObject) => {
  return await db.transaction("rw", db.settings, async () => {
    for (const [key, value] of Object.entries(settingsObject)) {
      const existing = await db.settings
        .where("key")
        .equals(key)
        .first();

      const data = {
        key,
        value,
        updatedAt: new Date().toISOString(),
      };

      if (existing) {
        await db.settings.update(existing.id, data);
      } else {
        await db.settings.add(data);
      }
    }
  });
};

// Delete a setting
export const deleteSetting = async (key) => {
  return await db.settings
    .where("key")
    .equals(key)
    .delete();
};