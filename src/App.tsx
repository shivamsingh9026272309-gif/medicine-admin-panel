
import React, { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  Activity, Bell, Box, ChartNoAxesCombined, ChevronRight,
  ClipboardList, LayoutDashboard, LogOut, Menu, Package,
  Pencil, Pill, Plus, RefreshCw, Search, Settings, Trash2,
  Users, X, AlertCircle, CheckCircle2, TrendingUp,
  Image as ImageIcon, CalendarDays
} from "lucide-react";

// ========================================
// API CONFIG
// ========================================

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  "https://pharmago-backend-3.onrender.com"
).replace(/\/$/, "");

const TOKEN_KEY = "pharmago_admin_token";

// ========================================
// CATEGORIES
// ========================================

const categoryData: Record<string, string[]> = {
  "Personal Care": [
    "Baby & Mom Care", "Hair Care", "Skin Care",
    "Body Care", "Bone & Joint", "Sexual Wellness"
  ],
  "Health Conditions": [
    "Digestive Care", "Pain Relief",
    "Respiratory Care", "Stomach Care"
  ],
  "Healthcare Devices": [
    "BP Monitor", "Nebulizer", "Supports", "Thermometer"
  ],
  "Vitamins & Supplements": [
    "Baby Care", "Calcium", "Supplement Powder", "Vitamin A To Z"
  ]
};

const mainCategories = Object.keys(categoryData);

// ========================================
// TYPES
// ========================================

interface Medicine {
  _id?: string;
  id?: string;
  name: string;
  genericName: string;
  brand: string;
  company: string;
  category: string;
  subcategory: string;
  price: number;
  mrp: number;
  images: string[];
  composition: string;
  packSize: string;
  stock: number;
  batchNumber: string;
  expiryDate: string;
  dosage: string;
  precautions: string;
  description: string;
  isActive?: boolean;
  status?: string;
}

const emptyMedicine: Medicine = {
  name: "",
  genericName: "",
  brand: "",
  company: "",
  category: "",
  subcategory: "",
  price: 0,
  mrp: 0,
  images: ["", "", ""],
  composition: "",
  packSize: "",
  stock: 0,
  batchNumber: "",
  expiryDate: "",
  dosage: "",
  precautions: "",
  description: ""
};

// ========================================
// HELPERS
// ========================================

function cleanToken(value: string) {
  return value.trim()
    .replace(/^Bearer\s+/i, "")
    .replace(/^["']|["']$/g, "");
}

function getCleanToken() {
  return cleanToken(localStorage.getItem(TOKEN_KEY) || "");
}

function extractToken(data: any) {
  const possible = [
    data?.token,
    data?.accessToken,
    data?.jwt,
    data?.data?.token,
    data?.data?.accessToken,
    data?.data?.jwt
  ];

  const found = possible.find(
    (v) => typeof v === "string" && v.trim()
  );

  return found ? cleanToken(found) : "";
}

function extractMedicines(data: any): Medicine[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.medicines)) return data.medicines;
  if (Array.isArray(data?.data?.medicines)) return data.data.medicines;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

class AuthenticationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthenticationError";
  }
}

async function apiRequest(
  endpoint: string,
  options: RequestInit = {},
  tokenValue = ""
): Promise<any> {
  const isLogin = endpoint === "/api/auth/login";
  const token = cleanToken(tokenValue);

  if (!isLogin && (!token || token.split(".").length !== 3)) {
    throw new AuthenticationError("Please login with your admin account.");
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
      headers
    });
  } catch {
    throw new Error("Backend connection failed. Please check your internet.");
  }

  const responseText = await response.text();
  let data: any = {};

  try {
    data = responseText ? JSON.parse(responseText) : {};
  } catch {
    throw new Error(`Invalid backend response. HTTP ${response.status}`);
  }

  if (response.status === 401 || response.status === 403) {
    if (!isLogin) localStorage.removeItem(TOKEN_KEY);

    throw new AuthenticationError(
      data.message || data.error || "Invalid or expired admin token."
    );
  }

  if (!response.ok || data.success === false) {
    throw new Error(
      data.message || data.error || `Request failed (${response.status})`
    );
  }

  return data;
}

// ========================================
// STYLES
// ========================================

const styles = `
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: Inter, -apple-system, BlinkMacSystemFont,
    "Segoe UI", sans-serif;
  background: #f4f6fa;
  color: #29343a;
}

button, input, select, textarea {
  font: inherit;
}

button {
  cursor: pointer;
}

.app-shell {
  min-height: 100vh;
  background: #f4f6fa;
}

.main-content {
  min-height: 100vh;
  padding: 35px 42px;
  max-width: 1600px;
  margin: auto;
}

.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  gap: 15px;
}

.topbar-left {
  display: flex;
  align-items: center;
  gap: 20px;
}

.menu-toggle {
  width: 54px;
  height: 54px;
  background: white;
  border: 1px solid #dfe4e8;
  border-radius: 14px;
  color: #52616b;
  display: grid;
  place-items: center;
}

.topbar h1 {
  margin: 0;
  font-size: 32px;
  font-weight: 750;
  letter-spacing: -.8px;
}

.topbar p {
  margin: 7px 0 0;
  color: #8995a5;
  font-size: 15px;
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.icon-btn {
  width: 43px;
  height: 43px;
  border: 1px solid #e0e5e9;
  border-radius: 12px;
  background: white;
  color: #667581;
  display: grid;
  place-items: center;
}

.admin-info {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0 0 28px;
}

.admin-avatar {
  width: 46px;
  height: 46px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: #e5f4ef;
  color: #078263;
  font-weight: 800;
  font-size: 19px;
}

.admin-info strong {
  display: block;
  font-size: 15px;
}

.admin-info small {
  display: block;
  color: #8995a5;
  margin-top: 4px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 18px;
  margin-bottom: 28px;
}

.stat-card {
  background: white;
  border: 1px solid #e3e7eb;
  border-radius: 21px;
  padding: 25px;
  min-height: 160px;
}

.stat-card span {
  color: #8995a5;
  font-size: 14px;
  font-weight: 600;
}

.stat-card h2 {
  margin: 16px 0 8px;
  font-size: 33px;
  font-weight: 800;
  color: #29343a;
}

.stat-icon {
  color: #078365;
  margin-top: 2px;
}

.section-card {
  background: white;
  border: 1px solid #e3e7eb;
  border-radius: 22px;
  padding: 28px;
  margin-bottom: 25px;
  min-width: 0;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  margin-bottom: 24px;
}

.section-header h2,
.section-header h3 {
  margin: 0;
  font-size: 23px;
  font-weight: 750;
}

.section-header p {
  margin: 8px 0 0;
  color: #8995a5;
  font-size: 15px;
}

.primary-btn {
  background: #078365;
  color: white;
  border: 0;
  border-radius: 13px;
  padding: 14px 21px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  font-weight: 700;
  transition: .2s;
}

.primary-btn:hover {
  background: #066b53;
}

.primary-btn:disabled {
  opacity: .6;
  cursor: not-allowed;
}

.outline-btn {
  background: white;
  color: #394550;
  border: 1px solid #dce2e6;
  border-radius: 13px;
  padding: 13px 18px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  font-weight: 650;
}

.inventory-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin: 25px 0;
}

.search-box {
  flex: 1;
  min-width: 200px;
  height: 53px;
  border: 1px solid #dce2e6;
  border-radius: 13px;
  background: white;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 15px;
  color: #8b97a3;
}

.search-box input {
  width: 100%;
  border: 0;
  outline: none;
  background: transparent;
  color: #29343a;
  min-width: 0;
}

.filter-select {
  min-width: 170px;
  height: 53px;
  padding: 0 13px;
  border: 1px solid #dce2e6;
  border-radius: 13px;
  background: white;
  outline: none;
  color: #46535e;
}

.table-wrap {
  width: 100%;
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  white-space: nowrap;
}

th {
  color: #8995a5;
  font-size: 13px;
  font-weight: 650;
  padding: 16px 13px;
  border-bottom: 1px solid #edf0f2;
}

td {
  padding: 17px 13px;
  border-bottom: 1px solid #edf0f2;
  font-size: 14px;
}

td strong {
  display: block;
  font-weight: 700;
}

td small {
  display: block;
  color: #929eaa;
  margin-top: 5px;
}

.medicine-cell {
  display: flex;
  align-items: center;
  gap: 12px;
}

.medicine-cell img,
.medicine-placeholder {
  width: 44px;
  height: 44px;
  object-fit: cover;
  border-radius: 10px;
  background: #eef6f3;
}

.medicine-placeholder {
  display: grid;
  place-items: center;
  color: #078365;
}

.stock-good,
.stock-low {
  display: inline-block;
  padding: 6px 11px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 700;
}

.stock-good {
  background: #e8f7f0;
  color: #078365;
}

.stock-low {
  background: #fff0ed;
  color: #dc604c;
}

.action-buttons {
  display: flex;
  gap: 8px;
}

.edit-btn, .delete-btn {
  width: 35px;
  height: 35px;
  border-radius: 9px;
  display: grid;
  place-items: center;
  background: white;
}

.edit-btn {
  border: 1px solid #dce7ef;
  color: #4086ad;
}

.delete-btn {
  border: 1px solid #f2dddd;
  color: #df6258;
}

.table-footer {
  margin-top: 18px;
  font-size: 13px;
  color: #8995a5;
}

.empty-state {
  text-align: center;
  padding: 40px 15px;
  color: #8995a5;
}

.empty-state h3 {
  color: #29343a;
}

.empty-state svg {
  color: #078365;
}

.alert {
  padding: 14px 17px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
  font-size: 14px;
}

.alert-error {
  color: #bd443a;
  background: #fff0ed;
  border: 1px solid #f4d4cf;
}

.alert-success {
  color: #087956;
  background: #e9f8f0;
  border: 1px solid #ccebdd;
}

.alert button {
  margin-left: auto;
  background: transparent;
  border: 0;
  color: inherit;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
  margin-bottom: 28px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 9px;
  min-width: 0;
}

.form-group label {
  font-size: 14px;
  font-weight: 650;
  color: #45525c;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  min-width: 0;
  padding: 14px;
  border: 1px solid #dce2e6;
  border-radius: 11px;
  outline: none;
  background: white;
  color: #29343a;
}

.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus {
  border-color: #078365;
}

.form-section-title {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 16px;
  font-weight: 750;
  margin: 28px 0 18px;
  color: #078365;
}

.full-width {
  grid-column: 1 / -1;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  flex-wrap: wrap;
}

.image-preview {
  width: 90px;
  height: 90px;
  object-fit: cover;
  border-radius: 10px;
}

.category-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.category-card h3 {
  font-size: 19px;
  margin: 12px 0 5px;
}

.category-card p {
  color: #8995a5;
  font-size: 14px;
}

.category-card-icon {
  color: #078365;
}

.subcategory-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 18px;
}

.subcategory-list span {
  background: #eff7f4;
  color: #087d60;
  padding: 8px 11px;
  border-radius: 9px;
  font-size: 12px;
}

.sidebar-backdrop {
  position: fixed;
  inset: 0;
  background: #14201c66;
  z-index: 20;
}

.sidebar {
  position: fixed;
  z-index: 21;
  top: 0;
  left: 0;
  width: 270px;
  height: 100dvh;
  background: white;
  padding: 25px 18px;
  display: flex;
  flex-direction: column;
  transform: translateX(-110%);
  transition: transform .25s ease;
  box-shadow: 5px 0 25px #00000012;
}

.sidebar.open {
  transform: translateX(0);
}

.sidebar-logo {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 5px 5px 25px;
  border-bottom: 1px solid #edf0f2;
}

.logo-icon {
  width: 44px;
  height: 44px;
  background: #e8f5f0;
  color: #078365;
  border-radius: 12px;
  display: grid;
  place-items: center;
}

.sidebar-logo h2 {
  margin: 0;
  font-size: 20px;
}

.sidebar-logo small {
  color: #8995a5;
}

.sidebar-close {
  margin-left: auto;
  border: 0;
  background: transparent;
  color: #667581;
}

.menu-heading {
  font-size: 11px;
  font-weight: 750;
  color: #a2aab4;
  margin: 28px 10px 12px;
}

.sidebar-link {
  width: 100%;
  border: 0;
  background: transparent;
  color: #71808b;
  padding: 13px 12px;
  border-radius: 11px;
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 3px 0;
  text-align: left;
}

.sidebar-link.active {
  background: #eaf6f1;
  color: #078365;
  font-weight: 750;
}

.sidebar-link span {
  flex: 1;
}

.sidebar-bottom {
  margin-top: auto;
  border-top: 1px solid #edf0f2;
  padding-top: 18px;
}

.logout-btn {
  width: 100%;
  margin-top: 16px;
  padding: 12px;
  border: 0;
  background: #fff1ef;
  color: #d65b50;
  border-radius: 10px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.login-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 20px;
  background: #f4f6fa;
}

.login-card {
  width: 100%;
  max-width: 430px;
  background: white;
  border: 1px solid #e4e8eb;
  border-radius: 23px;
  padding: 35px;
  box-shadow: 0 12px 40px #263b3210;
}

.login-logo {
  width: 60px;
  height: 60px;
  display: grid;
  place-items: center;
  border-radius: 17px;
  background: #e7f5ef;
  color: #078365;
  margin-bottom: 22px;
}

.login-card h1 {
  margin: 0;
  font-size: 28px;
}

.login-card > p {
  color: #8995a5;
  line-height: 1.6;
  margin-bottom: 25px;
}

.login-card form {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.login-card label {
  font-size: 14px;
  font-weight: 650;
  margin-top: 8px;
}

.login-card input {
  padding: 15px;
  border: 1px solid #dce2e6;
  border-radius: 12px;
  outline: none;
}

.login-card input:focus {
  border-color: #078365;
}

.login-btn {
  width: 100%;
  margin-top: 15px;
}

.login-card > small {
  display: block;
  text-align: center;
  color: #9ba5ad;
  margin-top: 24px;
}

@media(max-width: 1050px) {
  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .main-content {
    padding: 28px;
  }
}

@media(max-width: 600px) {
  .main-content {
    padding: 35px 16px 25px;
  }

  .topbar {
    margin-bottom: 25px;
  }

  .topbar h1 {
    font-size: 27px;
  }

  .topbar p {
    font-size: 13px;
  }

  .topbar-actions {
    gap: 6px;
  }

  .topbar-actions .icon-btn {
    width: 37px;
    height: 37px;
  }

  .menu-toggle {
    width: 54px;
    height: 54px;
    flex-shrink: 0;
  }

  .topbar-left {
    gap: 13px;
  }

  .admin-info {
    margin-bottom: 25px;
  }

  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
    margin-bottom: 25px;
  }

  .stat-card {
    min-height: 170px;
    padding: 21px 18px;
    border-radius: 21px;
  }

  .stat-card h2 {
    font-size: 29px;
    margin: 19px 0 8px;
  }

  .stat-card span {
    font-size: 13px;
  }

  .section-card {
    padding: 22px 18px;
    border-radius: 21px;
    margin-bottom: 20px;
  }

  .section-header {
    align-items: flex-start;
  }

  .section-header h2,
  .section-header h3 {
    font-size: 21px;
  }

  .inventory-actions {
    margin: 22px 0;
  }

  .inventory-actions .outline-btn {
    padding: 13px;
  }

  .inventory-actions .primary-btn {
    padding: 13px;
  }

  .search-box {
    flex-basis: 100%;
    order: 2;
  }

  .filter-select {
    width: 100%;
    order: 3;
  }

  .form-grid,
  .category-grid {
    grid-template-columns: 1fr;
  }

  .form-actions button {
    flex: 1;
  }

  .login-card {
    padding: 27px 22px;
  }
}
`;

// ========================================
// MAIN APP
// ========================================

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
    images: ["", "", ""]
  });

  // ========================================
  // LOAD MEDICINES
  // ========================================

  const loadMedicines = async (authToken?: string) => {
    const currentToken = cleanToken(authToken || getCleanToken());

    if (!currentToken) {
      setError("Please login again.");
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
      if (err instanceof AuthenticationError) {
        localStorage.removeItem(TOKEN_KEY);
        setToken("");
        setMedicines([]);
      }

      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // CHECK SAVED TOKEN
  // ========================================

  useEffect(() => {
    let active = true;

    const checkToken = async () => {
      const savedToken = getCleanToken();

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
        setError(err instanceof Error ? err.message : "Session expired.");
      } finally {
        if (active) setAuthChecking(false);
      }
    };

    void checkToken();

    return () => {
      active = false;
    };
  }, []);

  // ========================================
  // LOGIN
  // ========================================

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      setLoading(true);
      setError("");
      setSuccess("");

      if (!phone.trim() || !password) {
        throw new Error("Phone number and password are required.");
      }

      const data = await apiRequest(
        "/api/auth/login",
        {
          method: "POST",
          body: JSON.stringify({
            phone: phone.trim(),
            password
          })
        }
      );

      const receivedToken = extractToken(data);
      const user =
        data?.user ||
        data?.data?.user ||
        data?.admin ||
        data?.data?.admin;

      if (!receivedToken) {
        throw new Error("JWT token not found in login response.");
      }

      if (!user || user.role !== "admin") {
        throw new AuthenticationError("Admin account verification failed.");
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
      setSuccess("Admin login successful!");
    } catch (err) {
      localStorage.removeItem(TOKEN_KEY);
      setToken("");
      setMedicines([]);
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // LOGOUT
  // ========================================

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

  // ========================================
  // FORM HELPERS
  // ========================================

  const updateField = (
    field: keyof Medicine,
    value: string | number | string[]
  ) => {
    setForm(previous => ({
      ...previous,
      [field]: value
    }));
  };

  const handleCategoryChange = (category: string) => {
    setForm(previous => ({
      ...previous,
      category,
      subcategory: ""
    }));
  };

  const handleImageChange = (index: number, value: string) => {
    const images = [...form.images];
    images[index] = value;

    setForm(previous => ({
      ...previous,
      images
    }));
  };

  const openAddForm = () => {
    setForm({
      ...emptyMedicine,
      images: ["", "", ""]
    });

    setEditingId(null);
    setShowForm(true);
    setActivePage("Medicines");
    setSidebarOpen(false);
    setError("");
    setSuccess("");
  };

  const openEditForm = (medicine: Medicine) => {
    const id = medicine._id || medicine.id;

    if (!id) {
      setError("Medicine ID not found.");
      return;
    }

    setForm({
      ...emptyMedicine,
      ...medicine,
      images: [
        ...(medicine.images || []),
        "",
        "",
        ""
      ].slice(0, 3),
      expiryDate: medicine.expiryDate
        ? String(medicine.expiryDate).slice(0, 10)
        : ""
    });

    setEditingId(id);
    setShowForm(true);
    setActivePage("Medicines");
    setError("");
    setSuccess("");
  };

  // ========================================
  // SAVE MEDICINE
  // ========================================

  const handleSaveMedicine = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const currentToken = getCleanToken();

      if (!currentToken) {
        throw new AuthenticationError("Please login again.");
      }

      if (!form.name.trim()) throw new Error("Medicine name is required.");
      if (!form.category) throw new Error("Select a category.");
      if (!form.subcategory) throw new Error("Select a subcategory.");

      if (!categoryData[form.category]?.includes(form.subcategory)) {
        throw new Error("Invalid subcategory.");
      }

      const price = Number(form.price);
      const mrp = Number(form.mrp);
      const stock = Number(form.stock);

      if (!Number.isFinite(price) || price < 0) {
        throw new Error("Enter a valid selling price.");
      }

      if (!Number.isFinite(mrp) || mrp < price) {
        throw new Error("MRP cannot be less than selling price.");
      }

      if (!Number.isFinite(stock) || stock < 0) {
        throw new Error("Enter valid stock quantity.");
      }

      const payload = {
        ...form,
        name: form.name.trim(),
        genericName: form.genericName.trim(),
        brand: form.brand.trim(),
        company: form.company.trim(),
        price,
        mrp,
        stock,
        images: form.images.map(v => v.trim()).filter(Boolean)
      };

      const endpoint = editingId
        ? `/api/medicines/${editingId}`
        : "/api/medicines";

      await apiRequest(
        endpoint,
        {
          method: editingId ? "PUT" : "POST",
          body: JSON.stringify(payload)
        },
        currentToken
      );

      setShowForm(false);
      setEditingId(null);
      setSuccess(
        editingId
          ? "Medicine updated successfully!"
          : "Medicine added successfully!"
      );

      await loadMedicines(currentToken);
    } catch (err) {
      if (err instanceof AuthenticationError) {
        localStorage.removeItem(TOKEN_KEY);
        setToken("");
      }

      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // DELETE MEDICINE
  // ========================================

  const handleDeleteMedicine = async (medicine: Medicine) => {
    const id = medicine._id || medicine.id;

    if (!id) {
      setError("Medicine ID not found.");
      return;
    }

    if (!window.confirm(`Delete ${medicine.name}?`)) return;

    try {
      setError("");
      setSuccess("");

      await apiRequest(
        `/api/medicines/${id}`,
        { method: "DELETE" },
        getCleanToken()
      );

      setSuccess("Medicine deleted successfully!");
      await loadMedicines();
    } catch (err) {
      if (err instanceof AuthenticationError) {
        localStorage.removeItem(TOKEN_KEY);
        setToken("");
      }

      setError(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  // ========================================
  // FILTER AND STATS
  // ========================================

  const filteredMedicines = useMemo(() => {
    return medicines.filter(medicine => {
      const search = searchText.toLowerCase();

      const matchesSearch = [
        medicine.name,
        medicine.genericName,
        medicine.brand,
        medicine.company,
        medicine.category,
        medicine.subcategory
      ].join(" ").toLowerCase().includes(search);

      const matchesCategory =
        filterCategory === "All Categories" ||
        medicine.category === filterCategory;

      return matchesSearch && matchesCategory;
    });
  }, [medicines, searchText, filterCategory]);

  const totalMedicines = medicines.length;

  const activeMedicines = medicines.filter(
    medicine =>
      medicine.isActive !== false &&
      medicine.status?.toLowerCase() !== "inactive"
  ).length;

  const totalStock = medicines.reduce(
    (total, medicine) => total + Number(medicine.stock || 0),
    0
  );

  const totalCategories = new Set(
    medicines.map(m => m.category).filter(Boolean)
  ).size;

  const lowStock = medicines.filter(
    medicine => Number(medicine.stock || 0) < 10
  ).length;

  const totalValue = medicines.reduce(
    (total, medicine) =>
      total + Number(medicine.price || 0) * Number(medicine.stock || 0),
    0
  );

  // ========================================
  // NAVIGATION
  // ========================================

  const navigation = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Medicines", icon: Pill },
    { name: "Categories", icon: Box },
    { name: "Orders", icon: ClipboardList },
    { name: "Customers", icon: Users },
    { name: "Analytics", icon: ChartNoAxesCombined },
    { name: "Settings", icon: Settings }
  ];

  // ========================================
  // AUTH CHECK
  // ========================================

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

  // ========================================
  // LOGIN SCREEN
  // ========================================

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
                {error}
              </div>
            )}

            <form onSubmit={handleLogin}>
              <label>Mobile Number</label>
              <input
                type="tel"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="Enter admin mobile number"
                required
              />

              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter admin password"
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

  // ========================================
  // ADMIN PANEL
  // ========================================

  return (
    <>
      <style>{styles}</style>

      <div className="app-shell">

        {sidebarOpen && (
          <div
            className="sidebar-backdrop"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* SIDEBAR */}

        <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
          <div className="sidebar-logo">
            <div className="logo-icon">
              <Pill size={25} />
            </div>

            <div>
              <h2>PharmaGo</h2>
              <small>Admin Panel</small>
            </div>

            <button
              className="sidebar-close"
              onClick={() => setSidebarOpen(false)}
            >
              <X size={21} />
            </button>
          </div>

          <p className="menu-heading">MENU</p>

          {navigation.map(item => {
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
                  setError("");
                }}
              >
                <Icon size={19} />
                <span>{item.name}</span>
                <ChevronRight size={15} />
              </button>
            );
          })}

          <div className="sidebar-bottom">
            <div className="admin-info">
              <div className="admin-avatar">A</div>
              <div>
                <strong>Pharmago Admin</strong>
                <small>Administrator</small>
              </div>
            </div>

            <button className="logout-btn" onClick={handleLogout}>
              <LogOut size={18} />
              Logout
            </button>
          </div>
        </aside>

        {/* MAIN */}

        <main className="main-content">

          {/* HEADER */}

          <header className="topbar">
            <div className="topbar-left">
              <button
                className="menu-toggle"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu size={24} />
              </button>

              <div>
                <h1>{activePage}</h1>
                <p>Manage your PharmaGo pharmacy</p>
              </div>
            </div>

            <div className="topbar-actions">
              <button
                className="icon-btn"
                title="Refresh"
                onClick={() => loadMedicines()}
              >
                <RefreshCw size={19} />
              </button>

              <button className="icon-btn" title="Notifications">
                <Bell size={19} />
              </button>

              <div className="admin-avatar">A</div>
            </div>
          </header>

          {/* ADMIN PROFILE */}

          <div className="admin-info">
            <div className="admin-avatar">
              <Bell size={23} />
            </div>

            <div>
              <strong>Pharmago Admin</strong>
              <small>Administrator</small>
            </div>
          </div>

          {/* ALERTS */}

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
              <CheckCircle2 size={18} />
              <span>{success}</span>
              <button onClick={() => setSuccess("")}>
                <X size={17} />
              </button>
            </div>
          )}

          {/* DASHBOARD */}

          {activePage === "Dashboard" && (
            <>
              <div className="stats-grid">

                <div className="stat-card">
                  <span>Total Medicines</span>
                  <h2>{totalMedicines}</h2>
                  <div className="stat-icon">
                    <Pill size={32} />
                  </div>
                </div>

                <div className="stat-card">
                  <span>Active Medicines</span>
                  <h2>{activeMedicines}</h2>
                  <div className="stat-icon">
                    <Activity size={32} />
                  </div>
                </div>

                <div className="stat-card">
                  <span>Total Stock</span>
                  <h2>{totalStock}</h2>
                  <div className="stat-icon">
                    <Box size={32} />
                  </div>
                </div>

                <div className="stat-card">
                  <span>Categories</span>
                  <h2>{totalCategories}</h2>
                  <div className="stat-icon">
                    <Package size={32} />
                  </div>
                </div>

              </div>

              <div className="section-card">
                <div className="section-header">
                  <div>
                    <h2>Medicine Inventory</h2>
                    <p>View and manage all medicines</p>
                  </div>
                </div>

                <div className="inventory-actions">
                  <button
                    className="outline-btn"
                    onClick={() => loadMedicines()}
                  >
                    <RefreshCw size={20} />
                    Refresh
                  </button>

                  <button
                    className="primary-btn"
                    onClick={openAddForm}
                  >
                    <Plus size={21} />
                    Add Medicine
                  </button>
                </div>

                <div className="search-box">
                  <Search size={21} />
                  <input
                    value={searchText}
                    onChange={e => setSearchText(e.target.value)}
                    placeholder="Search medicine, company..."
                  />
                </div>

                <div style={{ height: 22 }} />

                {loading ? (
                  <div className="empty-state">Loading medicines...</div>
                ) : filteredMedicines.length === 0 ? (
                  <div className="empty-state">
                    <Package size={35} />
                    <h3>No medicines found</h3>
                    <p>Add your first medicine to get started.</p>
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
                        {filteredMedicines.map((medicine, index) => (
                          <tr key={medicine._id || medicine.id || index}>
                            <td>
                              <div className="medicine-cell">
                                {medicine.images?.[0] ? (
                                  <img
                                    src={medicine.images[0]}
                                    alt={medicine.name}
                                  />
                                ) : (
                                  <div className="medicine-placeholder">
                                    <Pill size={20} />
                                  </div>
                                )}

                                <div>
                                  <strong>{medicine.name}</strong>
                                  <small>{medicine.company}</small>
                                </div>
                              </div>
                            </td>

                            <td>
                              <strong>{medicine.category}</strong>
                              <small>{medicine.subcategory}</small>
                            </td>

                            <td>₹{medicine.price}</td>

                            <td>
                              <span className={
                                Number(medicine.stock) < 10
                                  ? "stock-low"
                                  : "stock-good"
                              }>
                                {medicine.stock}
                              </span>
                            </td>

                            <td>
                              <div className="action-buttons">
                                <button
                                  className="edit-btn"
                                  onClick={() => openEditForm(medicine)}
                                  title="Edit"
                                >
                                  <Pencil size={17} />
                                </button>

                                <button
                                  className="delete-btn"
                                  onClick={() => handleDeleteMedicine(medicine)}
                                  title="Delete"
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

              <div className="stats-grid">
                <div className="stat-card">
                  <span>Low Stock Items</span>
                  <h2>{lowStock}</h2>
                  <div className="stat-icon">
                    <AlertCircle size={30} />
                  </div>
                </div>

                <div className="stat-card">
                  <span>Inventory Value</span>
                  <h2 style={{ fontSize: 25 }}>
                    ₹{totalValue.toLocaleString("en-IN")}
                  </h2>
                  <div className="stat-icon">
                    <TrendingUp size={30} />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* MEDICINES PAGE */}

          {activePage === "Medicines" && (
            <>
              <div className="section-card">

                {showForm ? (
                  <>
                    <div className="section-header">
                      <div>
                        <h2>
                          {editingId ? "Edit Medicine" : "Add Medicine"}
                        </h2>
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

                      <div className="form-section-title">
                        <Pill size={19} />
                        Basic Information
                      </div>

                      <div className="form-grid">
                        {([
                          ["name", "Medicine Name", "Enter medicine name"],
                          ["genericName", "Generic Name", "Enter generic name"],
                          ["brand", "Brand", "Enter brand"],
                          ["company", "Company", "Enter company"]
                        ] as const).map(([field, label, placeholder]) => (
                          <div className="form-group" key={field}>
                            <label>{label}{field === "name" ? " *" : ""}</label>
                            <input
                              value={form[field]}
                              onChange={e => updateField(field, e.target.value)}
                              placeholder={placeholder}
                              required={field === "name"}
                            />
                          </div>
                        ))}
                      </div>

                      <div className="form-section-title">
                        <Box size={19} />
                        Category Selection
                      </div>

                      <div className="form-grid">
                        <div className="form-group">
                          <label>Main Category *</label>
                          <select
                            value={form.category}
                            onChange={e => handleCategoryChange(e.target.value)}
                            required
                          >
                            <option value="">Select Category</option>
                            {mainCategories.map(category => (
                              <option key={category}>{category}</option>
                            ))}
                          </select>
                        </div>

                        <div className="form-group">
                          <label>Subcategory *</label>
                          <select
                            value={form.subcategory}
                            onChange={e => updateField("subcategory", e.target.value)}
                            disabled={!form.category}
                            required
                          >
                            <option value="">Select Subcategory</option>
                            {(categoryData[form.category] || []).map(sub => (
                              <option key={sub}>{sub}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="form-section-title">
                        <Activity size={19} />
                        Price and Stock
                      </div>

                      <div className="form-grid">
                        <div className="form-group">
                          <label>Selling Price (₹) *</label>
                          <input
                            type="number"
                            min="0"
                            value={form.price}
                            onChange={e => updateField("price", Number(e.target.value))}
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label>MRP (₹) *</label>
                          <input
                            type="number"
                            min="0"
                            value={form.mrp}
                            onChange={e => updateField("mrp", Number(e.target.value))}
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label>Stock Quantity *</label>
                          <input
                            type="number"
                            min="0"
                            value={form.stock}
                            onChange={e => updateField("stock", Number(e.target.value))}
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label>Pack Size</label>
                          <input
                            value={form.packSize}
                            onChange={e => updateField("packSize", e.target.value)}
                            placeholder="10 Tablets"
                          />
                        </div>
                      </div>

                      <div className="form-section-title">
                        <ClipboardList size={19} />
                        Batch and Medicine Details
                      </div>

                      <div className="form-grid">
                        <div className="form-group">
                          <label>Batch Number</label>
                          <input
                            value={form.batchNumber}
                            onChange={e => updateField("batchNumber", e.target.value)}
                          />
                        </div>

                        <div className="form-group">
                          <label>Expiry Date</label>
                          <input
                            type="date"
                            value={form.expiryDate}
                            onChange={e => updateField("expiryDate", e.target.value)}
                          />
                        </div>

                        <div className="form-group">
                          <label>Composition</label>
                          <input
                            value={form.composition}
                            onChange={e => updateField("composition", e.target.value)}
                          />
                        </div>

                        <div className="form-group">
                          <label>Dosage</label>
                          <input
                            value={form.dosage}
                            onChange={e => updateField("dosage", e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="form-section-title">
                        <ImageIcon size={19} />
                        Medicine Images
                      </div>

                      <div className="form-grid">
                        {form.images.map((image, index) => (
                          <div className="form-group" key={index}>
                            <label>Image URL {index + 1}</label>
                            <input
                              type="url"
                              value={image}
                              onChange={e => handleImageChange(index, e.target.value)}
                              placeholder="https://example.com/image.jpg"
                            />
                            {image && (
                              <img
                                src={image}
                                alt="Medicine preview"
                                className="image-preview"
                              />
                            )}
                          </div>
                        ))}
                      </div>

                      <div className="form-section-title">
                        <ClipboardList size={19} />
                        Additional Information
                      </div>

                      <div className="form-grid">
                        <div className="form-group full-width">
                          <label>Description</label>
                          <textarea
                            rows={3}
                            value={form.description}
                            onChange={e => updateField("description", e.target.value)}
                          />
                        </div>

                        <div className="form-group full-width">
                          <label>Precautions</label>
                          <textarea
                            rows={3}
                            value={form.precautions}
                            onChange={e => updateField("precautions", e.target.value)}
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
                            : editingId ? "Update Medicine" : "Save Medicine"}
                        </button>
                      </div>
                    </form>
                  </>
                ) : (
                  <>
                    <div className="section-header">
                      <div>
                        <h2>Medicine Inventory</h2>
                        <p>View and manage all medicines</p>
                      </div>

                      <button className="primary-btn" onClick={openAddForm}>
                        <Plus size={19} />
                        Add Medicine
                      </button>
                    </div>

                    <div className="inventory-actions">
                      <div className="search-box">
                        <Search size={20} />
                        <input
                          value={searchText}
                          onChange={e => setSearchText(e.target.value)}
                          placeholder="Search medicine, company..."
                        />
                      </div>

                      <select
                        className="filter-select"
                        value={filterCategory}
                        onChange={e => setFilterCategory(e.target.value)}
                      >
                        <option>All Categories</option>
                        {mainCategories.map(category => (
                          <option key={category}>{category}</option>
                        ))}
                      </select>
                    </div>

                    {loading ? (
                      <div className="empty-state">Loading medicines...</div>
                    ) : (
                      <div className="table-wrap">
                        <table>
                          <thead>
                            <tr>
                              <th>Medicine</th>
                              <th>Category</th>
                              <th>Price</th>
                              <th>MRP</th>
                              <th>Stock</th>
                              <th>Actions</th>
                            </tr>
                          </thead>

                          <tbody>
                            {filteredMedicines.map((medicine, index) => (
                              <tr key={medicine._id || medicine.id || index}>
                                <td>
                                  <div className="medicine-cell">
                                    {medicine.images?.[0] ? (
                                      <img src={medicine.images[0]} alt={medicine.name} />
                                    ) : (
                                      <div className="medicine-placeholder">
                                        <Pill size={20} />
                                      </div>
                                    )}
                                    <div>
                                      <strong>{medicine.name}</strong>
                                      <small>{medicine.company}</small>
                                    </div>
                                  </div>
                                </td>

                                <td>
                                  <strong>{medicine.category}</strong>
                                  <small>{medicine.subcategory}</small>
                                </td>

                                <td>₹{medicine.price}</td>
                                <td>₹{medicine.mrp}</td>
                                <td>
                                  <span className={
                                    Number(medicine.stock) < 10
                                      ? "stock-low" : "stock-good"
                                  }>
                                    {medicine.stock}
                                  </span>
                                </td>

                                <td>
                                  <div className="action-buttons">
                                    <button
                                      className="edit-btn"
                                      onClick={() => openEditForm(medicine)}
                                    >
                                      <Pencil size={17} />
                                    </button>

                                    <button
                                      className="delete-btn"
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
                  </>
                )}
              </div>
            </>
          )}

          {/* CATEGORIES */}

          {activePage === "Categories" && (
            <>
              <div className="section-header">
                <div>
                  <h2>Categories</h2>
                  <p>Manage your medicine categories</p>
                </div>
              </div>

              <div className="category-grid">
                {Object.entries(categoryData).map(([category, subcategories]) => (
                  <div className="section-card category-card" key={category}>
                    <div className="category-card-icon">
                      <Box size={25} />
                    </div>

                    <h3>{category}</h3>
                    <p>{subcategories.length} Subcategories</p>

                    <div className="subcategory-list">
                      {subcategories.map(sub => (
                        <span key={sub}>{sub}</span>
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
              {activePage === "Orders" && <ClipboardList size={35} />}
              {activePage === "Customers" && <Users size={35} />}
              {activePage === "Analytics" && <ChartNoAxesCombined size={35} />}
              {activePage === "Settings" && <Settings size={35} />}

              <h3>{activePage}</h3>
              <p>This section is not connected to the backend yet.</p>
            </div>
          )}

        </main>
      </div>
    </>
  );
}

