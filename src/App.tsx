
import React, { useEffect, useMemo, useState } from "react";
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
  Save,
  LogOut,
  KeyRound,
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

// Public API: GET medicines
const API_URL = `${API_BASE_URL}/api/medicines`;

// Protected Admin API: POST, PUT, DELETE
const ADMIN_API_URL = `${API_BASE_URL}/api/admin/medicines`;

const TOKEN_KEY = "pharmago_admin_token";

// ==========================================
// TYPES
// ==========================================

interface Medicine {
  _id: string;
  name: string;
  genericName?: string;
  brand?: string;
  company?: string;
  category: string;
  subcategory?: string;
  price: number;
  mrp: number;
  images?: string[];
  composition?: string;
  packSize?: string;
  stock?: number;
  batchNumber?: string;
  expiryDate?: string | null;
  dosage?: string;
  precautions?: string;
  description?: string;
  isActive?: boolean;
}

interface MedicineForm {
  name: string;
  genericName: string;
  brand: string;
  company: string;
  category: string;
  subcategory: string;
  price: string;
  mrp: string;
  image1: string;
  image2: string;
  image3: string;
  composition: string;
  packSize: string;
  stock: string;
  batchNumber: string;
  expiryDate: string;
  dosage: string;
  precautions: string;
  description: string;
}

interface ApiResponse {
  success?: boolean;
  message?: string;
  medicines?: Medicine[];
  total?: number;
  count?: number;
}

const emptyMedicine: MedicineForm = {
  name: "",
  genericName: "",
  brand: "",
  company: "",
  category: "",
  subcategory: "",
  price: "",
  mrp: "",
  image1: "",
  image2: "",
  image3: "",
  composition: "",
  packSize: "",
  stock: "",
  batchNumber: "",
  expiryDate: "",
  dosage: "",
  precautions: "",
  description: "",
};

const categories = [
  "Personal Care",
  "Health Conditions",
  "Healthcare Devices",
  "Vitamins & Supplements",
  "Baby & Mom Care",
  "Medicines",
  "Other",
];

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function App() {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [form, setForm] = useState<MedicineForm>(emptyMedicine);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [token, setToken] = useState(
    () => localStorage.getItem(TOKEN_KEY) || ""
  );

  // ========================================
  // SAVE ADMIN TOKEN
  // ========================================

  const saveToken = () => {
    const cleanToken = token.trim();

    if (!cleanToken) {
      setError("Please enter your admin JWT token.");
      return;
    }

    localStorage.setItem(TOKEN_KEY, cleanToken);
    setToken(cleanToken);
    setError("");
    setSuccess("Admin token saved.");
  };

  const removeToken = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken("");
    setSuccess("Admin token removed.");
  };

  // ========================================
  // API RESPONSE HANDLER
  // ========================================

  const readResponse = async (response: Response) => {
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.message ||
        data.error ||
        `Request failed (${response.status})`
      );
    }

    return data;
  };

  // ========================================
  // FETCH MEDICINES
  // ========================================

  const fetchMedicines = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL);
      const data: ApiResponse = await readResponse(response);

      setMedicines(
        Array.isArray(data.medicines) ? data.medicines : []
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load medicines."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedicines();
  }, []);

  // ========================================
  // FORM INPUT HANDLER
  // ========================================

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // ========================================
  // RESET FORM
  // ========================================

  const resetForm = () => {
    setForm(emptyMedicine);
    setEditingId(null);
    setShowForm(false);
    setError("");
  };

  // ========================================
  // OPEN ADD MEDICINE FORM
  // ========================================

  const openAddForm = () => {
    setForm(emptyMedicine);
    setEditingId(null);
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  // ========================================
  // EDIT MEDICINE
  // ========================================

  const handleEdit = (medicine: Medicine) => {
    const images = medicine.images || [];

    setForm({
      name: medicine.name || "",
      genericName: medicine.genericName || "",
      brand: medicine.brand || "",
      company: medicine.company || "",
      category: medicine.category || "",
      subcategory: medicine.subcategory || "",
      price: String(medicine.price ?? ""),
      mrp: String(medicine.mrp ?? ""),
      image1: images[0] || "",
      image2: images[1] || "",
      image3: images[2] || "",
      composition: medicine.composition || "",
      packSize: medicine.packSize || "",
      stock: String(medicine.stock ?? ""),
      batchNumber: medicine.batchNumber || "",
      expiryDate: medicine.expiryDate
        ? medicine.expiryDate.substring(0, 10)
        : "",
      dosage: medicine.dosage || "",
      precautions: medicine.precautions || "",
      description: medicine.description || "",
    });

    setEditingId(medicine._id);
    setShowForm(true);
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ========================================
  // ADD / UPDATE MEDICINE
  // ========================================

  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!token.trim()) {
      setError(
        "Admin JWT token required. Enter your token before saving."
      );
      return;
    }

    if (
      !form.name.trim() ||
      !form.category.trim() ||
      form.price === "" ||
      form.mrp === ""
    ) {
      setError("Name, category, price and MRP are required.");
      return;
    }

    const price = Number(form.price);
    const mrp = Number(form.mrp);
    const stock = Number(form.stock || 0);

    if (
      !Number.isFinite(price) ||
      !Number.isFinite(mrp) ||
      !Number.isFinite(stock) ||
      price < 0 ||
      mrp < 0 ||
      stock < 0
    ) {
      setError("Please enter valid price, MRP and stock values.");
      return;
    }

    const images = [
      form.image1.trim(),
      form.image2.trim(),
      form.image3.trim(),
    ].filter(Boolean);

    const payload = {
      name: form.name.trim(),
      genericName: form.genericName.trim(),
      brand: form.brand.trim(),
      company: form.company.trim(),
      category: form.category.trim(),
      subcategory: form.subcategory.trim(),
      price,
      mrp,
      images,
      composition: form.composition.trim(),
      packSize: form.packSize.trim(),
      stock,
      batchNumber: form.batchNumber.trim(),
      expiryDate: form.expiryDate || null,
      dosage: form.dosage.trim(),
      precautions: form.precautions.trim(),
      description: form.description.trim(),
    };

    try {
      setSaving(true);

      const isEditing = Boolean(editingId);

      const response = await fetch(
        isEditing
          ? `${ADMIN_API_URL}/${editingId}`
          : ADMIN_API_URL,
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token.trim()}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await readResponse(response);

      setSuccess(
        data.message ||
          (isEditing
            ? "Medicine updated successfully."
            : "Medicine added successfully.")
      );

      resetForm();
      await fetchMedicines();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save medicine."
      );
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // DELETE MEDICINE
  // ========================================

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this medicine?")) {
      return;
    }

    if (!token.trim()) {
      setError("Admin JWT token required to delete medicine.");
      return;
    }

    try {
      setError("");
      setSuccess("");

      const response = await fetch(`${ADMIN_API_URL}/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token.trim()}`,
        },
      });

      const data = await readResponse(response);

      setSuccess(data.message || "Medicine deleted successfully.");

      await fetchMedicines();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete medicine."
      );
    }
  };

  // ========================================
  // SEARCH AND FILTER
  // ========================================

  const filteredMedicines = useMemo(() => {
    return medicines.filter((medicine) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        medicine.name?.toLowerCase().includes(searchText) ||
        medicine.genericName?.toLowerCase().includes(searchText) ||
        medicine.company?.toLowerCase().includes(searchText) ||
        medicine.category?.toLowerCase().includes(searchText);

      const matchesCategory =
        categoryFilter === "All" ||
        medicine.category === categoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [medicines, search, categoryFilter]);

  const totalStock = medicines.reduce(
    (total, medicine) => total + Number(medicine.stock || 0),
    0
  );

  const activeMedicines = medicines.filter(
    (medicine) => medicine.isActive !== false
  ).length;

  // ========================================
  // STYLES
  // ========================================

  const styles: Record<string, React.CSSProperties> = {
    app: {
      minHeight: "100vh",
      display: "flex",
      background: "#f5f7fb",
      color: "#263238",
      fontFamily: "Inter, Arial, sans-serif",
    },
    sidebar: {
      width: sidebarOpen ? 250 : 230,
      background: "#fff",
      borderRight: "1px solid #e8edf3",
      padding: 22,
      display: "flex",
      flexDirection: "column",
      gap: 10,
      flexShrink: 0,
    },
    logo: {
      display: "flex",
      alignItems: "center",
      gap: 10,
      fontSize: 22,
      fontWeight: 800,
      color: "#087f5b",
      marginBottom: 28,
    },
    nav: {
      display: "flex",
      alignItems: "center",
      gap: 12,
      padding: "12px 14px",
      borderRadius: 10,
      color: "#64748b",
      fontSize: 14,
      fontWeight: 600,
    },
    activeNav: {
      background: "#e8f7f1",
      color: "#087f5b",
    },
    main: {
      flex: 1,
      minWidth: 0,
      padding: 26,
    },
    header: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 14,
      flexWrap: "wrap",
      marginBottom: 26,
    },
    title: {
      fontSize: 25,
      fontWeight: 800,
      margin: 0,
    },
    muted: {
      color: "#8491a5",
      fontSize: 13,
      marginTop: 6,
    },
    button: {
      border: 0,
      borderRadius: 9,
      padding: "11px 16px",
      background: "#087f5b",
      color: "#fff",
      fontWeight: 700,
      cursor: "pointer",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    },
    secondaryButton: {
      border: "1px solid #dce4eb",
      borderRadius: 9,
      padding: "10px 14px",
      background: "#fff",
      color: "#344054",
      fontWeight: 600,
      cursor: "pointer",
      display: "inline-flex",
      alignItems: "center",
      gap: 7,
    },
    cards: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
      gap: 16,
      marginBottom: 24,
    },
    card: {
      background: "#fff",
      border: "1px solid #e8edf3",
      borderRadius: 14,
      padding: 20,
    },
    cardLabel: {
      color: "#8491a5",
      fontSize: 13,
      fontWeight: 600,
    },
    cardValue: {
      fontSize: 27,
      fontWeight: 800,
      marginTop: 12,
    },
    panel: {
      background: "#fff",
      border: "1px solid #e8edf3",
      borderRadius: 14,
      padding: 20,
      marginBottom: 22,
    },
    input: {
      width: "100%",
      boxSizing: "border-box",
      border: "1px solid #dce4eb",
      borderRadius: 8,
      padding: "11px 12px",
      fontSize: 14,
      outline: "none",
      background: "#fff",
      color: "#263238",
    },
    label: {
      display: "block",
      fontSize: 13,
      fontWeight: 700,
      marginBottom: 7,
      color: "#475569",
    },
    field: {
      minWidth: 0,
      marginBottom: 15,
    },
    formGrid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
      gap: 14,
    },
    tableWrap: {
      width: "100%",
      overflowX: "auto",
    },
    table: {
      width: "100%",
      borderCollapse: "collapse",
      minWidth: 760,
      fontSize: 13,
    },
    th: {
      textAlign: "left",
      padding: "13px 10px",
      color: "#8491a5",
      borderBottom: "1px solid #e8edf3",
      whiteSpace: "nowrap",
    },
    td: {
      padding: "13px 10px",
      borderBottom: "1px solid #f0f2f5",
      verticalAlign: "middle",
    },
    alert: {
      padding: 13,
      borderRadius: 9,
      marginBottom: 16,
      fontSize: 14,
    },
  };

  const field = (
    label: string,
    name: keyof MedicineForm,
    type = "text",
    required = false
  ) => (
    <div style={styles.field}>
      <label style={styles.label}>
        {label} {required ? "*" : ""}
      </label>
      <input
        style={styles.input}
        type={type}
        name={name}
        value={form[name]}
        onChange={handleChange}
        required={required}
      />
    </div>
  );

  // ========================================
  // UI
  // ========================================

  return (
    <div style={styles.app}>
      {/* SIDEBAR */}

      <aside
        style={{
          ...styles.sidebar,
          display: window.innerWidth < 700 && !sidebarOpen ? "none" : "flex",
        }}
      >
        <div style={styles.logo}>
          <Pill size={27} />
          PharmaGo
        </div>

        <div style={{ ...styles.nav, ...styles.activeNav }}>
          <LayoutDashboard size={18} />
          Dashboard
        </div>

        <div style={styles.nav}>
          <Package size={18} />
          Medicines
        </div>

        <div style={styles.nav}>
          <ClipboardList size={18} />
          Orders
        </div>

        <div style={styles.nav}>
          <Users size={18} />
          Customers
        </div>

        <div style={styles.nav}>
          <ChartNoAxesCombined size={18} />
          Analytics
        </div>

        <div style={styles.nav}>
          <Gift size={18} />
          Offers
        </div>

        <div style={{ ...styles.nav, marginTop: "auto" }}>
          <Settings size={18} />
          Settings
        </div>

        <div style={styles.nav}>
          <CircleHelp size={18} />
          Help
        </div>
      </aside>

      {/* MAIN */}

      <main style={styles.main}>
        <header style={styles.header}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button
              style={styles.secondaryButton}
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              <Menu size={18} />
            </button>

            <div>
              <h1 style={styles.title}>Dashboard</h1>
              <div style={styles.muted}>
                Manage your PharmaGo pharmacy
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <Bell size={20} color="#64748b" />
            <div style={{ textAlign: "right" }}>
              <strong style={{ fontSize: 13 }}>Pharmago Admin</strong>
              <div style={styles.muted}>Administrator</div>
            </div>
          </div>
        </header>

        {/* ALERTS */}

        {error && (
          <div
            style={{
              ...styles.alert,
              background: "#fff0f0",
              color: "#c62828",
            }}
          >
            {error}
          </div>
        )}

        {success && (
          <div
            style={{
              ...styles.alert,
              background: "#e9f8ef",
              color: "#16834a",
            }}
          >
            {success}
          </div>
        )}

        {/* ADMIN TOKEN */}

        <section style={styles.panel}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div>
              <strong style={{ display: "flex", gap: 8 }}>
                <KeyRound size={18} />
                Admin Authentication
              </strong>
              <p style={styles.muted}>
                Enter the JWT token received after admin login.
              </p>
            </div>

            {token && (
              <button style={styles.secondaryButton} onClick={removeToken}>
                <LogOut size={16} />
                Remove Token
              </button>
            )}
          </div>

          <div
            style={{
              display: "flex",
              gap: 10,
              flexWrap: "wrap",
              marginTop: 12,
            }}
          >
            <input
              style={{ ...styles.input, flex: 1, minWidth: 180 }}
              type="password"
              placeholder="Paste admin JWT token here"
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />

            <button style={styles.button} onClick={saveToken}>
              Save Token
            </button>
          </div>
        </section>

        {/* STAT CARDS */}

        <section style={styles.cards}>
          <div style={styles.card}>
            <div style={styles.cardLabel}>Total Medicines</div>
            <div style={styles.cardValue}>{medicines.length}</div>
            <Pill color="#087f5b" size={22} />
          </div>

          <div style={styles.card}>
            <div style={styles.cardLabel}>Active Medicines</div>
            <div style={styles.cardValue}>{activeMedicines}</div>
            <Activity color="#087f5b" size={22} />
          </div>

          <div style={styles.card}>
            <div style={styles.cardLabel}>Total Stock</div>
            <div style={styles.cardValue}>{totalStock}</div>
            <Box color="#087f5b" size={22} />
          </div>

          <div style={styles.card}>
            <div style={styles.cardLabel}>Categories</div>
            <div style={styles.cardValue}>
              {new Set(medicines.map((m) => m.category)).size}
            </div>
            <Package color="#087f5b" size={22} />
          </div>
        </section>

        {/* MEDICINE FORM */}

        {showForm && (
          <section style={styles.panel}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 20,
              }}
            >
              <h2 style={{ margin: 0, fontSize: 19 }}>
                {editingId ? "Update Medicine" : "Add New Medicine"}
              </h2>

              <button
                style={styles.secondaryButton}
                onClick={resetForm}
                type="button"
              >
                <X size={17} />
                Close
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <h3 style={{ fontSize: 14, color: "#087f5b" }}>
                Basic Information
              </h3>

              <div style={styles.formGrid}>
                {field("Medicine Name", "name", "text", true)}
                {field("Generic Name", "genericName")}
                {field("Brand", "brand")}
                {field("Company", "company")}

                <div style={styles.field}>
                  <label style={styles.label}>Category *</label>
                  <select
                    style={styles.input}
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select Category</option>
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                {field("Subcategory", "subcategory")}
              </div>

              <h3 style={{ fontSize: 14, color: "#087f5b" }}>
                Price and Stock
              </h3>

              <div style={styles.formGrid}>
                {field("Selling Price (₹)", "price", "number", true)}
                {field("MRP (₹)", "mrp", "number", true)}
                {field("Stock Quantity", "stock", "number")}
                {field("Pack Size", "packSize")}
                {field("Batch Number", "batchNumber")}
                {field("Expiry Date", "expiryDate", "date")}
              </div>

              <h3 style={{ fontSize: 14, color: "#087f5b" }}>
                Medicine Images
              </h3>

              <div style={styles.formGrid}>
                {field("Image URL 1", "image1", "url")}
                {field("Image URL 2", "image2", "url")}
                {field("Image URL 3", "image3", "url")}
              </div>

              <h3 style={{ fontSize: 14, color: "#087f5b" }}>
                Additional Details
              </h3>

              <div style={styles.formGrid}>
                {field("Composition", "composition")}
                {field("Dosage", "dosage")}
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Precautions</label>
                <textarea
                  style={{ ...styles.input, minHeight: 75 }}
                  name="precautions"
                  value={form.precautions}
                  onChange={handleChange}
                />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Description</label>
                <textarea
                  style={{ ...styles.input, minHeight: 90 }}
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                />
              </div>

              <div
                style={{
                  display: "flex",
                  gap: 10,
                  flexWrap: "wrap",
                  marginTop: 15,
                }}
              >
                <button
                  type="submit"
                  style={styles.button}
                  disabled={saving}
                >
                  <Save size={17} />
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Medicine"
                    : "Save Medicine"}
                </button>

                <button
                  type="button"
                  style={styles.secondaryButton}
                  onClick={resetForm}
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        {/* MEDICINE LIST */}

        <section style={styles.panel}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
              marginBottom: 20,
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: 19 }}>
                Medicine Inventory
              </h2>
              <p style={styles.muted}>
                View and manage all medicines
              </p>
            </div>

            <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
              <button
                style={styles.secondaryButton}
                onClick={fetchMedicines}
                disabled={loading}
              >
                <RefreshCw size={16} />
                Refresh
              </button>

              <button style={styles.button} onClick={openAddForm}>
                <Plus size={17} />
                Add Medicine
              </button>
            </div>
          </div>

          {/* SEARCH */}

          <div
            style={{
              display: "flex",
              gap: 10,
              flexWrap: "wrap",
              marginBottom: 18,
            }}
          >
            <div style={{ flex: 1, minWidth: 190, position: "relative" }}>
              <Search
                size={17}
                style={{
                  position: "absolute",
                  left: 12,
                  top: 12,
                  color: "#8491a5",
                }}
              />

              <input
                style={{ ...styles.input, paddingLeft: 38 }}
                placeholder="Search medicine, company..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              style={{ ...styles.input, width: "auto", minWidth: 170 }}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="All">All Categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          {/* TABLE */}

          {loading ? (
            <div style={{ padding: 35, textAlign: "center" }}>
              Loading medicines...
            </div>
          ) : filteredMedicines.length === 0 ? (
            <div style={{ padding: 35, textAlign: "center" }}>
              <ImageIcon
                size={35}
                color="#a0aab8"
                style={{ marginBottom: 10 }}
              />
              <div style={{ fontWeight: 700 }}>
                No medicines found
              </div>
              <p style={styles.muted}>
                Add a medicine or change your search.
              </p>
            </div>
          ) : (
            <div style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>Medicine</th>
                    <th style={styles.th}>Company</th>
                    <th style={styles.th}>Category</th>
                    <th style={styles.th}>Price</th>
                    <th style={styles.th}>MRP</th>
                    <th style={styles.th}>Stock</th>
                    <th style={styles.th}>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredMedicines.map((medicine) => (
                    <tr key={medicine._id}>
                      <td style={styles.td}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                          }}
                        >
                          {medicine.images?.[0] ? (
                            <img
                              src={medicine.images[0]}
                              alt={medicine.name}
                              style={{
                                width: 43,
                                height: 43,
                                objectFit: "cover",
                                borderRadius: 8,
                                border: "1px solid #eee",
                              }}
                            />
                          ) : (
                            <div
                              style={{
                                width: 43,
                                height: 43,
                                background: "#e8f7f1",
                                color: "#087f5b",
                                borderRadius: 8,
                                display: "grid",
                                placeItems: "center",
                              }}
                            >
                              <Pill size={21} />
                            </div>
                          )}

                          <div>
                            <strong>{medicine.name}</strong>
                            <div style={styles.muted}>
                              {medicine.genericName || ""}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td style={styles.td}>
                        {medicine.company || medicine.brand || "-"}
                      </td>

                      <td style={styles.td}>{medicine.category}</td>

                      <td style={styles.td}>
                        ₹{medicine.price}
                      </td>

                      <td style={styles.td}>
                        ₹{medicine.mrp}
                      </td>

                      <td style={styles.td}>
                        {medicine.stock ?? 0}
                      </td>

                      <td style={styles.td}>
                        <div style={{ display: "flex", gap: 8 }}>
                          <button
                            title="Edit"
                            style={{
                              ...styles.secondaryButton,
                              padding: 8,
                              color: "#087f5b",
                            }}
                            onClick={() => handleEdit(medicine)}
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            title="Delete"
                            style={{
                              ...styles.secondaryButton,
                              padding: 8,
                              color: "#dc3545",
                            }}
                            onClick={() => handleDelete(medicine._id)}
                          >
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

          <div style={{ ...styles.muted, marginTop: 15 }}>
            Showing {filteredMedicines.length} of {medicines.length} medicines
          </div>
        </section>

        <footer
          style={{
            textAlign: "center",
            color: "#9aa5b5",
            fontSize: 12,
            padding: 15,
          }}
        >
          © {new Date().getFullYear()} PharmaGo Admin Panel
        </footer>
      </main>
    </div>
  );
}
