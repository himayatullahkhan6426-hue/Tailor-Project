import db from "../database/localDb";
import {
  ensureDefaultTemplates,
  saveMeasurementTemplate,
} from "./measurementTemplateService";

// Get all active garments
export const getGarments = async () => {
  return await db.garmentTypes
    .filter((garment) => garment.isActive !== false)
    .sortBy("name");
};

// Get garment by ID
export const getGarment = async (id) => {
  return await db.garmentTypes.get(id);
};

// Add garment (optionally with custom measurement fields: [{ name, icon }])
export const addGarment = async (garmentData) => {
  const garment = {
    name: garmentData.name.trim(),
    category: garmentData.category,
    description: garmentData.description?.trim() || "",
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  const id = await db.garmentTypes.add(garment);

  if (
    Array.isArray(garmentData.measurementFields) &&
    garmentData.measurementFields.length > 0
  ) {
    await saveMeasurementTemplate(
      id,
      garmentData.measurementFields,
      `${garment.name} Template`
    );
  } else {
    // Make sure a new garment immediately has measurement fields.
    await ensureDefaultTemplates([{ id, name: garment.name }]);
  }

  return id;
};

// Update garment (and optionally update its measurement template)
export const updateGarment = async (id, garmentData) => {
  const name = garmentData.name.trim();

  await db.garmentTypes.update(id, {
    name,
    category: garmentData.category,
    description: garmentData.description?.trim() || "",
    updatedAt: new Date().toISOString(),
  });

  if (
    Array.isArray(garmentData.measurementFields) &&
    garmentData.measurementFields.length > 0
  ) {
    await saveMeasurementTemplate(
      id,
      garmentData.measurementFields,
      `${name} Template`
    );
  }

  return id;
};

// Deactivate garment
export const deactivateGarment = async (id) => {
  return await db.garmentTypes.update(id, {
    isActive: false,
    updatedAt: new Date().toISOString(),
  });
};

// Search garments
export const searchGarments = async (searchText) => {
  const garments = await getGarments();
  const search = searchText.toLowerCase().trim();

  if (!search) return garments;

  return garments.filter(
    (garment) =>
      garment.name.toLowerCase().includes(search) ||
      garment.category.toLowerCase().includes(search)
  );
};
