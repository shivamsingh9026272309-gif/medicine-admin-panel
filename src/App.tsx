
import React, { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Activity, Bell, Box, ChartNoAxesCombined, ChevronRight,
  ClipboardList, LayoutDashboard, LogOut, Menu, Package,
  Pencil, Pill, Plus, RefreshCw, Search, Settings, Trash2,
  Users, X, Image as ImageIcon, AlertCircle, CheckCircle2,
  TrendingUp,
} from "lucide-react";
import "./App.css";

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

// ========================================
// TOKEN HELPERS
// ========================================

function cleanToken(value: string): string {
  return value
    .trim()
    .replace(/^Bearer\s+/i, "")
    .replace(/^["']|["']$/g, "");
}

function getCleanToken(): string {
  return cleanToken(localStorage.getItem(TOKEN_KEY) || "");
}

function saveToken(value: string) {
  const token = cleanToken(value);

  if (!token || token.split(".").length !== 3) {
    throw new Error("Invalid token received. Please login again.");
  }

  localStorage.setItem(TOKEN_KEY, token);
}

class AuthenticationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthenticationError";
  }
}

// ========================================
// VERIFY ADMIN TOKEN
// ========================================

async function verifyAdminToken(
  tokenValue: string
): Promise<boolean> {
  try {
    const cleanTokenValue = cleanToken(tokenValue);

    if (cleanTokenValue.split(".").length !== 3) {
      return false;
    }

    const response = await fetch(
      `${API_BASE_URL}/api/auth/verify`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${cleanTokenValue}`,
          "Content-Type": "application/json",
        },
      }
    );

    const data = await response.json().catch(() => ({}));

    return (
      response.ok &&
      data.success === true &&
      data.user?.role === "admin"
    );
  } catch {
    return false;
  }
}

// ========================================
// API HELPER
// ========================================

async function apiRequest(
  endpoint: string,
  options: RequestInit = {},
  tokenValue = ""
) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) || {}),
  };

  const validToken = cleanToken(tokenValue);

  if (validToken) {
    headers.Authorization = `Bearer ${validToken}`;
  }

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      "Server se connection nahi ho pa raha. Internet check karein."
    );
  }

  const data = await response.json().catch(() => ({}));

  if (
    (response.status === 401 || response.status === 403) &&
    validToken
  ) {
    localStorage.removeItem(TOKEN_KEY);

    throw new AuthenticationError(
      data.message || "Invalid or expired token. Please login again."
    );
  }

  if (!response.ok || data.success === false) {
    throw new Error(
      data.message || `Request failed (${response.status})`
    );
  }

  return data;
}

// ========================================
// RESPONSE HELPERS
// ========================================

function extractMedicines(data: any): Medicine[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.medicines)) return data.medicines;
  if (Array.isArray(data?.data?.medicines)) return data.data.medicines;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

// ========================================
// MAIN APP
// ========================================

export default function App() {

  // ========================================
  // AUTHENTICATION STATES
  // ========================================

  const [token, setToken] = useState("");
  const [authChecking, setAuthChecking] = useState(true);

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  // ========================================
  // APP STATES
  // ========================================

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

  // ========================================
  // LOAD MEDICINES
  // ========================================

  const loadMedicines = async (authToken = token) => {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest(
        "/api/medicines",
        {},
        authToken
      );

      setMedicines(extractMedicines(data));

    } catch (err) {

      if (err instanceof AuthenticationError) {
        localStorage.removeItem(TOKEN_KEY);
        setToken("");
        setMedicines([]);
        setShowForm(false);
      }

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load medicines."
      );

    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // CHECK SAVED ADMIN TOKEN
  // ========================================

  useEffect(() => {
    let active = true;

    const checkSavedToken = async () => {
      const savedToken = getCleanToken();

      if (!savedToken) {
        if (active) {
          setAuthChecking(false);
        }
        return;
      }

      const valid = await verifyAdminToken(savedToken);

      if (!active) return;

      if (valid) {
        setToken(savedToken);

        await loadMedicines(savedToken);

      } else {
        localStorage.removeItem(TOKEN_KEY);

        setToken("");

        setError(
          "Invalid or expired token. Please login again."
        );
      }

      if (active) {
        setAuthChecking(false);
      }
    };

    void checkSavedToken();

    return () => {
      active = false;
    };
  }, []);

  // ========================================
  // LOGIN
  // ========================================

  const handleLogin = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    try {
      setLoading(true);
      setError("");
      setSuccess("");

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

      const receivedToken = data.token || data.data?.token;
      const user = data.user || data.data?.user;

      if (!receivedToken) {
        throw new Error(
          "Backend did not return a token."
        );
      }

      // Admin role is mandatory

      if (user?.role !== "admin") {
        throw new Error(
          "Only admin users can access this panel."
        );
      }

      // VERIFY TOKEN BEFORE SAVING

      const valid = await verifyAdminToken(receivedToken);

      if (!valid) {
        throw new Error(
          "Invalid token. Admin login verification failed."
        );
      }

      // SAVE ONLY VERIFIED TOKEN

      saveToken(receivedToken);

      const verifiedToken = getCleanToken();

      setToken(verifiedToken);

      setPassword("");
      setPhone("");

      setError("");
      setSuccess("Admin login successful!");

      await loadMedicines(verifiedToken);

    } catch (err) {

      localStorage.removeItem(TOKEN_KEY);

      setToken("");
      setMedicines([]);

      setError(
        err instanceof Error
          ? err.message
          : "Login failed."
      );

    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // HANDLE INVALID TOKEN
  // ========================================

  const handleRequestError = (err: unknown) => {

    if (err instanceof AuthenticationError) {

      localStorage.removeItem(TOKEN_KEY);

      setToken("");
      setMedicines([]);
      setShowForm(false);

      setError(
        `${err.message} Please login again with your admin account.`
      );

      return;
    }

    setError(
      err instanceof Error
        ? err.message
        : "Something went wrong."
    );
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
    setPassword("");
  };

  // ========================================
  // FORM HELPERS
  // ========================================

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

  const handleImageChange = (
    index: number,
    value: string
  ) => {
    const images = [...form.images];

    images[index] = value;

    setForm((previous) => ({
      ...previous,
      images,
    }));
  };

  // ========================================
  // OPEN ADD FORM
  // ========================================

  const openAddForm = () => {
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

  // ========================================
  // OPEN EDIT FORM
  // ========================================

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

  // ========================================
  // SAVE MEDICINE
  // ========================================

  const handleSaveMedicine = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const currentToken = getCleanToken();

      if (!currentToken) {
        throw new AuthenticationError(
          "Admin token not found. Please login again."
        );
      }

      if (currentToken.split(".").length !== 3) {
        localStorage.removeItem(TOKEN_KEY);
        setToken("");

        throw new Error(
          "Invalid token format. Please login again."
        );
      }

      if (!form.name.trim()) {
        throw new Error(
          "Medicine name is required."
        );
      }

      if (!form.category) {
        throw new Error(
          "Please select a main category."
        );
      }

      if (!form.subcategory) {
        throw new Error(
          "Please select a subcategory."
        );
      }

      if (
        !categoryData[form.category]?.includes(
          form.subcategory
        )
      ) {
        throw new Error(
          "Invalid subcategory selected."
        );
      }

      if (
        Number(form.price) < 0 ||
        Number(form.mrp) < 0
      ) {
        throw new Error(
          "Price cannot be negative."
        );
      }

      if (Number(form.stock) < 0) {
        throw new Error(
          "Stock cannot be negative."
        );
      }

      const payload = {
        ...form,

        name: form.name.trim(),
        genericName: form.genericName.trim(),
        brand: form.brand.trim(),
        company: form.company.trim(),

        category: form.category,
        subcategory: form.subcategory,

        price: Number(form.price),
        mrp: Number(form.mrp),
        stock: Number(form.stock),

        images: form.images
          .map((image) => image.trim())
          .filter(Boolean),
      };

      const endpoint = editingId
        ? `/api/medicines/${editingId}`
        : "/api/medicines";

      const method = editingId
        ? "PUT"
        : "POST";

      await apiRequest(
        endpoint,
        {
          method,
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

  // ========================================
  // DELETE MEDICINE
  // ========================================

  const handleDeleteMedicine = async (
    medicine: Medicine
  ) => {
    const id = medicine._id || medicine.id;

    if (!id) {
      setError("Medicine ID not found.");
      return;
    }

    if (
      !window.confirm(
        `Are you sure you want to delete "${medicine.name}"?`
      )
    ) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      const currentToken = getCleanToken();

      if (!currentToken) {
        throw new AuthenticationError(
          "Admin token not found. Please login again."
        );
      }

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

  // ========================================
  // SEARCH AND FILTER
  // ========================================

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

  // ========================================
  // DASHBOARD STATS
  // ========================================

  const totalMedicines = medicines.length;

  const totalStock = medicines.reduce(
    (total, medicine) =>
      total + Number(medicine.stock || 0),
    0
  );

  const lowStock = medicines.filter(
    (medicine) =>
      Number(medicine.stock || 0) < 10
  ).length;

  const totalValue = medicines.reduce(
    (total, medicine) =>
      total +
      Number(medicine.price || 0) *
        Number(medicine.stock || 0),
    0
  );

  // ========================================
  // AUTH CHECKING SCREEN
  // ========================================

  if (authChecking) {
    return (
      <div className="login-page">
        <div className="login-card">
          <h2>PharmaGo Admin</h2>
          <p>Verifying admin access...</p>
        </div>
      </div>
    );
  }

  // ========================================
  // LOGIN SCREEN
  // ========================================

  if (!token) {
    return (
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

            <label>Phone Number</label>

            <input
              type="tel"
              value={phone}
              onChange={(e) =>
                setPhone(e.target.value)
              }
              placeholder="Enter admin phone number"
              required
            />

            <label>Password</label>

            <input
              type="password"
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
              placeholder="Enter admin password"
              required
            />

            <button
              type="submit"
              className="primary-btn login-btn"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : "Login"}
            </button>

          </form>

          <small>
            PharmaGo Pharmacy Management System
          </small>

        </div>
      </div>
    );
  }

  // ========================================
  // ADMIN PANEL
  // ========================================

  return (
    <div className="admin-layout">

      {/* SIDEBAR */}

      <aside
        className={`sidebar ${
          sidebarOpen ? "sidebar-open" : ""
        }`}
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

          {[
            {
              name: "Dashboard",
              icon: LayoutDashboard,
            },
            {
              name: "Medicines",
              icon: Pill,
            },
            {
              name: "Categories",
              icon: Box,
            },
            {
              name: "Orders",
              icon: ClipboardList,
            },
            {
              name: "Customers",
              icon: Users,
            },
            {
              name: "Analytics",
              icon: ChartNoAxesCombined,
            },
            {
              name: "Settings",
              icon: Settings,
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`sidebar-link ${
                  activePage === item.name
                    ? "active"
                    : ""
                }`}
                onClick={() => {
                  setActivePage(item.name);
                  setShowForm(false);
                  setSidebarOpen(false);
                }}
              >
                <Icon size={19} />

                <span>{item.name}</span>

                <ChevronRight
                  size={15}
                  className="link-arrow"
                />
              </button>
            );
          })}

        </div>

        <div className="sidebar-bottom">

          <div className="admin-profile">

            <div className="profile-avatar">A</div>

            <div>
              <strong>Admin</strong>
              <small>Administrator</small>
            </div>

          </div>

          <button
            className="logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            Logout
          </button>

        </div>

      </aside>

      {/* MAIN CONTENT */}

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
              <p>Welcome to PharmaGo Admin Panel</p>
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

            <button
              className="icon-btn"
              title="Notifications"
            >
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
                  <h1>Dashboard Overview</h1>

                  <p>
                    Monitor your pharmacy inventory and performance.
                  </p>
                </div>

                <button
                  className="primary-btn"
                  onClick={openAddForm}
                >
                  <Plus size={18} />
                  Add Medicine
                </button>

              </div>

              <div className="stats-grid">

                <div className="stat-card">
                  <div className="stat-icon purple">
                    <Pill size={23} />
                  </div>

                  <div>
                    <span>Total Medicines</span>
                    <h2>{totalMedicines}</h2>
                    <small>Available products</small>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon blue">
                    <Package size={23} />
                  </div>

                  <div>
                    <span>Total Stock</span>
                    <h2>{totalStock}</h2>
                    <small>Units in inventory</small>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon orange">
                    <AlertCircle size={23} />
                  </div>

                  <div>
                    <span>Low Stock</span>
                    <h2>{lowStock}</h2>
                    <small>Products below 10 units</small>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon green">
                    <TrendingUp size={23} />
                  </div>

                  <div>
                    <span>Inventory Value</span>

                    <h2>
                      ₹{totalValue.toLocaleString("en-IN")}
                    </h2>

                    <small>Based on selling price</small>
                  </div>
                </div>

              </div>

              <div className="section-card">

                <div className="section-header">

                  <div>
                    <h3>Recent Medicines</h3>
                    <p>Your medicine inventory</p>
                  </div>

                  <button
                    className="outline-btn"
                    onClick={() =>
                      setActivePage("Medicines")
                    }
                  >
                    View All
                    <ChevronRight size={17} />
                  </button>

                </div>

                {loading ? (
                  <div className="empty-state">
                    Loading medicines...
                  </div>

                ) : medicines.length === 0 ? (

                  <div className="empty-state">
                    <Package size={35} />

                    <h3>No medicines found</h3>

                    <p>
                      Add your first medicine to get started.
                    </p>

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
                        </tr>
                      </thead>

                      <tbody>
                        {medicines
                          .slice(0, 5)
                          .map((medicine, index) => (

                            <tr
                              key={
                                medicine._id ||
                                medicine.id ||
                                index
                              }
                            >
                              <td>
                                <strong>
                                  {medicine.name}
                                </strong>

                                <small>
                                  {medicine.company}
                                </small>
                              </td>

                              <td>
                                {medicine.category}

                                <small>
                                  {medicine.subcategory}
                                </small>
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

                            </tr>

                          ))}
                      </tbody>

                    </table>
                  </div>

                )}

              </div>

            </>
          )}

          {/* MEDICINES */}

          {activePage === "Medicines" && (
            <>

              <div className="page-heading">

                <div>
                  <h1>Medicine Inventory</h1>

                  <p>
                    Add, edit and manage pharmacy medicines.
                  </p>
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

                <div className="section-card medicine-form-card">

                  <div className="section-header">

                    <div>
                      <h3>
                        {editingId
                          ? "Edit Medicine"
                          : "Add New Medicine"}
                      </h3>

                      <p>
                        Enter complete medicine details below.
                      </p>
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
                          placeholder="Enter medicine name"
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
                          placeholder="Enter generic name"
                        />
                      </div>

                      <div className="form-group">
                        <label>Brand</label>

                        <input
                          value={form.brand}
                          onChange={(e) =>
                            updateField("brand", e.target.value)
                          }
                          placeholder="Enter brand"
                        />
                      </div>

                      <div className="form-group">
                        <label>Company</label>

                        <input
                          value={form.company}
                          onChange={(e) =>
                            updateField("company", e.target.value)
                          }
                          placeholder="Enter company name"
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
                            <option
                              key={category}
                              value={category}
                            >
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
                            updateField(
                              "subcategory",
                              e.target.value
                            )
                          }
                          disabled={!form.category}
                          required
                        >
                          <option value="">
                            {form.category
                              ? "Select Subcategory"
                              : "First select Main Category"}
                          </option>

                          {(categoryData[form.category] || [])
                            .map((subcategory) => (

                              <option
                                key={subcategory}
                                value={subcategory}
                              >
                                {subcategory}
                              </option>

                            ))}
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
                            updateField(
                              "price",
                              Number(e.target.value)
                            )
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
                            updateField(
                              "mrp",
                              Number(e.target.value)
                            )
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
                            updateField(
                              "stock",
                              Number(e.target.value)
                            )
                          }
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label>Pack Size</label>

                        <input
                          value={form.packSize}
                          onChange={(e) =>
                            updateField(
                              "packSize",
                              e.target.value
                            )
                          }
                          placeholder="e.g. 10 Tablets"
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
                            updateField(
                              "batchNumber",
                              e.target.value
                            )
                          }
                          placeholder="Enter batch number"
                        />
                      </div>

                      <div className="form-group">
                        <label>Expiry Date</label>

                        <input
                          type="date"
                          value={form.expiryDate}
                          onChange={(e) =>
                            updateField(
                              "expiryDate",
                              e.target.value
                            )
                          }
                        />
                      </div>

                      <div className="form-group">
                        <label>Composition</label>

                        <input
                          value={form.composition}
                          onChange={(e) =>
                            updateField(
                              "composition",
                              e.target.value
                            )
                          }
                          placeholder="Enter composition"
                        />
                      </div>

                      <div className="form-group">
                        <label>Dosage</label>

                        <input
                          value={form.dosage}
                          onChange={(e) =>
                            updateField(
                              "dosage",
                              e.target.value
                            )
                          }
                          placeholder="Enter dosage information"
                        />
                      </div>

                    </div>

                    <div className="form-section-title">
                      <ImageIcon size={18} />
                      Medicine Images
                    </div>

                    <div className="form-grid">

                      {form.images.map((image, index) => (

                        <div
                          className="form-group"
                          key={index}
                        >
                          <label>
                            Image URL {index + 1}
                          </label>

                          <input
                            type="url"
                            value={image}
                            onChange={(e) =>
                              handleImageChange(
                                index,
                                e.target.value
                              )
                            }
                            placeholder="https://example.com/image.jpg"
                          />

                          {image && (
                            <img
                              src={image}
                              alt={`Medicine ${index + 1}`}
                              className="image-preview"
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                              }}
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
                          value={form.description}
                          onChange={(e) =>
                            updateField(
                              "description",
                              e.target.value
                            )
                          }
                          placeholder="Enter medicine description"
                          rows={3}
                        />
                      </div>

                      <div className="form-group full-width">
                        <label>Precautions</label>

                        <textarea
                          value={form.precautions}
                          onChange={(e) =>
                            updateField(
                              "precautions",
                              e.target.value
                            )
                          }
                          placeholder="Enter precautions"
                          rows={3}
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
                        placeholder="Search medicine, company, category..."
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
                        <option key={category}>
                          {category}
                        </option>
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

                      <p>
                        Try changing your search or add a new medicine.
                      </p>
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

                          {filteredMedicines.map(
                            (medicine, index) => (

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
                                      <strong>
                                        {medicine.name}
                                      </strong>

                                      <small>
                                        {medicine.company}
                                      </small>
                                    </div>

                                  </div>
                                </td>

                                <td>
                                  <strong>
                                    {medicine.category}
                                  </strong>

                                  <small>
                                    {medicine.subcategory}
                                  </small>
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

                            )
                          )}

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
                    Available main categories and their subcategories.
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
                        <Box size={23} />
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

          {[
            "Orders",
            "Customers",
            "Analytics",
            "Settings",
          ].includes(activePage) && (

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
  );
}

