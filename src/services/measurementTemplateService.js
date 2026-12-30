import db from "../database/localDb";
import { normalizeTemplateFields } from "../utils/measurementIcons";

const defaultTemplates = {
  "Shalwar Kameez": [
    { name: "Chest", icon: "shirt" },
    { name: "Waist", icon: "move-horizontal" },
    { name: "Hip", icon: "move-horizontal" },
    { name: "Shoulder", icon: "arrow-left-right" },
    { name: "Sleeve", icon: "move-vertical" },
    { name: "Shirt Length", icon: "arrow-up-down" },
    { name: "Trouser Length", icon: "arrow-up-down" },
    { name: "Thigh", icon: "maximize" },
    { name: "Bottom", icon: "layers" },
  ],

  Kurta: [
    { name: "Chest", icon: "shirt" },
    { name: "Waist", icon: "move-horizontal" },
    { name: "Hip", icon: "move-horizontal" },
    { name: "Shoulder", icon: "arrow-left-right" },
    { name: "Sleeve", icon: "move-vertical" },
    { name: "Kurta Length", icon: "arrow-up-down" },
    { name: "Collar", icon: "circle" },
  ],
};

// Get default measurement fields
export const getDefaultTemplate = (garmentName) => {
  return (
    defaultTemplates[garmentName] || [
      { name: "Chest", icon: "shirt" },
      { name: "Waist", icon: "move-horizontal" },
      { name: "Shoulder", icon: "arrow-left-right" },
      { name: "Sleeve", icon: "move-vertical" },
      { name: "Length", icon: "arrow-up-down" },
    ]
  );
};

// Seed a measurement template for every garment that does not have one yet.
export const ensureDefaultTemplates = async (garments = []) => {
  const existing = await db.measurementTemplates.toArray();

  const existingGarmentIds = new Set(
    existing.map((template) => Number(template.garmentTypeId))
  );

  const missing = garments.filter(
    (garment) => !existingGarmentIds.has(Number(garment.id))
  );

  if (missing.length === 0) return [];

  const now = new Date().toISOString();

  const records = missing.map((garment) => ({
    garmentTypeId: garment.id,
    name: `${garment.name} Template`,
    fields: getDefaultTemplate(garment.name),
    createdAt: now,
    updatedAt: now,
  }));

  await db.measurementTemplates.bulkAdd(records);

  return records;
};

// Get all templates
export const getTemplates = async () => {
  return await db.measurementTemplates.toArray();
};

// Get saved template
export const getMeasurementTemplate = async (garmentTypeId) => {
  const savedTemplate = await db.measurementTemplates
    .where("garmentTypeId")
    .equals(Number(garmentTypeId))
    .first();

  if (savedTemplate) {
    return normalizeTemplateFields(savedTemplate.fields);
  }

  const garment = await db.garmentTypes.get(Number(garmentTypeId));

  if (!garment) return [];

  return getDefaultTemplate(garment.name);
};

// Save custom measurement template (accepts strings or { name, icon } objects)
export const saveMeasurementTemplate = async (
  garmentTypeId,
  fields,
  templateName = "Custom Template"
) => {
  const id = Number(garmentTypeId);

  const existing = await db.measurementTemplates
    .where("garmentTypeId")
    .equals(id)
    .first();

  const templateData = {
    garmentTypeId: id,
    name: templateName,
    fields: normalizeTemplateFields(fields),
    updatedAt: new Date().toISOString(),
  };

  if (existing) {
    return await db.measurementTemplates.update(existing.id, templateData);
  }

  return await db.measurementTemplates.add({
    ...templateData,
    createdAt: new Date().toISOString(),
  });
};
