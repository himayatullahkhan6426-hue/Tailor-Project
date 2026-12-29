import db from "../database/localDb";
import { ensureDefaultTemplates } from "./measurementTemplateService";

const defaultGarments = [
  // Traditional
  { name: "Shalwar Kameez", category: "Traditional" },
  { name: "Kurta", category: "Traditional" },
  { name: "Waistcoat", category: "Traditional" },
  { name: "Sherwani", category: "Traditional" },
  { name: "Prince Coat", category: "Traditional" },
  { name: "Achkan", category: "Traditional" },

  // Formal
  { name: "Formal Shirt", category: "Formal" },
  { name: "Dress Pant", category: "Formal" },
  { name: "Formal Suit", category: "Formal" },
  { name: "Blazer", category: "Formal" },
  { name: "Tuxedo", category: "Formal" },
  { name: "Three-Piece Suit", category: "Formal" },

  // Casual
  { name: "Casual Shirt", category: "Casual" },
  { name: "Casual Pant", category: "Casual" },
  { name: "Jeans", category: "Casual" },
  { name: "Shorts", category: "Casual" },
  { name: "Polo Shirt", category: "Casual" },

  // Outerwear
  { name: "Coat", category: "Outerwear" },
  { name: "Jacket", category: "Outerwear" },
  { name: "Overcoat", category: "Outerwear" },
  { name: "Sweater", category: "Outerwear" },
];

export const initializeDatabase = async () => {
  await db.transaction(
    "rw",
    db.garmentTypes,
    db.measurementTemplates,
    async () => {
      const existingGarments = await db.garmentTypes.toArray();

      if (existingGarments.length === 0) {
        await db.garmentTypes.bulkAdd(
          defaultGarments.map((garment) => ({
            ...garment,
            description: "",
            isActive: true,
            createdAt: new Date().toISOString(),
          }))
        );
      }

      const garments = await db.garmentTypes.toArray();

      // Give every garment (default or custom) measurement fields so the
      // measurement form is never empty.
      await ensureDefaultTemplates(garments);
    }
  );

  return true;
};