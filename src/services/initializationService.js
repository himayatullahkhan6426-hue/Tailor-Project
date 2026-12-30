import db from "../database/localDb";
import { ensureDefaultTemplates } from "./measurementTemplateService";

const defaultGarments = [
  { name: "Shalwar Kameez", category: "Traditional" },
  { name: "Kurta", category: "Traditional" },
];

// Previously seeded defaults that should no longer appear by default.
const removedDefaultGarmentNames = new Set([
  "Waistcoat",
  "Sherwani",
  "Prince Coat",
  "Achkan",
  "Formal Shirt",
  "Dress Pant",
  "Formal Suit",
  "Blazer",
  "Tuxedo",
  "Three-Piece Suit",
  "Casual Shirt",
  "Casual Pant",
  "Jeans",
  "Shorts",
  "Polo Shirt",
  "Coat",
  "Jacket",
  "Overcoat",
  "Sweater",
]);

const TRIM_MIGRATION_KEY = "defaultGarmentsTrimmedV1";

export const initializeDatabase = async () => {
  await db.transaction(
    "rw",
    db.garmentTypes,
    db.measurementTemplates,
    db.orderItems,
    db.measurementProfiles,
    db.settings,
    async () => {
      const existingGarments = await db.garmentTypes.toArray();

      if (existingGarments.length === 0) {
        const now = new Date().toISOString();

        await db.garmentTypes.bulkAdd(
          defaultGarments.map((garment) => ({
            ...garment,
            description: "",
            isActive: true,
            createdAt: now,
          }))
        );
      }

      // One-time cleanup for existing databases seeded with the old 21 defaults.
      // Preserves any garment already referenced by historical orders or measurements.
      const migrationDone = await db.settings
        .where("key")
        .equals(TRIM_MIGRATION_KEY)
        .first();

      if (!migrationDone) {
        const [allGarments, orderItems, measurementProfiles] = await Promise.all([
          db.garmentTypes.toArray(),
          db.orderItems.toArray(),
          db.measurementProfiles.toArray(),
        ]);

        const usedGarmentIds = new Set([
          ...orderItems.map((item) => Number(item.garmentTypeId)),
          ...measurementProfiles.map((profile) => Number(profile.garmentTypeId)),
        ]);

        const now = new Date().toISOString();

        for (const garment of allGarments) {
          if (!removedDefaultGarmentNames.has(garment.name)) continue;

          if (usedGarmentIds.has(Number(garment.id))) {
            if (garment.isActive !== false) {
              await db.garmentTypes.update(garment.id, {
                isActive: false,
                updatedAt: now,
              });
            }
          } else {
            await db.measurementTemplates
              .where("garmentTypeId")
              .equals(garment.id)
              .delete();
            await db.garmentTypes.delete(garment.id);
          }
        }

        // Ensure Shalwar Kameez and Kurta exist if they were missing.
        const remainingNames = new Set(
          (await db.garmentTypes.toArray()).map((g) => g.name)
        );

        for (const defaultGarment of defaultGarments) {
          if (!remainingNames.has(defaultGarment.name)) {
            await db.garmentTypes.add({
              ...defaultGarment,
              description: "",
              isActive: true,
              createdAt: now,
            });
          }
        }

        await db.settings.add({
          key: TRIM_MIGRATION_KEY,
          value: true,
        });
      }

      const garments = await db.garmentTypes.toArray();

      // Give every garment (default or custom) measurement fields so the
      // measurement form is never empty.
      await ensureDefaultTemplates(garments);
    }
  );

  return true;
};
