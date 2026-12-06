
import { Request, Response } from "express";
import Medicine from "../models/Medicine";

// Allowed medicine fields
const allowedFields = [
  "name",
  "genericName",
  "brand",
  "company",
  "category",
  "subcategory",
  "price",
  "mrp",
  "images",
  "composition",
  "packSize",
  "stock",
  "batchNumber",
  "expiryDate",
  "dosage",
  "precautions",
  "description",
  "uses",
  "routine",
  "status",
  "isActive",
  "generic",
  "pack",
  "image"
] as const;

// Prepare medicine data
const prepareMedicineData = (
  body: Record<string, unknown>
): Record<string, unknown> => {
  const data: Record<string, unknown> = {};

  allowedFields.forEach((field) => {
    if (body[field] !== undefined) {
      data[field] = body[field];
    }
  });

  // Old field compatibility
  if (
    data.genericName === undefined &&
    body.generic !== undefined
  ) {
    data.genericName = body.generic;
  }

  if (
    data.packSize === undefined &&
    body.pack !== undefined
  ) {
    data.packSize = body.pack;
  }

  // Support old single image
  if (data.images === undefined && body.image) {
    data.images = [body.image];
  }

  return data;
};

// Get all medicines
export const getMedicines = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const medicines = await Medicine.find().sort({
      createdAt: -1
    });

    res.json({
      success: true,
      count: medicines.length,
      medicines
    });

  } catch (error: unknown) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Internal server error"
    });
  }
};

// Get single medicine
export const getMedicineById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const medicine = await Medicine.findById(req.params.id);

    if (!medicine) {
      res.status(404).json({
        success: false,
        message: "Medicine not found"
      });
      return;
    }

    res.json({
      success: true,
      medicine
    });

  } catch (error: unknown) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Internal server error"
    });
  }
};

// Add medicine
export const addMedicine = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const medicineData = prepareMedicineData(req.body);

    const medicine = await Medicine.create(medicineData);

    res.status(201).json({
      success: true,
      message: "Medicine added successfully",
      medicine
    });

  } catch (error: unknown) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to add medicine"
    });
  }
};

// Update medicine
export const updateMedicine = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const medicineData = prepareMedicineData(req.body);

    const medicine = await Medicine.findByIdAndUpdate(
      req.params.id,
      {
        $set: medicineData
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!medicine) {
      res.status(404).json({
        success: false,
        message: "Medicine not found"
      });
      return;
    }

    res.json({
      success: true,
      message: "Medicine updated successfully",
      medicine
    });

  } catch (error: unknown) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to update medicine"
    });
  }
};

// Delete medicine
export const deleteMedicine = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const medicine = await Medicine.findByIdAndDelete(
      req.params.id
    );

    if (!medicine) {
      res.status(404).json({
        success: false,
        message: "Medicine not found"
      });
      return;
    }

    res.json({
      success: true,
      message: "Medicine deleted successfully"
    });

  } catch (error: unknown) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Internal server error"
    });
  }
};
