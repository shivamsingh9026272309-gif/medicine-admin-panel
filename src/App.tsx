
import React, { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Activity, Bell, Box, ChartNoAxesCombined, ChevronRight,
  ClipboardList, LayoutDashboard, Menu, Package, Pencil, Pill,
  Plus, Search, Settings, Trash2, Users, X, RefreshCw,
  Image as ImageIcon, AlertCircle, CheckCircle2, TrendingUp,
} from "lucide-react";
import "./App.css";

// ========================================
// API CONFIGURATION
// ========================================

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const API_URL = `${API_BASE_URL}/api/medicines`;

// ========================================
// TYPES
// ========================================

interface Medicine {
  _id?: string;
  id?: string;
  name: string;
  genericName?: string;
  company?: string;
  category?: string;
  subcategory?: string;
  price?: number;
  mrp?: number;
  images?: string[];
  image?: string;
  composition?: string;
  packSize?: string;
  stock?: number;
  batchNumber?: string;
  expiryDate?: string | null;
  dosage?: string;
  precautions?: string;
  description?: string;
  status?: string;
  isActive?: boolean;
  createdAt?: string;
}

interface MedicineForm {
  name: string;
  genericName: string;
  company: string;
  category: string;
  subcategory: string;
  price: string;
  mrp: string;
  images: string[];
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
  medicine?: Medicine;
  data?: Medicine[] | { medicines?: Medicine[] };
}

type PageName = "Dashboard" | "Medicines" | "Inventory" | "Orders" | "Customers" | "Reports" | "Settings";

const CATEGORY_DATA: Record<string, string[]> = {
  "Personal Care": [
    "Baby & Mom Care", "Bone & Joint", "Hair Care",
    "Skin Care", "Body Care", "Sexual Wellness",
  ],
  "Health Conditions": [
    "Digestive Care", "Pain Relief", "Respiratory Care", "Stomach Care",
  ],
  "Healthcare Devices": [
    "BP Monitor", "Nebulizer", "Thermometer", "Supports",
  ],
  "Vitamins & Supplements": [
    "Baby Care", "Calcium", "Supplement Powder", "Vitamin A To Z",
  ],
};

const EMPTY_FORM: MedicineForm = {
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
  description: "",
};

const NAV_ITEMS: { name: PageName; icon: React.ElementType }[] = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Medicines", icon: Pill },
  { name: "Inventory", icon: Box },
  { name: "Orders", icon: ClipboardList },
  { name: "Customers", icon: Users },
  { name: "Reports", icon: ChartNoAxesCombined },
  { name: "Settings", icon: Settings },
];

function getId(item: Medicine): string {
  return String(item._id || item.id || "");
}

function getImages(item: Medicine): string[] {
  if (Array.isArray(item.images) && item.images.length) return item.images;
  return item.image ? [item.image] : [];
}

async function parseResponse(response: Response): Promise<ApiResponse> {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as ApiResponse;
  } catch {
    throw new Error("Server returned an invalid response.");
  }
}

function getList(data: ApiResponse): Medicine[] {
  if (Array.isArray(data.medicines)) return data.medicines;
  if (Array.isArray(data.data)) return data.data;
  if (data.data && !Array.isArray(data.data) && Array.isArray(data.data.medicines)) {
    return data.data.medicines;
  }
  return [];
}

function formatDate(date?: string | null): string {
  if (!date) return "—";
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleDateString("en-IN");
}

// ========================================
// APP
// ========================================

export default function App() {
  const [page, setPage] = useState<PageName>("Dashboard");
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<MedicineForm>(EMPTY_FORM);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const showNotice = (type: "success" | "error", text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => setNotice(null), 4000);
  };

  // ----------------------------------------
  // FETCH MEDICINES
  // ----------------------------------------

  const fetchMedicines = async () => {
    setLoading(true);
    try {
      const response = await fetch(API_URL);
      const result = await parseResponse(response);

      if (!response.ok) {
        throw new Error(result.message || `Server error: ${response.status}`);
      }

      setMedicines(getList(result));
    } catch (error) {
      showNotice(
        "error",
        error instanceof Error ? error.message : "Could not load medicines."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchMedicines();
  }, []);

  // ----------------------------------------
  // STATS
  // ----------------------------------------

  const totalStock = medicines.reduce(
    (total, item) => total + Number(item.stock || 0), 0
  );

  const lowStock = medicines.filter(
    (item) => Number(item.stock || 0) <= 10
  ).length;

  const totalValue = medicines.reduce(
    (total, item) => total + Number(item.price || 0) * Number(item.stock || 0), 0
  );

  const filteredMedicines = useMemo(() => {
    const term = search.trim().toLowerCase();

    return medicines.filter((item) => {
      const matchesSearch =
        !term ||
        item.name.toLowerCase().includes(term) ||
        (item.genericName || "").toLowerCase().includes(term) ||
        (item.company || "").toLowerCase().includes(term);

      const matchesCategory =
        categoryFilter === "All" || item.category === categoryFilter;

      const matchesInventory =
        page !== "Inventory" || Number(item.stock || 0) <= 10;

      return matchesSearch && matchesCategory && matchesInventory;
    });
  }, [medicines, search, categoryFilter, page]);

  // ----------------------------------------
  // FORM HELPERS
  // ----------------------------------------

  const updateField = (field: keyof MedicineForm, value: string) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const updateImage = (index: number, value: string) => {
    setForm((previous) => ({
      ...previous,
      images: previous.images.map((image, i) => i === index ? value : image),
    }));
  };

  const openAddModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (item: Medicine) => {
    setEditingId(getId(item));
    setForm({
      name: item.name || "",
      genericName: item.genericName || "",
      company: item.company || "",
      category: item.category || "",
      subcategory: item.subcategory || "",
      price: String(item.price ?? ""),
      mrp: String(item.mrp ?? ""),
      images: [...getImages(item), "", "", ""].slice(0, 3),
      composition: item.composition || "",
      packSize: item.packSize || "",
      stock: String(item.stock ?? ""),
      batchNumber: item.batchNumber || "",
      expiryDate: item.expiryDate ? item.expiryDate.slice(0, 10) : "",
      dosage: item.dosage || "",
      precautions: item.precautions || "",
      description: item.description || "",
    });
    setModalOpen(true);
  };

  // ----------------------------------------
  // ADD / UPDATE MEDICINE
  // ----------------------------------------

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.name.trim() || !form.category || !form.price || !form.mrp) {
      showNotice("error", "Please fill all required fields.");
      return;
    }

    const price = Number(form.price);
    const mrp = Number(form.mrp);
    const stock = Number(form.stock || 0);

    if (!Number.isFinite(price) || !Number.isFinite(mrp) || price < 0 || mrp < 0) {
      showNotice("error", "Enter valid medicine prices.");
      return;
    }

    if (!Number.isFinite(stock) || stock < 0) {
      showNotice("error", "Enter a valid stock quantity.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      genericName: form.genericName.trim(),
      company: form.company.trim(),
      category: form.category,
      subcategory: form.subcategory,
      price,
      mrp,
      images: form.images.map((image) => image.trim()).filter(Boolean),
      composition: form.composition.trim(),
      packSize: form.packSize.trim(),
      stock,
      batchNumber: form.batchNumber.trim(),
      expiryDate: form.expiryDate || null,
      dosage: form.dosage.trim(),
      precautions: form.precautions.trim(),
      description: form.description.trim(),
    };

    setSaving(true);

    try {
      const isEditing = Boolean(editingId);
      const response = await fetch(
        isEditing ? `${API_URL}/${editingId}` : API_URL,
        {
          method: isEditing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const result = await parseResponse(response);

      if (!response.ok || result.success === false) {
        throw new Error(result.message || `Could not save medicine (${response.status}).`);
      }

      setModalOpen(false);
      setForm(EMPTY_FORM);
      setEditingId(null);
      showNotice("success", isEditing ? "Medicine updated successfully." : "Medicine added successfully.");
      await fetchMedicines();
    } catch (error) {
      showNotice(
        "error",
        error instanceof Error ? error.message : "Failed to save medicine."
      );
    } finally {
      setSaving(false);
    }
  };

  // ----------------------------------------
  // DELETE MEDICINE
  // ----------------------------------------

  const handleDelete = async (item: Medicine) => {
    const id = getId(item);

    if (!id) {
      showNotice("error", "Medicine ID is missing.");
      return;
    }

    if (!window.confirm(`Delete "${item.name}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
      const result = await parseResponse(response);

      if (!response.ok) {
        throw new Error(result.message || "Could not delete medicine.");
      }

      showNotice("success", "Medicine deleted successfully.");
      await fetchMedicines();
    } catch (error) {
      showNotice(
        "error",
        error instanceof Error ? error.message : "Delete failed."
      );
    }
  };

  // ----------------------------------------
  // MEDICINE TABLE
  // ----------------------------------------

  const renderMedicineTable = () => (
    <div className="table-card">
      <div className="table-toolbar">
        <div>
          <h3>{page === "Inventory" ? "Low Stock Medicines" : "All Medicines"}</h3>
          <p>{filteredMedicines.length} medicines found</p>
        </div>
        <div className="toolbar-actions">
          <div className="search-box">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search medicine..."
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="Filter by category"
          >
            <option value="All">All Categories</option>
            {Object.keys(CATEGORY_DATA).map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
          <button className="icon-button" onClick={() => void fetchMedicines()} title="Refresh">
            <RefreshCw size={17} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="empty-state"><RefreshCw className="spin" size={25} /><p>Loading medicines...</p></div>
      ) : filteredMedicines.length === 0 ? (
        <div className="empty-state">
          <Package size={36} />
          <h3>No medicines found</h3>
          <p>Add your first medicine or change the search filter.</p>
          <button className="primary-button" onClick={openAddModal}>
            <Plus size={17} /> Add Medicine
          </button>
        </div>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Medicine</th>
                <th>Category</th>
                <th>Price / MRP</th>
                <th>Stock</th>
                <th>Expiry</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMedicines.map((item) => {
                const images = getImages(item);
                const stock = Number(item.stock || 0);
                return (
                  <tr key={getId(item)}>
                    <td>
                      <div className="medicine-cell">
                        {images[0] ? (
                          <img src={images[0]} alt={item.name} onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }} />
                        ) : (
                          <div className="medicine-placeholder"><Pill size={20} /></div>
                        )}
                        <div>
                          <strong>{item.name}</strong>
                          <small>{item.genericName || item.company || "—"}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span>{item.category || "—"}</span>
                      <small className="sub-text">{item.subcategory || ""}</small>
                    </td>
                    <td>
                      <strong>₹{Number(item.price || 0).toFixed(2)}</strong>
                      <small className="sub-text">MRP ₹{Number(item.mrp || 0).toFixed(2)}</small>
                    </td>
                    <td>
                      <span className={stock <= 10 ? "stock-low" : "stock-good"}>{stock}</span>
                    </td>
                    <td>{formatDate(item.expiryDate)}</td>
                    <td>
                      <span className={`status-pill ${stock <= 0 ? "status-out" : stock <= 10 ? "status-low" : "status-active"}`}>
                        {stock <= 0 ? "Out of stock" : stock <= 10 ? "Low stock" : "In stock"}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button className="edit-button" onClick={() => openEditModal(item)} title="Edit">
                          <Pencil size={16} />
                        </button>
                        <button className="delete-button" onClick={() => void handleDelete(item)} title="Delete">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  // ========================================
  // MAIN UI
  // ========================================

  return (
    <div className="admin-layout">
      {sidebarOpen && <button className="sidebar-overlay" onClick={() => setSidebarOpen(false)} aria-label="Close menu" />}

      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon"><Activity size={24} /></div>
          <div><strong>Pharmago</strong><small>ADMIN PANEL</small></div>
          <button className="close-sidebar" onClick={() => setSidebarOpen(false)}><X size={20} /></button>
        </div>

        <div className="nav-label">MAIN MENU</div>
        <nav>
          {NAV_ITEMS.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={`nav-item ${page === name ? "nav-active" : ""}`}
              onClick={() => {
                setPage(name);
                setSidebarOpen(false);
              }}
            >
              <Icon size={19} />
              <span>{name}</span>
              {page === name && <ChevronRight size={16} />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="support-card">
            <div className="support-icon"><Bell size={18} /></div>
            <strong>Need help?</strong>
            <p>Manage your pharmacy with ease.</p>
          </div>
          <div className="admin-profile">
            <div className="avatar">P</div>
            <div><strong>Pharmago Admin</strong><small>Administrator</small></div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button className="menu-button" onClick={() => setSidebarOpen(true)}><Menu size={22} /></button>
            <div>
              <h1>{page}</h1>
              <p>Welcome back to Pharmago</p>
            </div>
          </div>
          <div className="topbar-right">
            <span className="connection-dot" />
            <span className="connection-text">Admin Panel</span>
            <div className="top-avatar">P</div>
          </div>
        </header>

        {notice && (
          <div className={`notice ${notice.type}`}>
            {notice.type === "success" ? <CheckCircle2 size={19} /> : <AlertCircle size={19} />}
            <span>{notice.text}</span>
            <button onClick={() => setNotice(null)}><X size={17} /></button>
          </div>
        )}

        <section className="page-content">
          {page === "Dashboard" && (
            <>
              <div className="welcome-row">
                <div>
                  <h2>Dashboard Overview</h2>
                  <p>Here is what's happening in your pharmacy today.</p>
                </div>
                <button className="primary-button" onClick={openAddModal}><Plus size={18} /> Add Medicine</button>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon purple"><Pill size={22} /></div>
                  <span>Total Medicines</span>
                  <strong>{medicines.length}</strong>
                  <small><TrendingUp size={14} /> Medicines in catalogue</small>
                </div>
                <div className="stat-card">
                  <div className="stat-icon blue"><Package size={22} /></div>
                  <span>Total Stock Units</span>
                  <strong>{totalStock.toLocaleString("en-IN")}</strong>
                  <small>Across all medicines</small>
                </div>
                <div className="stat-card">
                  <div className="stat-icon orange"><AlertCircle size={22} /></div>
                  <span>Low Stock Items</span>
                  <strong>{lowStock}</strong>
                  <small>10 units or less</small>
                </div>
                <div className="stat-card">
                  <div className="stat-icon green"><ChartNoAxesCombined size={22} /></div>
                  <span>Inventory Value</span>
                  <strong>₹{totalValue.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</strong>
                  <small>Based on selling price</small>
                </div>
              </div>

              <div className="dashboard-section-heading">
                <div><h2>Recent Medicines</h2><p>Latest medicines in your catalogue</p></div>
                <button className="text-button" onClick={() => setPage("Medicines")}>View all <ChevronRight size={16} /></button>
              </div>
              {renderMedicineTable()}
            </>
          )}

          {(page === "Medicines" || page === "Inventory") && (
            <>
              <div className="welcome-row">
                <div>
                  <h2>{page === "Inventory" ? "Inventory Management" : "Medicine Management"}</h2>
                  <p>{page === "Inventory" ? "Monitor medicines with low stock." : "Add, update and manage your medicine catalogue."}</p>
                </div>
                <button className="primary-button" onClick={openAddModal}><Plus size={18} /> Add Medicine</button>
              </div>
              {renderMedicineTable()}
            </>
          )}

          {!(["Dashboard", "Medicines", "Inventory"] as PageName[]).includes(page) && (
            <div className="coming-soon">
              <div className="coming-icon"><Settings size={32} /></div>
              <h2>{page} Management</h2>
              <p>This section is ready for the next development phase.</p>
              <button className="primary-button" onClick={() => setPage("Dashboard")}>Back to Dashboard</button>
            </div>
          )}
        </section>
      </main>

      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !saving) setModalOpen(false);
        }}>
          <div className="medicine-modal">
            <div className="modal-header">
              <div>
                <h2>{editingId ? "Edit Medicine" : "Add New Medicine"}</h2>
                <p>Enter medicine details below</p>
              </div>
              <button className="modal-close" onClick={() => setModalOpen(false)} disabled={saving}><X size={21} /></button>
            </div>

            <form onSubmit={(event) => void handleSubmit(event)}>
              <div className="form-section">
                <h3>Basic Information</h3>
                <div className="form-grid">
                  <label className="field full-field">
                    Medicine Name <b>*</b>
                    <input required value={form.name} onChange={(e) => updateField("name", e.target.value)} placeholder="e.g. Paracetamol 500mg" />
                  </label>
                  <label className="field">
                    Generic Name
                    <input value={form.genericName} onChange={(e) => updateField("genericName", e.target.value)} placeholder="Generic name" />
                  </label>
                  <label className="field">
                    Company / Brand
                    <input value={form.company} onChange={(e) => updateField("company", e.target.value)} placeholder="Company name" />
                  </label>
                  <label className="field">
                    Category <b>*</b>
                    <select required value={form.category} onChange={(e) => {
                      setForm((prev) => ({ ...prev, category: e.target.value, subcategory: "" }));
                    }}>
                      <option value="">Select category</option>
                      {Object.keys(CATEGORY_DATA).map((category) => <option key={category}>{category}</option>)}
                    </select>
                  </label>
                  <label className="field">
                    Subcategory
                    <select value={form.subcategory} onChange={(e) => updateField("subcategory", e.target.value)} disabled={!form.category}>
                      <option value="">Select subcategory</option>
                      {(CATEGORY_DATA[form.category] || []).map((sub) => <option key={sub}>{sub}</option>)}
                    </select>
                  </label>
                </div>
              </div>

              <div className="form-section">
                <h3>Pricing & Stock</h3>
                <div className="form-grid">
                  <label className="field">
                    Selling Price (₹) <b>*</b>
                    <input required type="number" min="0" step="0.01" value={form.price} onChange={(e) => updateField("price", e.target.value)} placeholder="0.00" />
                  </label>
                  <label className="field">
                    MRP (₹) <b>*</b>
                    <input required type="number" min="0" step="0.01" value={form.mrp} onChange={(e) => updateField("mrp", e.target.value)} placeholder="0.00" />
                  </label>
                  <label className="field">
                    Stock Quantity
                    <input type="number" min="0" value={form.stock} onChange={(e) => updateField("stock", e.target.value)} placeholder="0" />
                  </label>
                  <label className="field">
                    Pack Size
                    <input value={form.packSize} onChange={(e) => updateField("packSize", e.target.value)} placeholder="e.g. 10 Tablets" />
                  </label>
                  <label className="field">
                    Batch Number
                    <input value={form.batchNumber} onChange={(e) => updateField("batchNumber", e.target.value)} placeholder="Batch number" />
                  </label>
                  <label className="field">
                    Expiry Date
                    <input type="date" value={form.expiryDate} onChange={(e) => updateField("expiryDate", e.target.value)} />
                  </label>
                </div>
              </div>

              <div className="form-section">
                <h3><ImageIcon size={17} /> Medicine Images</h3>
                <p className="section-hint">Paste publicly accessible image URLs. You can add up to 3 images.</p>
                {form.images.map((image, index) => (
                  <label className="field image-field" key={index}>
                    Image URL {index + 1}
                    <input type="url" value={image} onChange={(e) => updateImage(index, e.target.value)} placeholder="https://example.com/medicine-image.jpg" />
                    {image && <img className="image-preview" src={image} alt={`Medicine preview ${index + 1}`} onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }} />}
                  </label>
                ))}
              </div>

              <div className="form-section">
                <h3>Additional Details</h3>
                <div className="form-grid">
                  <label className="field full-field">
                    Composition
                    <input value={form.composition} onChange={(e) => updateField("composition", e.target.value)} placeholder="Medicine composition" />
                  </label>
                  <label className="field full-field">
                    Dosage
                    <textarea value={form.dosage} onChange={(e) => updateField("dosage", e.target.value)} placeholder="Dosage instructions" rows={2} />
                  </label>
                  <label className="field full-field">
                    Precautions
                    <textarea value={form.precautions} onChange={(e) => updateField("precautions", e.target.value)} placeholder="Safety precautions" rows={2} />
                  </label>
                  <label className="field full-field">
                    Description
                    <textarea value={form.description} onChange={(e) => updateField("description", e.target.value)} placeholder="Medicine description" rows={3} />
                  </label>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="secondary-button" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
                <button type="submit" className="primary-button" disabled={saving}>
                  {saving ? <><RefreshCw className="spin" size={17} /> Saving...</> : <><Plus size={17} /> {editingId ? "Update Medicine" : "Save Medicine"}</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
