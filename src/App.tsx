
import React, {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
  type MouseEvent,
} from "react";

import {
  Activity,
  Bell,
  Box,
  ChartNoAxesCombined,
  ChevronRight,
  ClipboardList,
  CircleHelp,
  Gift,
  LayoutDashboard,
  Menu,
  Package,
  Pencil,
  Pill,
  Plus,
  Search,
  Settings,
  Trash2,
  Users,
  X,
  RefreshCw,
  Image as ImageIcon,
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const API_URL = `${API_BASE_URL}/api/medicines`;

// ==========================================
// TYPESCRIPT INTERFACES
// ==========================================

interface Medicine {
  _id?: string;
  id?: string;

  name: string;
  genericName?: string;
  company?: string;

  category?: string;
  subcategory?: string;

  price?: number | string;
  mrp?: number | string;

  images?: string[];
  image?: string;

  composition?: string;
  packSize?: string;
  pack?: string;

  stock?: number | string;
  batchNumber?: string;
  expiryDate?: string | null;

  dosage?: string;
  precautions?: string;
}

interface MedicineForm {
  name: string;
  genericName: string;
  company: string;
  category: string;
  subcategory: string;
  price: string | number;
  mrp: string | number;
  images: string[];
  composition: string;
  packSize: string;
  stock: string | number;
  batchNumber: string;
  expiryDate: string;
  dosage: string;
  precautions: string;
}

interface ApiResponse {
  message?: string;
  medicines?: Medicine[];
  data?: Medicine[] | {
    medicines?: Medicine[];
  };
}

type PageName =
  | "Dashboard"
  | "Medicines"
  | "Orders"
  | "Customers"
  | "Categories"
  | "Inventory"
  | "Reports"
  | "Offers";

interface MenuItem {
  title: PageName;
  icon: React.ComponentType<{ size?: number }>;
}

type MedicineField = keyof MedicineForm;

// ==========================================
// CATEGORY DATA
// ==========================================

const CATEGORY_DATA: Record<string, string[]> = {
  "Personal Care": [
    "Baby & Mom Care",
    "Bone & Joint",
    "Hair Care",
    "Skin Care",
    "Body Care",
    "Sexual Wellness",
  ],

  "Health Conditions": [
    "Digestive Care",
    "Pain Relief",
    "Respiratory Care",
    "Stomach Care",
  ],

  "Healthcare Devices": [
    "BP Monitor",
    "Nebulizer",
    "Thermometer",
    "Supports",
  ],

  "Vitamins & Supplements": [
    "Baby Care",
    "Calcium",
    "Supplement Powder",
    "Vitamin A To Z",
  ],
};

// ==========================================
// EMPTY MEDICINE FORM
// ==========================================

const emptyMedicine: MedicineForm = {
  name: "",
  genericName: "",
  company: "",
  category: "",
  subcategory: "",
  price: "",
  mrp: "",
  images: ["", "", ""],
  composition: "",
  packSize: "",
  stock: "",
  batchNumber: "",
  expiryDate: "",
  dosage: "",
  precautions: "",
};

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function getMedicineId(medicine: Medicine): string {
  return String(medicine._id || medicine.id || "");
}

function getMedicineImages(medicine: Medicine): string[] {
  if (Array.isArray(medicine.images)) {
    return medicine.images;
  }

  if (medicine.image) {
    return [medicine.image];
  }

  return [];
}

async function readResponse(
  response: Response
): Promise<ApiResponse> {
  const responseText = await response.text();

  if (!responseText) return {};

  try {
    return JSON.parse(responseText) as ApiResponse;
  } catch {
    return {};
  }
}

function getMedicineList(
  result: ApiResponse
): Medicine[] {
  if (Array.isArray(result.medicines)) {
    return result.medicines;
  }

  if (Array.isArray(result.data)) {
    return result.data;
  }

  if (
    result.data &&
    !Array.isArray(result.data) &&
    Array.isArray(result.data.medicines)
  ) {
    return result.data.medicines;
  }

  return [];
}

// ==========================================
// ERROR HELPER
// ==========================================

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Something went wrong.";
}

