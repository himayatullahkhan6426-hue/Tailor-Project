import db from "../database/localDb";

const defaultTemplates = {
  "Shalwar Kameez": [
    "Chest",
    "Waist",
    "Hip",
    "Shoulder",
    "Sleeve",
    "Shirt Length",
    "Trouser Length",
    "Thigh",
    "Bottom",
  ],

  Kurta: [
    "Chest",
    "Waist",
    "Hip",
    "Shoulder",
    "Sleeve",
    "Kurta Length",
    "Collar",
  ],

  Waistcoat: [
    "Chest",
    "Waist",
    "Shoulder",
    "Waistcoat Length",
    "Armhole",
  ],

  Sherwani: [
    "Chest",
    "Waist",
    "Hip",
    "Shoulder",
    "Sleeve",
    "Sherwani Length",
    "Collar",
    "Armhole",
  ],

  "Prince Coat": [
    "Chest",
    "Waist",
    "Shoulder",
    "Sleeve",
    "Coat Length",
    "Collar",
    "Armhole",
  ],

  Achkan: [
    "Chest",
    "Waist",
    "Shoulder",
    "Sleeve",
    "Achkan Length",
    "Collar",
  ],

  "Formal Shirt": [
    "Neck",
    "Chest",
    "Waist",
    "Shoulder",
    "Sleeve",
    "Shirt Length",
    "Cuff",
  ],

  "Dress Pant": [
    "Waist",
    "Hip",
    "Thigh",
    "Knee",
    "Bottom",
    "Trouser Length",
    "Inseam",
  ],

  "Formal Suit": [
    "Chest",
    "Waist",
    "Shoulder",
    "Sleeve",
    "Jacket Length",
    "Trouser Waist",
    "Trouser Length",
    "Thigh",
    "Bottom",
  ],

  Blazer: [
    "Chest",
    "Waist",
    "Shoulder",
    "Sleeve",
    "Blazer Length",
    "Armhole",
  ],

  Tuxedo: [
    "Chest",
    "Waist",
    "Shoulder",
    "Sleeve",
    "Jacket Length",
    "Trouser Waist",
    "Trouser Length",
  ],

  "Three-Piece Suit": [
    "Chest",
    "Waist",
    "Shoulder",
    "Sleeve",
    "Jacket Length",
    "Waistcoat Length",
    "Trouser Length",
    "Thigh",
    "Bottom",
  ],

  "Casual Shirt": [
    "Chest",
    "Waist",
    "Shoulder",
    "Sleeve",
    "Shirt Length",
  ],

  "Casual Pant": [
    "Waist",
    "Hip",
    "Thigh",
    "Knee",
    "Bottom",
    "Trouser Length",
  ],

  Jeans: [
    "Waist",
    "Hip",
    "Thigh",
    "Knee",
    "Bottom",
    "Inseam",
    "Outseam",
  ],

  Shorts: [
    "Waist",
    "Hip",
    "Thigh",
    "Shorts Length",
    "Bottom",
  ],

  "Polo Shirt": [
    "Chest",
    "Waist",
    "Shoulder",
    "Sleeve",
    "Polo Length",
    "Collar",
  ],

  Coat: [
    "Chest",
    "Waist",
    "Shoulder",
    "Sleeve",
    "Coat Length",
    "Collar",
  ],

  Jacket: [
    "Chest",
    "Waist",
    "Shoulder",
    "Sleeve",
    "Jacket Length",
  ],

  Overcoat: [
    "Chest",
    "Waist",
    "Shoulder",
    "Sleeve",
    "Overcoat Length",
    "Collar",
  ],

  Sweater: [
    "Chest",
    "Waist",
    "Shoulder",
    "Sleeve",
    "Sweater Length",
  ],
};

// Get default measurement fields
export const getDefaultTemplate = (garmentName) => {
  return defaultTemplates[garmentName] || [
    "Chest",
    "Waist",
    "Shoulder",
    "Sleeve",
    "Length",
  ];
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
    return savedTemplate.fields;
  }

  const garment = await db.garmentTypes.get(
    Number(garmentTypeId)
  );

  if (!garment) return [];

  return getDefaultTemplate(garment.name);
};

// Save custom measurement template
export const saveMeasurementTemplate = async (
  garmentTypeId,
  fields
) => {
  const id = Number(garmentTypeId);

  const existing = await db.measurementTemplates
    .where("garmentTypeId")
    .equals(id)
    .first();

  const templateData = {
    garmentTypeId: id,
    name: "Custom Template",
    fields: [...new Set(fields.map((field) => field.trim()).filter(Boolean))],
    updatedAt: new Date().toISOString(),
  };

  if (existing) {
    return await db.measurementTemplates.update(
      existing.id,
      templateData
    );
  }

  return await db.measurementTemplates.add({
    ...templateData,
    createdAt: new Date().toISOString(),
  });
};