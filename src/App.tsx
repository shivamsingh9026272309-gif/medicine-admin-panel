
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
  CheckCircle2,
  TrendingUp,
  KeyRound,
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
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.medicines)) return data.medicines;
  if (Array.isArray(data?.data?.medicines)) return data.data.medicines;
  if (Array.isArray(data?.data)) return data.data;
  return [];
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
      "Backend server connection failed. Please check your internet or server."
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
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: Arial, Helvetica, sans-serif;
  background: #f5f6fa;
  color: #29343b;
}

button, input, select, textarea {
  font: inherit;
}

button {
  cursor: pointer;
}

.admin-layout {
  min-height: 100vh;
  background: #f5f6fa;
}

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

.sidebar-logo h2 {
  margin: 0;
  font-size: 21px;
}

.sidebar-logo span {
  font-size: 12px;
  color: #8993a1;
}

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

.link-arrow {
  margin-left: auto;
}

.sidebar-bottom {
  margin-top: auto;
}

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

.main-content {
  margin-left: 255px;
  min-height: 100vh;
}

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

.topbar h2 {
  font-size: 23px;
  margin: 0;
}

.topbar p {
  font-size: 13px;
  color: #929ba8;
  margin: 5px 0 0;
}

.topbar-actions {
  gap: 13px;
}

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

.menu-toggle {
  display: none;
}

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

.page-heading h1 {
  font-size: 27px;
  margin: 0 0 8px;
}

.page-heading p {
  margin: 0;
  color: #8b96a5;
}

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

.primary-btn:hover {
  background: #066b50;
}

.primary-btn:disabled {
  opacity: .6;
  cursor: not-allowed;
}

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

.stat-card span {
  color: #8b96a5;
  font-size: 14px;
  font-weight: 600;
}

.stat-card h2 {
  font-size: 31px;
  margin: 12px 0 3px;
}

.stat-card small {
  color: #a1a9b4;
}

.stat-icon {
  margin-bottom: 12px;
  color: #07815f;
}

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

.section-header h3 {
  font-size: 23px;
  margin: 0 0 7px;
}

.section-header p {
  margin: 0;
  color: #929ba8;
}

.filter-bar {
  display: flex;
  gap: 14px;
  margin-bottom: 23px;
}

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

.table-wrap {
  width: 100%;
  overflow-x: auto;
}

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

td {
  padding: 15px;
  border-bottom: 1px solid #edf0f3;
  font-size: 14px;
}

td small {
  display: block;
  color: #929ba8;
  margin-top: 5px;
}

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

.medicine-cell {
  display: flex;
  align-items: center;
  gap: 11px;
}

.medicine-cell img, .medicine-placeholder {
  width: 43px;
  height: 43px;
  border-radius: 9px;
  object-fit: cover;
  background: #edf5f2;
}

.medicine-placeholder {
  display: grid;
  place-items: center;
  color: #07815f;
}

.action-buttons {
  display: flex;
  gap: 8px;
}

.edit-btn, .delete-btn {
  border: none;
  border-radius: 8px;
  padding: 9px;
  display: grid;
  place-items: center;
}

.edit-btn {
  background: #eaf3ff;
  color: #3876cb;
}

.delete-btn {
  background: #fff0f0;
  color: #d94d4d;
}

.empty-state {
  text-align: center;
  padding: 45px 15px;
  color: #929ba8;
}

.empty-state h3 {
  color: #34404a;
}

.table-footer {
  color: #929ba8;
  font-size: 13px;
  margin-top: 18px;
}

.alert {
  padding: 13px 16px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 18px;
  font-size: 14px;
}

.alert-error {
  color: #bd4141;
  background: #fff0f0;
  border: 1px solid #ffdada;
}

.alert-success {
  color: #087a58;
  background: #eaf8f1;
  border: 1px solid #ccebdd;
}

.alert button {
  margin-left: auto;
  border: none;
  background: transparent;
  color: inherit;
}

.category-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.category-card h3 {
  margin: 12px 0 5px;
}

.category-card p {
  color: #929ba8;
  font-size: 13px;
}

.category-card-icon {
  color: #07815f;
}

.subcategory-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 17px;
}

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

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 17px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.form-group label {
  font-size: 13px;
  font-weight: 600;
  color: #52606c;
}

.form-group input, .form-group select, .form-group textarea {
  width: 100%;
  padding: 13px;
  border: 1px solid #dce2e7;
  border-radius: 10px;
  outline: none;
  background: white;
  color: #34404a;
}

.form-group input:focus, .form-group select:focus,
.form-group textarea:focus {
  border-color: #07815f;
}

.full-width {
  grid-column: 1 / -1;
}

.image-preview {
  width: 75px;
  height: 75px;
  border-radius: 9px;
  object-fit: cover;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 28px;
}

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

.login-card h1 {
  margin: 0 0 9px;
  font-size: 27px;
}

.login-card > p {
  color: #929ba8;
  margin-bottom: 25px;
  line-height: 1.5;
}

.login-card label {
  display: block;
  font-size: 13px;
  font-weight: 700;
  margin: 16px 0 8px;
}

.login-card input {
  width: 100%;
  padding: 14px;
  border: 1px solid #dce2e7;
  border-radius: 10px;
  outline: none;
}

.login-card input:focus {
  border-color: #07815f;
}

.login-btn {
  width: 100%;
  margin-top: 23px;
  padding: 15px;
}

.login-card > small {
  display: block;
  text-align: center;
  color: #9aa3af;
  margin-top: 22px;
}

.mobile-close {
  display: none;
}

@media (max-width: 1050px) {
  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 700px) {
  .sidebar {
    transform: translateX(-100%);
    width: 270px;
    box-shadow: 10px 0 35px rgba(0,0,0,.08);
  }

  .sidebar.sidebar-open {
    transform: translateX(0);
  }

  .mobile-close {
    display: grid;
    margin-left: auto;
    border: none;
    background: transparent;
    color: #64717d;
  }

  .main-content {
    margin-left: 0;
  }

  .topbar {
    height: 76px;
    padding: 0 17px;
  }

  .menu-toggle {
    display: inline-flex;
  }

  .topbar h2 {
    font-size: 20px;
  }

  .topbar p {
    font-size: 11px;
  }

  .topbar-actions {
    gap: 6px;
  }

  .topbar-avatar {
    width: 34px;
    height: 34px;
  }

  .content-area {
    padding: 23px 16px;
  }

  .page-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .page-heading h1 {
    font-size: 25px;
  }

  .page-heading .primary-btn {
    width: 100%;
  }

  .stats-grid {
    gap: 13px;
  }

  .stat-card {
    min-height: 145px;
    padding: 17px;
    border-radius: 17px;
  }

  .stat-card h2 {
    font-size: 29px;
  }

  .stat-card span {
    font-size: 13px;
  }

  .section-card {
    padding: 20px 17px;
    border-radius: 19px;
  }

  .section-header {
    align-items: flex-start;
  }

  .section-header h3 {
    font-size: 21px;
  }

  .filter-bar {
    flex-direction: column;
  }

  .filter-bar select {
    width: 100%;
  }

  .category-grid {
    grid-template-columns: 1fr;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .full-width {
    grid-column: auto;
  }

  .form-actions {
    flex-direction: column-reverse;
  }

  .form-actions button {
    width: 100%;
  }

  .login-card {
    padding: 27px 22px;
  }
}

@media (max-width: 360px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }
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
  const [filterCategory, setFilterCategory] =
    useState("All Categories");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [form, setForm] = useState<Medicine>({
    ...emptyMedicine,
    images: ["", "", ""],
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
    value: string | number | string[]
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

  const handleImageChange = (index: number, value: string) => {
    const images = [...form.images];
    images[index] = value;

    setForm((previous) => ({
      ...previous,
      images,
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
      images: ["", "", ""],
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

    setForm({
      ...emptyMedicine,
      ...medicine,
      images: [
        ...(medicine.images || []),
        "",
        "",
        "",
      ].slice(0, 3),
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

      const price = Number(form.price);
      const mrp = Number(form.mrp);
      const stock = Number(form.stock);

      if (
        !Number.isFinite(price) ||
        !Number.isFinite(mrp) ||
        !Number.isFinite(stock) ||
        price < 0 ||
        mrp < price ||
        stock < 0
      ) {
        throw new Error("Please enter valid price, MRP and stock.");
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
        images: form.images.map((image) => image.trim()).filter(Boolean),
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
        medicine.brand,
        medicine.company,
        medicine.category,
        medicine.subcategory,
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
      Number(medicine.price || 0) * Number(medicine.stock || 0),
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

            <p>
              Login to manage your pharmacy inventory.
            </p>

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

            <small>
              PharmaGo Pharmacy Management System
            </small>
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
    { name: "Analytics", icon: TrendingUp },
    { name: "Settings", icon: Settings },
  ];

  // ==========================================
  // MAIN ADMIN PANEL
  // ==========================================

  return (
    <>
      <style>{styles}</style>

      <div className="admin-layout">

        {/* SIDEBAR */}

        <aside
          className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}
        >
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

        {/* MAIN CONTENT */}

        <main className="main-content">

          {/* TOPBAR */}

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
                <div className="page-heading">
                  <div>
                    <h1>Dashboard</h1>
                    <p>Manage your PharmaGo pharmacy</p>
                  </div>
                </div>

                <div className="stats-grid">

                  <div className="stat-card">
                    <div className="stat-icon">
                      <Pill size={25} />
                    </div>

                    <span>Total Medicines</span>
                    <h2>{totalMedicines}</h2>
                    <small>Available products</small>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon">
                      <Activity size={25} />
                    </div>

                    <span>Active Medicines</span>
                    <h2>{activeMedicines}</h2>
                    <small>Active products</small>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon">
                      <Package size={25} />
                    </div>

                    <span>Total Stock</span>
                    <h2>{totalStock}</h2>
                    <small>Units in inventory</small>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon">
                      <Box size={25} />
                    </div>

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

                    <button
                      className="primary-btn"
                      onClick={openAddForm}
                    >
                      <Plus size={19} />
                      Add Medicine
                    </button>
                  </div>

                  <div className="search-box">
                    <Search size={19} />

                    <input
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      placeholder="Search medicine, company..."
                    />
                  </div>

                  <div style={{ marginTop: 22 }}>
                    {loading ? (
                      <div className="empty-state">
                        Loading medicines...
                      </div>
                    ) : medicines.length === 0 ? (
                      <div className="empty-state">
                        <Package size={35} />
                        <h3>No medicines found</h3>
                        <p>Add your first medicine.</p>

                        <button
                          className="primary-btn"
                          onClick={openAddForm}
                        >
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
                            {filteredMedicines.slice(0, 10).map(
                              (medicine, index) => (
                                <tr
                                  key={
                                    medicine._id ||
                                    medicine.id ||
                                    index
                                  }
                                >
                                  <td>
                                    <strong>{medicine.name}</strong>
                                    <small>{medicine.company}</small>
                                  </td>

                                  <td>
                                    {medicine.category}
                                    <small>{medicine.subcategory}</small>
                                  </td>

                                  <td>₹{medicine.price}</td>

                                  <td>
                                    <span
                                      className={
                                        Number(medicine.stock) < 10
                                          ? "stock-low"
                                          : "stock-good"
                                      }
                                    >
                                      {medicine.stock}
                                    </span>
                                  </td>

                                  <td>
                                    <div className="action-buttons">
                                      <button
                                        className="edit-btn"
                                        onClick={() =>
                                          openEditForm(medicine)
                                        }
                                      >
                                        <Pencil size={16} />
                                      </button>

                                      <button
                                        className="delete-btn"
                                        onClick={() =>
                                          handleDeleteMedicine(medicine)
                                        }
                                      >
                                        <Trash2 size={16} />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              )
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div className="table-footer">
                    Inventory value: ₹
                    {totalValue.toLocaleString("en-IN")}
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
                    <button
                      className="primary-btn"
                      onClick={openAddForm}
                    >
                      <Plus size={18} />
                      Add Medicine
                    </button>
                  )}
                </div>

                {showForm ? (
                  <div className="section-card">
                    <div className="section-header">
                      <div>
                        <h3>
                          {editingId
                            ? "Edit Medicine"
                            : "Add New Medicine"}
                        </h3>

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
                        <Pill size={18} />
                        Basic Information
                      </div>

                      <div className="form-grid">
                        <div className="form-group">
                          <label>Medicine Name *</label>
                          <input
                            value={form.name}
                            onChange={(e) =>
                              updateField("name", e.target.value)
                            }
                            placeholder="Medicine name"
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label>Generic Name</label>
                          <input
                            value={form.genericName}
                            onChange={(e) =>
                              updateField("genericName", e.target.value)
                            }
                            placeholder="Generic name"
                          />
                        </div>

                        <div className="form-group">
                          <label>Brand</label>
                          <input
                            value={form.brand}
                            onChange={(e) =>
                              updateField("brand", e.target.value)
                            }
                            placeholder="Brand"
                          />
                        </div>

                        <div className="form-group">
                          <label>Company</label>
                          <input
                            value={form.company}
                            onChange={(e) =>
                              updateField("company", e.target.value)
                            }
                            placeholder="Company name"
                          />
                        </div>
                      </div>

                      <div className="form-section-title">
                        <Box size={18} />
                        Category Selection
                      </div>

                      <div className="form-grid">
                        <div className="form-group">
                          <label>Main Category *</label>

                          <select
                            value={form.category}
                            onChange={(e) =>
                              handleCategoryChange(e.target.value)
                            }
                            required
                          >
                            <option value="">
                              Select Main Category
                            </option>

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
                            onChange={(e) =>
                              updateField("subcategory", e.target.value)
                            }
                            disabled={!form.category}
                            required
                          >
                            <option value="">
                              Select Subcategory
                            </option>

                            {(categoryData[form.category] || []).map(
                              (subcategory) => (
                                <option
                                  key={subcategory}
                                  value={subcategory}
                                >
                                  {subcategory}
                                </option>
                              )
                            )}
                          </select>
                        </div>
                      </div>

                      <div className="form-section-title">
                        <Activity size={18} />
                        Price and Stock
                      </div>

                      <div className="form-grid">
                        <div className="form-group">
                          <label>Selling Price (₹) *</label>
                          <input
                            type="number"
                            min="0"
                            value={form.price}
                            onChange={(e) =>
                              updateField("price", Number(e.target.value))
                            }
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label>MRP (₹) *</label>
                          <input
                            type="number"
                            min="0"
                            value={form.mrp}
                            onChange={(e) =>
                              updateField("mrp", Number(e.target.value))
                            }
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label>Stock Quantity *</label>
                          <input
                            type="number"
                            min="0"
                            value={form.stock}
                            onChange={(e) =>
                              updateField("stock", Number(e.target.value))
                            }
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label>Pack Size</label>
                          <input
                            value={form.packSize}
                            onChange={(e) =>
                              updateField("packSize", e.target.value)
                            }
                            placeholder="10 Tablets"
                          />
                        </div>
                      </div>

                      <div className="form-section-title">
                        <ClipboardList size={18} />
                        Batch and Medicine Details
                      </div>

                      <div className="form-grid">
                        <div className="form-group">
                          <label>Batch Number</label>
                          <input
                            value={form.batchNumber}
                            onChange={(e) =>
                              updateField("batchNumber", e.target.value)
                            }
                            placeholder="Batch number"
                          />
                        </div>

                        <div className="form-group">
                          <label>Expiry Date</label>
                          <input
                            type="date"
                            value={form.expiryDate}
                            onChange={(e) =>
                              updateField("expiryDate", e.target.value)
                            }
                          />
                        </div>

                        <div className="form-group">
                          <label>Composition</label>
                          <input
                            value={form.composition}
                            onChange={(e) =>
                              updateField("composition", e.target.value)
                            }
                            placeholder="Composition"
                          />
                        </div>

                        <div className="form-group">
                          <label>Dosage</label>
                          <input
                            value={form.dosage}
                            onChange={(e) =>
                              updateField("dosage", e.target.value)
                            }
                            placeholder="Dosage"
                          />
                        </div>
                      </div>

                      <div className="form-section-title">
                        <ImageIcon size={18} />
                        Medicine Images
                      </div>

                      <div className="form-grid">
                        {form.images.map((image, index) => (
                          <div className="form-group" key={index}>
                            <label>Image URL {index + 1}</label>

                            <input
                              type="url"
                              value={image}
                              onChange={(e) =>
                                handleImageChange(index, e.target.value)
                              }
                              placeholder="https://example.com/image.jpg"
                            />

                            {image && (
                              <img
                                src={image}
                                alt={`Medicine ${index + 1}`}
                                className="image-preview"
                              />
                            )}
                          </div>
                        ))}
                      </div>

                      <div className="form-section-title">
                        <ClipboardList size={18} />
                        Additional Information
                      </div>

                      <div className="form-grid">
                        <div className="form-group full-width">
                          <label>Description</label>
                          <textarea
                            rows={3}
                            value={form.description}
                            onChange={(e) =>
                              updateField("description", e.target.value)
                            }
                            placeholder="Medicine description"
                          />
                        </div>

                        <div className="form-group full-width">
                          <label>Precautions</label>
                          <textarea
                            rows={3}
                            value={form.precautions}
                            onChange={(e) =>
                              updateField("precautions", e.target.value)
                            }
                            placeholder="Precautions"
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
                          onChange={(e) =>
                            setSearchText(e.target.value)
                          }
                          placeholder="Search medicine, company..."
                        />
                      </div>

                      <select
                        value={filterCategory}
                        onChange={(e) =>
                          setFilterCategory(e.target.value)
                        }
                      >
                        <option>All Categories</option>

                        {mainCategories.map((category) => (
                          <option key={category}>{category}</option>
                        ))}
                      </select>
                    </div>

                    {loading ? (
                      <div className="empty-state">
                        Loading medicines...
                      </div>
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
                              <th>Price</th>
                              <th>MRP</th>
                              <th>Stock</th>
                              <th>Actions</th>
                            </tr>
                          </thead>

                          <tbody>
                            {filteredMedicines.map((medicine, index) => (
                              <tr
                                key={
                                  medicine._id ||
                                  medicine.id ||
                                  index
                                }
                              >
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
                                <td>₹{medicine.mrp}</td>

                                <td>
                                  <span
                                    className={
                                      Number(medicine.stock) < 10
                                        ? "stock-low"
                                        : "stock-good"
                                    }
                                  >
                                    {medicine.stock}
                                  </span>
                                </td>

                                <td>
                                  <div className="action-buttons">
                                    <button
                                      className="edit-btn"
                                      title="Edit"
                                      onClick={() =>
                                        openEditForm(medicine)
                                      }
                                    >
                                      <Pencil size={17} />
                                    </button>

                                    <button
                                      className="delete-btn"
                                      title="Delete"
                                      onClick={() =>
                                        handleDeleteMedicine(medicine)
                                      }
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
                      Showing {filteredMedicines.length} of{" "}
                      {medicines.length} medicines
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
                    <p>
                      Available categories and subcategories
                    </p>
                  </div>
                </div>

                <div className="category-grid">
                  {Object.entries(categoryData).map(
                    ([category, subcategories]) => (
                      <div
                        className="section-card category-card"
                        key={category}
                      >
                        <div className="category-card-icon">
                          <Box size={24} />
                        </div>

                        <h3>{category}</h3>
                        <p>
                          {subcategories.length} Subcategories
                        </p>

                        <div className="subcategory-list">
                          {subcategories.map((subcategory) => (
                            <span key={subcategory}>
                              {subcategory}
                            </span>
                          ))}
                        </div>
                      </div>
                    )
                  )}
                </div>
              </>
            )}

            {/* OTHER PAGES */}

            {["Orders", "Customers", "Analytics", "Settings"].includes(
              activePage
            ) && (
              <div className="section-card empty-state">
                <Settings size={35} />
                <h3>{activePage}</h3>
                <p>
                  This section is not connected to the backend yet.
                </p>
              </div>
            )}

          </div>
        </main>
      </div>
    </>
  );
}

