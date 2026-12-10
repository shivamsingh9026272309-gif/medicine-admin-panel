
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

import {
  Activity,
  Bell,
  Box,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Pencil,
  Pill,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Trash2,
  Users,
  X,
  Image as ImageIcon,
  AlertCircle,
} from "lucide-react";

// ==========================================
// CONFIGURATION
// ==========================================

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  "https://pharmago-backend-3.onrender.com"
).replace(/\/$/, "");

const TOKEN_KEY = "pharmago_admin_token";

// ==========================================
// CATEGORIES
// ==========================================

const categoryData: Record<string, string[]> = {
  "Personal Care": [
    "Baby & Mom Care",
    "Hair Care",
    "Skin Care",
    "Body Care",
    "Bone & Joint",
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
    "Supports",
    "Thermometer",
  ],
  "Vitamins & Supplements": [
    "Baby Care",
    "Calcium",
    "Supplement Powder",
    "Vitamin A To Z",
  ],
};

const mainCategories = Object.keys(categoryData);

// ==========================================
// TYPES
// ==========================================

interface Medicine {
  _id?: string;
  id?: string;

  name: string;
  genericName: string;
  manufacturer: string;
  company: string;
  brand?: string;

  composition: string;
  category: string;
  subcategory: string;

  mrp: number | "";
  price: number | "";
  stock: number | "";

  image: string;
  images: string[];
  packSize: string;

  batchNumber: string;
  expiryDate: string;
  dosage: string;
  precaution: string;
  precautions: string;

  prescriptionRequired: boolean;
  description: string;
  isActive?: boolean;
}

const emptyMedicine: Medicine = {
  name: "",
  genericName: "",
  manufacturer: "",
  company: "",
  brand: "",

  composition: "",
  category: "",
  subcategory: "",

  mrp: "",
  price: "",
  stock: "",

  image: "",
  images: [""],
  packSize: "",

  batchNumber: "",
  expiryDate: "",
  dosage: "",
  precaution: "",
  precautions: "",

  prescriptionRequired: false,
  description: "",
};

// ==========================================
// HELPERS
// ==========================================

function cleanToken(value: string) {
  return value
    .trim()
    .replace(/^Bearer\s+/i, "")
    .replace(/^["']|["']$/g, "");
}

function getToken() {
  return cleanToken(localStorage.getItem(TOKEN_KEY) || "");
}

function extractMedicines(data: any): Medicine[] {
  const list = Array.isArray(data)
    ? data
    : Array.isArray(data?.medicines)
    ? data.medicines
    : Array.isArray(data?.data?.medicines)
    ? data.data.medicines
    : Array.isArray(data?.data)
    ? data.data
    : [];

  return list.map((item: any) => {
    const imageList = Array.isArray(item.images)
      ? item.images
      : [];

    const image = imageList[0] || item.image || "";

    return {
      ...emptyMedicine,
      ...item,

      manufacturer:
        item.manufacturer || item.company || "",

      company:
        item.company || item.manufacturer || "",

      image,
      images: imageList.length ? imageList : image ? [image] : [],

      precaution:
        item.precaution || item.precautions || "",

      precautions:
        item.precautions || item.precaution || "",

      prescriptionRequired:
        Boolean(item.prescriptionRequired),
    };
  });
}

function extractLoginToken(data: any): string {
  const values = [
    data?.token,
    data?.accessToken,
    data?.jwt,
    data?.data?.token,
    data?.data?.accessToken,
    data?.data?.jwt,
  ];

  const found = values.find(
    (value) => typeof value === "string" && value.trim()
  );

  return found ? cleanToken(found) : "";
}

function extractLoginUser(data: any): any {
  return (
    data?.user ||
    data?.data?.user ||
    data?.admin ||
    data?.data?.admin ||
    null
  );
}

class AuthenticationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthenticationError";
  }
}

// ==========================================
// API REQUEST
// ==========================================

async function apiRequest(
  endpoint: string,
  options: RequestInit = {},
  tokenValue = ""
): Promise<any> {
  const isLogin = endpoint === "/api/auth/login";
  const token = cleanToken(tokenValue);

  if (!isLogin && (!token || token.split(".").length !== 3)) {
    throw new AuthenticationError(
      "Admin JWT Token required. Please login first."
    );
  }

  const headers = new Headers(options.headers || {});

  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      "Backend connection failed. Check internet or server."
    );
  }

  const responseText = await response.text();
  let data: any = {};

  try {
    data = responseText ? JSON.parse(responseText) : {};
  } catch {
    throw new Error(`Invalid backend response. HTTP ${response.status}`);
  }

  if (response.status === 401 || response.status === 403) {
    if (!isLogin) {
      localStorage.removeItem(TOKEN_KEY);
    }

    throw new AuthenticationError(
      data.message || data.error || "Invalid or expired JWT token."
    );
  }

  if (!response.ok || data.success === false) {
    throw new Error(
      data.message || data.error || `Request failed (${response.status})`
    );
  }

  return data;
}

// ==========================================
// STYLES
// ==========================================

const styles = `
* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: Arial, Helvetica, sans-serif;
  background: #f5f6fa;
  color: #29343b;
}
button, input, select, textarea { font: inherit; }
button { cursor: pointer; }
.admin-layout { min-height: 100vh; background: #f5f6fa; }

.sidebar {
  width: 255px;
  background: white;
  border-right: 1px solid #e5e9ee;
  position: fixed;
  inset: 0 auto 0 0;
  z-index: 100;
  display: flex;
  flex-direction: column;
  padding: 24px 16px;
  transition: transform .25s;
}
.sidebar-logo {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 5px 8px 30px;
}
.logo-icon {
  width: 45px;
  height: 45px;
  background: #07815f;
  color: white;
  border-radius: 12px;
  display: grid;
  place-items: center;
}
.sidebar-logo h2 { margin: 0; font-size: 21px; }
.sidebar-logo span { font-size: 12px; color: #8993a1; }
.menu-heading {
  font-size: 11px;
  font-weight: bold;
  color: #9ba4b1;
  padding: 0 12px;
  margin-top: 15px;
}
.sidebar-link {
  width: 100%;
  border: none;
  background: transparent;
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 13px 12px;
  border-radius: 10px;
  color: #697584;
  margin: 4px 0;
  text-align: left;
}
.sidebar-link.active {
  color: #07815f;
  background: #e8f5f0;
  font-weight: 700;
}
.link-arrow { margin-left: auto; }
.sidebar-bottom { margin-top: auto; }
.admin-profile {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 15px 8px;
  border-top: 1px solid #edf0f3;
}
.profile-avatar, .topbar-avatar {
  width: 40px;
  height: 40px;
  background: #e3f3ed;
  color: #087d5d;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-weight: bold;
}
.admin-profile small {
  display: block;
  color: #929ba8;
  margin-top: 4px;
}
.logout-btn {
  width: 100%;
  background: white;
  border: 1px solid #e3e7eb;
  color: #dc4b4b;
  border-radius: 9px;
  padding: 12px;
  display: flex;
  gap: 10px;
  align-items: center;
}
.main-content { margin-left: 255px; min-height: 100vh; }
.topbar {
  height: 88px;
  background: white;
  border-bottom: 1px solid #e9edf1;
  padding: 0 35px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: sticky;
  top: 0;
  z-index: 50;
}
.topbar-left, .topbar-actions {
  display: flex;
  align-items: center;
  gap: 16px;
}
.topbar h2 { font-size: 23px; margin: 0; }
.topbar p { font-size: 13px; color: #929ba8; margin: 5px 0 0; }
.icon-btn, .menu-toggle {
  border: 1px solid #e2e7eb;
  background: white;
  color: #53606d;
  border-radius: 10px;
  padding: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.menu-toggle { display: none; }
.content-area {
  padding: 30px 35px;
  max-width: 1450px;
  margin: auto;
}
.page-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  margin-bottom: 25px;
}
.page-heading h1 { font-size: 27px; margin: 0 0 8px; }
.page-heading p { margin: 0; color: #8b96a5; }
.primary-btn {
  background: #07815f;
  color: white;
  border: none;
  border-radius: 10px;
  padding: 13px 19px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
}
.primary-btn:hover { background: #066b50; }
.primary-btn:disabled { opacity: .6; cursor: not-allowed; }
.outline-btn {
  background: white;
  border: 1px solid #dfe5e9;
  color: #45515e;
  padding: 11px 16px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 18px;
  margin-bottom: 28px;
}
.stat-card {
  background: white;
  border: 1px solid #e5e9ee;
  border-radius: 18px;
  padding: 23px;
  min-height: 150px;
}
.stat-card span { color: #8b96a5; font-size: 14px; font-weight: 600; }
.stat-card h2 { font-size: 31px; margin: 12px 0 3px; }
.stat-card small { color: #a1a9b4; }
.stat-icon { margin-bottom: 12px; color: #07815f; }
.section-card {
  background: white;
  border: 1px solid #e5e9ee;
  border-radius: 20px;
  padding: 26px;
  margin-bottom: 24px;
  min-width: 0;
}
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 22px;
}
.section-header h3 { font-size: 23px; margin: 0 0 7px; }
.section-header p { margin: 0; color: #929ba8; }
.filter-bar { display: flex; gap: 14px; margin-bottom: 23px; }
.search-box {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 10px;
  border: 1px solid #dce2e7;
  border-radius: 11px;
  padding: 0 14px;
  color: #929ba8;
}
.search-box input {
  width: 100%;
  border: none;
  outline: none;
  padding: 14px 0;
  min-width: 0;
}
.filter-bar select {
  border: 1px solid #dce2e7;
  border-radius: 10px;
  padding: 12px;
  background: white;
  color: #46515c;
}
.table-wrap { width: 100%; overflow-x: auto; }
table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  min-width: 650px;
}
th {
  background: #f8f9fb;
  color: #8b96a5;
  font-size: 12px;
  padding: 15px;
  font-weight: 700;
}
td { padding: 15px; border-bottom: 1px solid #edf0f3; font-size: 14px; }
td small { display: block; color: #929ba8; margin-top: 5px; }
.stock-low {
  color: #df5555;
  background: #fff0f0;
  padding: 6px 10px;
  border-radius: 7px;
}
.stock-good {
  color: #07815f;
  background: #e9f6f0;
  padding: 6px 10px;
  border-radius: 7px;
}
.medicine-cell { display: flex; align-items: center; gap: 11px; }
.medicine-cell img, .medicine-placeholder {
  width: 43px;
  height: 43px;
  border-radius: 9px;
  object-fit: cover;
  background: #edf5f2;
}
.medicine-placeholder { display: grid; place-items: center; color: #07815f; }
.action-buttons { display: flex; gap: 8px; }
.edit-btn, .delete-btn {
  border: none;
  border-radius: 8px;
  padding: 9px;
  display: grid;
  place-items: center;
}
.edit-btn { background: #eaf3ff; color: #3876cb; }
.delete-btn { background: #fff0f0; color: #d94d4d; }
.empty-state { text-align: center; padding: 45px 15px; color: #929ba8; }
.empty-state h3 { color: #34404a; }
.table-footer { color: #929ba8; font-size: 13px; margin-top: 18px; }
.alert {
  padding: 13px 16px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 18px;
  font-size: 14px;
}
.alert-error { color: #bd4141; background: #fff0f0; border: 1px solid #ffdada; }
.alert-success { color: #087a58; background: #eaf8f1; border: 1px solid #ccebdd; }
.alert button { margin-left: auto; border: none; background: transparent; color: inherit; }
.category-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
.category-card h3 { margin: 12px 0 5px; }
.category-card p { color: #929ba8; font-size: 13px; }
.category-card-icon { color: #07815f; }
.subcategory-list { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 17px; }
.subcategory-list span {
  background: #edf6f2;
  color: #07815f;
  padding: 8px 10px;
  font-size: 12px;
  border-radius: 8px;
}
.form-section-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 700;
  margin: 28px 0 17px;
  color: #07815f;
}
.form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 17px; }
.form-group { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.form-group label { font-size: 13px; font-weight: 600; color: #52606c; }
.form-group input, .form-group select, .form-group textarea {
  width: 100%;
  padding: 13px;
  border: 1px solid #dce2e7;
  border-radius: 10px;
  outline: none;
  background: white;
  color: #34404a;
}
.form-group input:focus, .form-group select:focus, .form-group textarea:focus { border-color: #07815f; }
.full-width { grid-column: 1 / -1; }
.image-preview { width: 75px; height: 75px; border-radius: 9px; object-fit: cover; }
.form-actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 28px; }
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: #f5f6fa;
}
.login-card {
  width: 100%;
  max-width: 420px;
  background: white;
  padding: 35px;
  border: 1px solid #e5e9ee;
  border-radius: 20px;
  box-shadow: 0 12px 40px rgba(20, 40, 50, .06);
}
.login-logo {
  width: 58px;
  height: 58px;
  display: grid;
  place-items: center;
  border-radius: 15px;
  background: #07815f;
  color: white;
  margin-bottom: 20px;
}
.login-card h1 { margin: 0 0 9px; font-size: 27px; }
.login-card > p { color: #929ba8; margin-bottom: 25px; line-height: 1.5; }
.login-card label { display: block; font-size: 13px; font-weight: 700; margin: 16px 0 8px; }
.login-card input {
  width: 100%;
  padding: 14px;
  border: 1px solid #dce2e7;
  border-radius: 10px;
  outline: none;
}
.login-card input:focus { border-color: #07815f; }
.login-btn { width: 100%; margin-top: 23px; padding: 15px; }
.login-card > small { display: block; text-align: center; color: #9aa3af; margin-top: 22px; }
.mobile-close { display: none; }

@media (max-width: 1050px) {
  .stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 700px) {
  .sidebar {
    transform: translateX(-100%);
    width: 270px;
    box-shadow: 10px 0 35px rgba(0,0,0,.08);
  }
  .sidebar.sidebar-open { transform: translateX(0); }
  .mobile-close {
    display: grid;
    margin-left: auto;
    border: none;
    background: transparent;
    color: #64717d;
  }
  .main-content { margin-left: 0; }
  .topbar { height: 76px; padding: 0 17px; }
  .menu-toggle { display: inline-flex; }
  .topbar h2 { font-size: 20px; }
  .topbar p { font-size: 11px; }
  .topbar-actions { gap: 6px; }
  .topbar-avatar { width: 34px; height: 34px; }
  .content-area { padding: 23px 16px; }
  .page-heading { align-items: flex-start; flex-direction: column; }
  .page-heading h1 { font-size: 25px; }
  .page-heading .primary-btn { width: 100%; }
  .stats-grid { gap: 13px; }
  .stat-card { min-height: 145px; padding: 17px; border-radius: 17px; }
  .stat-card h2 { font-size: 29px; }
  .stat-card span { font-size: 13px; }
  .section-card { padding: 20px 17px; border-radius: 19px; }
  .section-header { align-items: flex-start; }
  .section-header h3 { font-size: 21px; }
  .filter-bar { flex-direction: column; }
  .filter-bar select { width: 100%; }
  .category-grid, .form-grid { grid-template-columns: 1fr; }
  .full-width { grid-column: auto; }
  .form-actions { flex-direction: column-reverse; }
  .form-actions button { width: 100%; }
  .login-card { padding: 27px 22px; }
}
@media (max-width: 360px) {
  .stats-grid { grid-template-columns: 1fr; }
}
`;

// ==========================================
// MAIN APP
// ==========================================

export default function App() {
  const [token, setToken] = useState("");
  const [authChecking, setAuthChecking] = useState(true);

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [activePage, setActivePage] = useState("Dashboard");
  const [searchText, setSearchText] = useState("");
  const [filterCategory, setFilterCategory] = useState("All Categories");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [form, setForm] = useState<Medicine>({
    ...emptyMedicine,
    images: [""],
  });

  // ==========================================
  // ERROR HANDLER
  // ==========================================

  const handleRequestError = (err: unknown) => {
    if (err instanceof AuthenticationError) {
      localStorage.removeItem(TOKEN_KEY);
      setToken("");
      setMedicines([]);
      setShowForm(false);
      setError(`${err.message} Please login again.`);
      return;
    }

    setError(
      err instanceof Error ? err.message : "Something went wrong."
    );
  };

  // ==========================================
  // LOAD MEDICINES
  // ==========================================

  const loadMedicines = async (authToken?: string) => {
    const currentToken = cleanToken(authToken || getToken());

    if (!currentToken) {
      handleRequestError(
        new AuthenticationError("Admin JWT Token required.")
      );
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data = await apiRequest(
        "/api/medicines",
        { method: "GET" },
        currentToken
      );

      setMedicines(extractMedicines(data));
    } catch (err) {
      handleRequestError(err);
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // RESTORE SESSION
  // ==========================================

  useEffect(() => {
    let active = true;

    const checkSession = async () => {
      const savedToken = getToken();

      if (!savedToken) {
        if (active) setAuthChecking(false);
        return;
      }

      try {
        const data = await apiRequest(
          "/api/medicines",
          { method: "GET" },
          savedToken
        );

        if (!active) return;

        setToken(savedToken);
        setMedicines(extractMedicines(data));
      } catch (err) {
        if (!active) return;

        localStorage.removeItem(TOKEN_KEY);
        setToken("");
        setMedicines([]);

        setError(
          err instanceof Error
            ? err.message
            : "Session expired. Please login again."
        );
      } finally {
        if (active) setAuthChecking(false);
      }
    };

    void checkSession();

    return () => {
      active = false;
    };
  }, []);

  // ==========================================
  // LOGIN
  // ==========================================

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      setLoading(true);
      setError("");
      setSuccess("");

      if (!phone.trim() || !password) {
        throw new Error("Enter mobile number and password.");
      }

      const data = await apiRequest(
        "/api/auth/login",
        {
          method: "POST",
          body: JSON.stringify({
            phone: phone.trim(),
            password,
          }),
        }
      );

      const receivedToken = extractLoginToken(data);
      const user = extractLoginUser(data);

      if (!receivedToken) {
        throw new Error(
          "JWT token not found in login response. Check backend."
        );
      }

      if (!user || user.role !== "admin") {
        throw new AuthenticationError(
          "Admin role verification failed."
        );
      }

      if (receivedToken.split(".").length !== 3) {
        throw new Error("Invalid JWT token received.");
      }

      localStorage.setItem(TOKEN_KEY, receivedToken);

      const medicineData = await apiRequest(
        "/api/medicines",
        { method: "GET" },
        receivedToken
      );

      setToken(receivedToken);
      setMedicines(extractMedicines(medicineData));

      setPhone("");
      setPassword("");
      setError("");
      setSuccess("Admin login successful!");
    } catch (err) {
      localStorage.removeItem(TOKEN_KEY);
      setToken("");
      setMedicines([]);

      setError(
        err instanceof Error ? err.message : "Login failed."
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // LOGOUT
  // ==========================================

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);

    setToken("");
    setMedicines([]);
    setShowForm(false);
    setActivePage("Dashboard");
    setError("");
    setSuccess("");
    setPhone("");
    setPassword("");
  };

  // ==========================================
  // FORM HELPERS
  // ==========================================

  const updateField = (
    field: keyof Medicine,
    value: string | number | boolean | string[]
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleCategoryChange = (category: string) => {
    setForm((previous) => ({
      ...previous,
      category,
      subcategory: "",
    }));
  };

  const handleImageChange = (value: string) => {
    setForm((previous) => ({
      ...previous,
      image: value,
      images: value ? [value] : [],
    }));
  };

  // ==========================================
  // ADD MEDICINE
  // ==========================================

  const openAddForm = () => {
    if (!getToken()) {
      handleRequestError(
        new AuthenticationError("Admin JWT Token required.")
      );
      return;
    }

    setForm({
      ...emptyMedicine,
      mrp: "",
      price: "",
      stock: "",
      images: [""],
    });

    setEditingId(null);
    setShowForm(true);
    setActivePage("Medicines");
    setError("");
    setSuccess("");
  };

  // ==========================================
  // EDIT MEDICINE
  // ==========================================

  const openEditForm = (medicine: Medicine) => {
    const id = medicine._id || medicine.id;

    if (!id) {
      setError("Medicine ID not found.");
      return;
    }

    const image =
      medicine.images?.[0] ||
      medicine.image ||
      "";

    const manufacturer =
      medicine.manufacturer ||
      medicine.company ||
      "";

    const precaution =
      medicine.precaution ||
      medicine.precautions ||
      "";

    setForm({
      ...emptyMedicine,
      ...medicine,

      manufacturer,
      company: manufacturer,

      mrp: medicine.mrp ?? "",
      price: medicine.price ?? "",
      stock: medicine.stock ?? "",

      image,
      images: image ? [image] : [""],

      precaution,
      precautions: precaution,

      prescriptionRequired: Boolean(
        medicine.prescriptionRequired
      ),

      expiryDate: medicine.expiryDate
        ? String(medicine.expiryDate).slice(0, 10)
        : "",
    });

    setEditingId(id);
    setShowForm(true);
    setActivePage("Medicines");
    setError("");
    setSuccess("");
  };

  // ==========================================
  // SAVE MEDICINE
  // ==========================================

  const handleSaveMedicine = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const currentToken = getToken();

      if (!currentToken) {
        throw new AuthenticationError("Please login again.");
      }

      if (!form.name.trim()) {
        throw new Error("Medicine name is required.");
      }

      if (!form.category || !form.subcategory) {
        throw new Error("Select category and subcategory.");
      }

      if (!categoryData[form.category]?.includes(form.subcategory)) {
        throw new Error("Invalid subcategory.");
      }

      // Blank values ko zero mein convert nahi karna.
      if (form.price === "" || form.mrp === "" || form.stock === "") {
        throw new Error(
          "Please enter MRP, Selling Price and Stock."
        );
      }

      const price = Number(form.price);
      const mrp = Number(form.mrp);
      const stock = Number(form.stock);

      if (
        !Number.isFinite(price) ||
        !Number.isFinite(mrp) ||
        !Number.isFinite(stock) ||
        price < 0 ||
        mrp < 0 ||
        stock < 0
      ) {
        throw new Error("Please enter valid price, MRP and stock.");
      }

      if (price > mrp) {
        throw new Error(
          "Selling Price cannot be greater than MRP."
        );
      }

      const manufacturer = form.manufacturer.trim();
      const precaution = form.precaution.trim();
      const image = form.image.trim();

      const payload = {
        ...form,

        name: form.name.trim(),
        genericName: form.genericName.trim(),

        manufacturer,
        company: manufacturer,

        composition: form.composition.trim(),

        category: form.category,
        subcategory: form.subcategory,

        mrp,
        price,
        stock,

        image,
        images: image ? [image] : [],

        packSize: form.packSize.trim(),
        batchNumber: form.batchNumber.trim(),
        dosage: form.dosage.trim(),

        precaution,
        precautions: precaution,

        prescriptionRequired: Boolean(
          form.prescriptionRequired
        ),

        description: form.description.trim(),
      };

      const endpoint = editingId
        ? `/api/medicines/${editingId}`
        : "/api/medicines";

      await apiRequest(
        endpoint,
        {
          method: editingId ? "PUT" : "POST",
          body: JSON.stringify(payload),
        },
        currentToken
      );

      setSuccess(
        editingId
          ? "Medicine updated successfully!"
          : "Medicine added successfully!"
      );

      setShowForm(false);
      setEditingId(null);
      setForm(emptyMedicine);

      await loadMedicines(currentToken);
    } catch (err) {
      handleRequestError(err);
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // DELETE MEDICINE
  // ==========================================

  const handleDeleteMedicine = async (medicine: Medicine) => {
    const id = medicine._id || medicine.id;

    if (!id) {
      setError("Medicine ID not found.");
      return;
    }

    if (!window.confirm(`Delete "${medicine.name}"?`)) {
      return;
    }

    const currentToken = getToken();

    try {
      setError("");
      setSuccess("");

      await apiRequest(
        `/api/medicines/${id}`,
        { method: "DELETE" },
        currentToken
      );

      setSuccess("Medicine deleted successfully!");
      await loadMedicines(currentToken);
    } catch (err) {
      handleRequestError(err);
    }
  };

  // ==========================================
  // SEARCH AND FILTER
  // ==========================================

  const filteredMedicines = useMemo(() => {
    return medicines.filter((medicine) => {
      const search = searchText.toLowerCase();

      const matchesSearch = [
        medicine.name,
        medicine.genericName,
        medicine.manufacturer,
        medicine.company,
        medicine.category,
        medicine.subcategory,
        medicine.composition,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search);

      const matchesCategory =
        filterCategory === "All Categories" ||
        medicine.category === filterCategory;

      return matchesSearch && matchesCategory;
    });
  }, [medicines, searchText, filterCategory]);

  // ==========================================
  // DASHBOARD STATISTICS
  // ==========================================

  const totalMedicines = medicines.length;

  const activeMedicines = medicines.filter(
    (medicine) => medicine.isActive !== false
  ).length;

  const totalStock = medicines.reduce(
    (total, medicine) => total + Number(medicine.stock || 0),
    0
  );

  const totalCategories = new Set(
    medicines.map((medicine) => medicine.category).filter(Boolean)
  ).size;

  const totalValue = medicines.reduce(
    (total, medicine) =>
      total +
      Number(medicine.price || 0) *
        Number(medicine.stock || 0),
    0
  );

  // ==========================================
  // AUTH CHECKING
  // ==========================================

  if (authChecking) {
    return (
      <>
        <style>{styles}</style>
        <div className="login-page">
          <div className="login-card">
            <h2>PharmaGo Admin</h2>
            <p>Verifying admin access...</p>
          </div>
        </div>
      </>
    );
  }

  // ==========================================
  // LOGIN PAGE
  // ==========================================

  if (!token) {
    return (
      <>
        <style>{styles}</style>

        <div className="login-page">
          <div className="login-card">
            <div className="login-logo">
              <Pill size={32} />
            </div>

            <h1>PharmaGo Admin</h1>

            <p>Login to manage your pharmacy inventory.</p>

            {error && (
              <div className="alert alert-error">
                <AlertCircle size={18} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleLogin}>
              <label>Mobile Number</label>

              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter admin mobile number"
                autoComplete="username"
                required
              />

              <label>Password</label>

              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                autoComplete="current-password"
                required
              />

              <button
                type="submit"
                className="primary-btn login-btn"
                disabled={loading}
              >
                {loading ? "Please wait..." : "Login"}
              </button>
            </form>

            <small>PharmaGo Pharmacy Management System</small>
          </div>
        </div>
      </>
    );
  }

  // ==========================================
  // SIDEBAR MENU
  // ==========================================

  const menuItems = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Medicines", icon: Pill },
    { name: "Categories", icon: Box },
    { name: "Orders", icon: ClipboardList },
    { name: "Customers", icon: Users },
    { name: "Analytics", icon: Activity },
    { name: "Settings", icon: Settings },
  ];

  // ==========================================
  // MAIN ADMIN PANEL
  // ==========================================

  return (
    <>
      <style>{styles}</style>

      <div className="admin-layout">
        <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
          <div className="sidebar-logo">
            <div className="logo-icon">
              <Pill size={25} />
            </div>

            <div>
              <h2>PharmaGo</h2>
              <span>Admin Panel</span>
            </div>

            <button
              className="mobile-close"
              onClick={() => setSidebarOpen(false)}
            >
              <X size={20} />
            </button>
          </div>

          <div className="sidebar-menu">
            <p className="menu-heading">MENU</p>

            {menuItems.map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.name}
                  className={`sidebar-link ${
                    activePage === item.name ? "active" : ""
                  }`}
                  onClick={() => {
                    setActivePage(item.name);
                    setShowForm(false);
                    setSidebarOpen(false);
                  }}
                >
                  <Icon size={19} />
                  <span>{item.name}</span>
                  <ChevronRight size={15} className="link-arrow" />
                </button>
              );
            })}
          </div>

          <div className="sidebar-bottom">
            <div className="admin-profile">
              <div className="profile-avatar">A</div>

              <div>
                <strong>PharmaGo Admin</strong>
                <small>Administrator</small>
              </div>
            </div>

            <button className="logout-btn" onClick={handleLogout}>
              <LogOut size={18} />
              Logout
            </button>
          </div>
        </aside>

        <main className="main-content">
          <header className="topbar">
            <div className="topbar-left">
              <button
                className="menu-toggle"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu size={23} />
              </button>

              <div>
                <h2>{activePage}</h2>
                <p>Manage your PharmaGo pharmacy</p>
              </div>
            </div>

            <div className="topbar-actions">
              <button
                className="icon-btn"
                onClick={() => loadMedicines()}
                title="Refresh"
              >
                <RefreshCw size={19} />
              </button>

              <button className="icon-btn" title="Notifications">
                <Bell size={19} />
              </button>

              <div className="topbar-avatar">A</div>
            </div>
          </header>

          <div className="content-area">
            {error && (
              <div className="alert alert-error">
                <AlertCircle size={18} />
                <span>{error}</span>
                <button onClick={() => setError("")}>
                  <X size={17} />
                </button>
              </div>
            )}

            {success && (
              <div className="alert alert-success">
                <span>✓</span>
                <span>{success}</span>
                <button onClick={() => setSuccess("")}>
                  <X size={17} />
                </button>
              </div>
            )}

            {/* DASHBOARD */}

            {activePage === "Dashboard" && (
              <>
                <div className="page-heading">
                  <div>
                    <h1>Dashboard</h1>
                    <p>Manage your PharmaGo pharmacy</p>
                  </div>
                </div>

                <div className="stats-grid">
                  <div className="stat-card">
                    <div className="stat-icon"><Pill size={25} /></div>
                    <span>Total Medicines</span>
                    <h2>{totalMedicines}</h2>
                    <small>Available products</small>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon"><Activity size={25} /></div>
                    <span>Active Medicines</span>
                    <h2>{activeMedicines}</h2>
                    <small>Active products</small>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon"><Package size={25} /></div>
                    <span>Total Stock</span>
                    <h2>{totalStock}</h2>
                    <small>Units in inventory</small>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon"><Box size={25} /></div>
                    <span>Categories</span>
                    <h2>{totalCategories}</h2>
                    <small>Medicine categories</small>
                  </div>
                </div>

                <div className="section-card">
                  <div className="section-header">
                    <div>
                      <h3>Medicine Inventory</h3>
                      <p>View and manage all medicines</p>
                    </div>
                  </div>

                  <div className="filter-bar">
                    <button
                      className="outline-btn"
                      onClick={() => loadMedicines()}
                    >
                      <RefreshCw size={18} />
                      Refresh
                    </button>

                    <button className="primary-btn" onClick={openAddForm}>
                      <Plus size={19} />
                      Add Medicine
                    </button>
                  </div>

                  <div className="search-box">
                    <Search size={19} />
                    <input
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      placeholder="Search medicine, manufacturer..."
                    />
                  </div>

                  <div style={{ marginTop: 22 }}>
                    {loading ? (
                      <div className="empty-state">Loading medicines...</div>
                    ) : medicines.length === 0 ? (
                      <div className="empty-state">
                        <Package size={35} />
                        <h3>No medicines found</h3>
                        <p>Add your first medicine.</p>
                        <button className="primary-btn" onClick={openAddForm}>
                          <Plus size={18} />
                          Add Medicine
                        </button>
                      </div>
                    ) : (
                      <div className="table-wrap">
                        <table>
                          <thead>
                            <tr>
                              <th>Medicine</th>
                              <th>Category</th>
                              <th>Price</th>
                              <th>Stock</th>
                              <th>Actions</th>
                            </tr>
                          </thead>

                          <tbody>
                            {filteredMedicines.slice(0, 10).map((medicine, index) => (
                              <tr key={medicine._id || medicine.id || index}>
                                <td>
                                  <strong>{medicine.name}</strong>
                                  <small>{medicine.manufacturer}</small>
                                </td>

                                <td>
                                  {medicine.category}
                                  <small>{medicine.subcategory}</small>
                                </td>

                                <td>₹{medicine.price}</td>

                                <td>
                                  <span className={Number(medicine.stock) < 10 ? "stock-low" : "stock-good"}>
                                    {medicine.stock}
                                  </span>
                                </td>

                                <td>
                                  <div className="action-buttons">
                                    <button className="edit-btn" onClick={() => openEditForm(medicine)}>
                                      <Pencil size={16} />
                                    </button>

                                    <button className="delete-btn" onClick={() => handleDeleteMedicine(medicine)}>
                                      <Trash2 size={16} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div className="table-footer">
                    Inventory value: ₹{totalValue.toLocaleString("en-IN")}
                  </div>
                </div>
              </>
            )}

            {/* MEDICINES PAGE */}

            {activePage === "Medicines" && (
              <>
                <div className="page-heading">
                  <div>
                    <h1>Medicine Inventory</h1>
                    <p>View and manage all medicines</p>
                  </div>

                  {!showForm && (
                    <button className="primary-btn" onClick={openAddForm}>
                      <Plus size={18} />
                      Add Medicine
                    </button>
                  )}
                </div>

                {showForm ? (
                  <div className="section-card">
                    <div className="section-header">
                      <div>
                        <h3>{editingId ? "Edit Medicine" : "Add New Medicine"}</h3>
                        <p>Enter medicine details below.</p>
                      </div>

                      <button
                        className="icon-btn"
                        onClick={() => {
                          setShowForm(false);
                          setEditingId(null);
                        }}
                      >
                        <X size={20} />
                      </button>
                    </div>

                    <form onSubmit={handleSaveMedicine}>
                      {/* BASIC INFORMATION */}

                      <div className="form-section-title">
                        <Pill size={18} />
                        Basic Information
                      </div>

                      <div className="form-grid">
                        <div className="form-group">
                          <label>Medicine Name *</label>
                          <input
                            value={form.name}
                            onChange={(e) => updateField("name", e.target.value)}
                            placeholder="Enter medicine name"
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label>Generic Name</label>
                          <input
                            value={form.genericName}
                            onChange={(e) => updateField("genericName", e.target.value)}
                            placeholder="Enter generic name"
                          />
                        </div>

                        <div className="form-group">
                          <label>Manufacturer</label>
                          <input
                            value={form.manufacturer}
                            onChange={(e) => {
                              updateField("manufacturer", e.target.value);
                              updateField("company", e.target.value);
                            }}
                            placeholder="Enter manufacturer / company"
                          />
                        </div>

                        <div className="form-group">
                          <label>Composition</label>
                          <input
                            value={form.composition}
                            onChange={(e) => updateField("composition", e.target.value)}
                            placeholder="Enter composition"
                          />
                        </div>
                      </div>

                      {/* CATEGORY */}

                      <div className="form-section-title">
                        <Box size={18} />
                        Category Selection
                      </div>

                      <div className="form-grid">
                        <div className="form-group">
                          <label>Main Category *</label>
                          <select
                            value={form.category}
                            onChange={(e) => handleCategoryChange(e.target.value)}
                            required
                          >
                            <option value="">Select Main Category</option>
                            {mainCategories.map((category) => (
                              <option key={category} value={category}>
                                {category}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="form-group">
                          <label>Subcategory *</label>
                          <select
                            value={form.subcategory}
                            onChange={(e) => updateField("subcategory", e.target.value)}
                            disabled={!form.category}
                            required
                          >
                            <option value="">Select Subcategory</option>
                            {(categoryData[form.category] || []).map((subcategory) => (
                              <option key={subcategory} value={subcategory}>
                                {subcategory}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* PRICE AND STOCK */}

                      <div className="form-section-title">
                        <Activity size={18} />
                        Price and Stock
                      </div>

                      <div className="form-grid">
                        <div className="form-group">
                          <label>MRP (₹) *</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={form.mrp}
                            onChange={(e) =>
                              updateField(
                                "mrp",
                                e.target.value === "" ? "" : Number(e.target.value)
                              )
                            }
                            placeholder="Enter MRP"
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label>Selling Price (₹) *</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={form.price}
                            onChange={(e) =>
                              updateField(
                                "price",
                                e.target.value === "" ? "" : Number(e.target.value)
                              )
                            }
                            placeholder="Enter selling price"
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label>Stock Quantity *</label>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={form.stock}
                            onChange={(e) =>
                              updateField(
                                "stock",
                                e.target.value === "" ? "" : Number(e.target.value)
                              )
                            }
                            placeholder="Enter stock quantity"
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label>Pack Size</label>
                          <input
                            value={form.packSize}
                            onChange={(e) => updateField("packSize", e.target.value)}
                            placeholder="Example: 10 Tablets"
                          />
                        </div>
                      </div>

                      {/* IMAGE */}

                      <div className="form-section-title">
                        <ImageIcon size={18} />
                        Medicine Image
                      </div>

                      <div className="form-grid">
                        <div className="form-group full-width">
                          <label>Image URL</label>
                          <input
                            type="url"
                            value={form.image}
                            onChange={(e) => handleImageChange(e.target.value)}
                            placeholder="https://example.com/medicine-image.jpg"
                          />

                          {form.image && (
                            <img
                              src={form.image}
                              alt="Medicine preview"
                              className="image-preview"
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                              }}
                            />
                          )}
                        </div>
                      </div>

                      {/* BATCH AND DOSAGE */}

                      <div className="form-section-title">
                        <ClipboardList size={18} />
                        Batch and Medicine Details
                      </div>

                      <div className="form-grid">
                        <div className="form-group">
                          <label>Batch Number</label>
                          <input
                            value={form.batchNumber}
                            onChange={(e) => updateField("batchNumber", e.target.value)}
                            placeholder="Enter batch number"
                          />
                        </div>

                        <div className="form-group">
                          <label>Dosage</label>
                          <input
                            value={form.dosage}
                            onChange={(e) => updateField("dosage", e.target.value)}
                            placeholder="Enter dosage"
                          />
                        </div>

                        <div className="form-group">
                          <label>Expiry Date</label>
                          <input
                            type="date"
                            value={form.expiryDate}
                            onChange={(e) => updateField("expiryDate", e.target.value)}
                          />
                        </div>
                      </div>

                      {/* ADDITIONAL INFORMATION */}

                      <div className="form-section-title">
                        <ClipboardList size={18} />
                        Additional Information
                      </div>

                      <div className="form-grid">
                        <div className="form-group">
                          <label>Prescription Required *</label>
                          <select
                            value={form.prescriptionRequired ? "yes" : "no"}
                            onChange={(e) =>
                              updateField(
                                "prescriptionRequired",
                                e.target.value === "yes"
                              )
                            }
                          >
                            <option value="no">No</option>
                            <option value="yes">Yes</option>
                          </select>
                        </div>

                        <div className="form-group full-width">
                          <label>Precaution</label>
                          <textarea
                            rows={3}
                            value={form.precaution}
                            onChange={(e) => {
                              updateField("precaution", e.target.value);
                              updateField("precautions", e.target.value);
                            }}
                            placeholder="Enter medicine precautions"
                          />
                        </div>

                        <div className="form-group full-width">
                          <label>Description</label>
                          <textarea
                            rows={3}
                            value={form.description}
                            onChange={(e) => updateField("description", e.target.value)}
                            placeholder="Enter medicine description"
                          />
                        </div>
                      </div>

                      <div className="form-actions">
                        <button
                          type="button"
                          className="outline-btn"
                          onClick={() => {
                            setShowForm(false);
                            setEditingId(null);
                          }}
                        >
                          Cancel
                        </button>

                        <button
                          type="submit"
                          className="primary-btn"
                          disabled={saving}
                        >
                          {saving
                            ? "Saving..."
                            : editingId
                            ? "Update Medicine"
                            : "Save Medicine"}
                        </button>
                      </div>
                    </form>
                  </div>
                ) : (
                  <div className="section-card">
                    <div className="filter-bar">
                      <div className="search-box">
                        <Search size={19} />
                        <input
                          value={searchText}
                          onChange={(e) => setSearchText(e.target.value)}
                          placeholder="Search medicine, manufacturer..."
                        />
                      </div>

                      <select
                        value={filterCategory}
                        onChange={(e) => setFilterCategory(e.target.value)}
                      >
                        <option>All Categories</option>
                        {mainCategories.map((category) => (
                          <option key={category}>{category}</option>
                        ))}
                      </select>
                    </div>

                    {loading ? (
                      <div className="empty-state">Loading medicines...</div>
                    ) : filteredMedicines.length === 0 ? (
                      <div className="empty-state">
                        <Package size={35} />
                        <h3>No medicines found</h3>
                        <p>Try another search or add a medicine.</p>
                      </div>
                    ) : (
                      <div className="table-wrap">
                        <table>
                          <thead>
                            <tr>
                              <th>Medicine</th>
                              <th>Category</th>
                              <th>MRP</th>
                              <th>Selling Price</th>
                              <th>Stock</th>
                              <th>Prescription</th>
                              <th>Actions</th>
                            </tr>
                          </thead>

                          <tbody>
                            {filteredMedicines.map((medicine, index) => (
                              <tr key={medicine._id || medicine.id || index}>
                                <td>
                                  <div className="medicine-cell">
                                    {medicine.image || medicine.images?.[0] ? (
                                      <img
                                        src={medicine.image || medicine.images[0]}
                                        alt={medicine.name}
                                      />
                                    ) : (
                                      <div className="medicine-placeholder">
                                        <Pill size={20} />
                                      </div>
                                    )}

                                    <div>
                                      <strong>{medicine.name}</strong>
                                      <small>{medicine.manufacturer}</small>
                                    </div>
                                  </div>
                                </td>

                                <td>
                                  <strong>{medicine.category}</strong>
                                  <small>{medicine.subcategory}</small>
                                </td>

                                <td>₹{medicine.mrp}</td>
                                <td>₹{medicine.price}</td>

                                <td>
                                  <span className={Number(medicine.stock) < 10 ? "stock-low" : "stock-good"}>
                                    {medicine.stock}
                                  </span>
                                </td>

                                <td>
                                  {medicine.prescriptionRequired ? "Yes" : "No"}
                                </td>

                                <td>
                                  <div className="action-buttons">
                                    <button
                                      className="edit-btn"
                                      title="Edit"
                                      onClick={() => openEditForm(medicine)}
                                    >
                                      <Pencil size={17} />
                                    </button>

                                    <button
                                      className="delete-btn"
                                      title="Delete"
                                      onClick={() => handleDeleteMedicine(medicine)}
                                    >
                                      <Trash2 size={17} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    <div className="table-footer">
                      Showing {filteredMedicines.length} of {medicines.length} medicines
                    </div>
                  </div>
                )}
              </>
            )}

            {/* CATEGORIES */}

            {activePage === "Categories" && (
              <>
                <div className="page-heading">
                  <div>
                    <h1>Categories</h1>
                    <p>Available categories and subcategories</p>
                  </div>
                </div>

                <div className="category-grid">
                  {Object.entries(categoryData).map(([category, subcategories]) => (
                    <div className="section-card category-card" key={category}>
                      <div className="category-card-icon">
                        <Box size={24} />
                      </div>

                      <h3>{category}</h3>
                      <p>{subcategories.length} Subcategories</p>

                      <div className="subcategory-list">
                        {subcategories.map((subcategory) => (
                          <span key={subcategory}>{subcategory}</span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* OTHER PAGES */}

            {["Orders", "Customers", "Analytics", "Settings"].includes(activePage) && (
              <div className="section-card empty-state">
                <Settings size={35} />
                <h3>{activePage}</h3>
                <p>This section is not connected to the backend yet.</p>
              </div>
            )}
          </div>
        </main>
      </div>
    </>
  );
}

