import db from "../database/localDb";
import { ensureDefaultTemplates } from "./measurementTemplateService";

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

// Add garment
export const addGarment = async (garmentData) => {
  const garment = {
    name: garmentData.name.trim(),
    category: garmentData.category,
    description: garmentData.description?.trim() || "",
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  const id = await db.garmentTypes.add(garment);

  // Make sure a new garment immediately has measurement fields.
  await ensureDefaultTemplates([{ id, name: garment.name }]);

  return id;
};

// Update garment
export const updateGarment = async (id, garmentData) => {
  return await db.garmentTypes.update(id, {
    name: garmentData.name.trim(),
    category: garmentData.category,
    description: garmentData.description?.trim() || "",
    updatedAt: new Date().toISOString(),
  });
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