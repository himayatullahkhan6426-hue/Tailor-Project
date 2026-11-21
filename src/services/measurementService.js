import db from "../database/localDb";

// Get all measurement profiles
export const getMeasurements = async () => {
  return await db.measurementProfiles
    .orderBy("createdAt")
    .reverse()
    .toArray();
};

// Get measurements for a specific customer
export const getCustomerMeasurements = async (customerId) => {
  return await db.measurementProfiles
    .where("customerId")
    .equals(customerId)
    .toArray();
};

// Get measurements for a specific garment
export const getGarmentMeasurements = async (
  customerId,
  garmentTypeId
) => {
  return await db.measurementProfiles
    .where("[customerId+garmentTypeId]")
    .equals([customerId, garmentTypeId])
    .toArray();
};

// Get one measurement profile
export const getMeasurement = async (id) => {
  return await db.measurementProfiles.get(id);
};

// Add measurement profile
export const addMeasurement = async (measurementData) => {
  const measurement = {
    customerId: Number(measurementData.customerId),
    garmentTypeId: Number(measurementData.garmentTypeId),
    measurements: measurementData.measurements || {},
    notes: measurementData.notes?.trim() || "",
    createdAt: new Date().toISOString(),
    updatedAt: null,
  };

  return await db.measurementProfiles.add(measurement);
};

// Update measurement profile
export const updateMeasurement = async (id, measurementData) => {
  return await db.measurementProfiles.update(id, {
    customerId: Number(measurementData.customerId),
    garmentTypeId: Number(measurementData.garmentTypeId),
    measurements: measurementData.measurements || {},
    notes: measurementData.notes?.trim() || "",
    updatedAt: new Date().toISOString(),
  });
};

// Delete measurement profile
export const deleteMeasurement = async (id) => {
  return await db.measurementProfiles.delete(id);
};

// Search measurement profiles
export const searchMeasurements = async (searchText) => {
  const profiles = await getMeasurements();
  const search = searchText.toLowerCase().trim();

  if (!search) return profiles;

  const customers = await db.customers.toArray();
  const garments = await db.garmentTypes.toArray();

  return profiles.filter((profile) => {
    const customer = customers.find(
      (item) => item.id === profile.customerId
    );

    const garment = garments.find(
      (item) => item.id === profile.garmentTypeId
    );

    return (
      customer?.name.toLowerCase().includes(search) ||
      garment?.name.toLowerCase().includes(search)
    );
  });
};