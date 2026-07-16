import React, { useState, useEffect } from "react";
import { api } from "./api";

function App() {
  // --- States ---
  const [products, setProducts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false); // Separated state for button disabling
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Pagination state for transactions
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Form States
  const [userForm, setUserForm] = useState({ full_name: "", email: "" });
  const [productForm, setProductForm] = useState({ sku: "", name: "", price: "", initial_quantity: "" });
  const [stockUpdates, setStockUpdates] = useState({}); // { [productId]: amount_to_change }

  // --- Fetching Data ---
  const fetchDashboardData = async (silent = false) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const productsData = await api.getProducts();
      setProducts(productsData);
      
      const transactionsData = await api.getTransactions(page, 5); // Page size = 5
      setTransactions(transactionsData.results || []);
      setTotalPages(transactionsData.total_pages || 1);
    } catch (err) {
      setError(err.message || "Failed to load dashboard data.");
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [page]);

  // --- Alert Helpers ---
  const triggerSuccess = (msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(""), 4000);
  };

  const triggerError = (msg) => {
    setError(msg);
    setTimeout(() => setError(""), 5000);
  };

  // --- Handle Form Submissions ---
  const handleUserSubmit = async (e) => {
    e.preventDefault();
    
    const trimmedName = userForm.full_name.trim();
    const trimmedEmail = userForm.email.trim();
    
    // 1. የስም ፎርማት (ፊደላትና ባዶ ቦታ ብቻ - የአማርኛ ዩኒኮድ ጨምሮ)
    const nameRegex = /^[a-zA-Z\s\u1200-\u137F]+$/;
    if (!nameRegex.test(trimmedName)) {
      triggerError("Full name must only contain letters and spaces!");
      return;
    }

    // 2. ቢያንስ ሁለት ቃላት (ስም እና የአባት ስም) መኖራቸውን ማረጋገጥ
    if (trimmedName.split(/\s+/).length < 2) {
      triggerError("Please enter both your first name and last name.");
      return;
    }

    // 3. የኢሜይል ፎርማት ማረጋገጫ
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      triggerError("Please enter a valid email address.");
      return;
    }

    setActionLoading(true);
    try {
      await api.registerUser({
        full_name: trimmedName,
        email: trimmedEmail
      });
      triggerSuccess("User registered successfully!");
      setUserForm({ full_name: "", email: "" });
    } catch (err) {
      triggerError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();

    const trimmedSku = productForm.sku.trim().toUpperCase();
    const trimmedName = productForm.name.trim();
    const price = parseFloat(productForm.price);
    const quantity = parseInt(productForm.initial_quantity, 10);

    // 1. SKU ፎርማት (ፊደል፣ ቁጥር፣ ሰረዝ ብቻ)
    const skuRegex = /^[A-Z0-9_-]+$/;
    if (!skuRegex.test(trimmedSku)) {
      triggerError("SKU must only contain letters, numbers, hyphens (-), or underscores (_).");
      return;
    }

    // 2. የምርት ስም ርዝማኔ
    if (trimmedName.length < 2) {
      triggerError("Product name must be at least 2 characters long.");
      return;
    }

    // 3. የዋጋ ማረጋገጫ (ከ 0 በላይ መሆን አለበት)
    if (isNaN(price) || price <= 0) {
      triggerError("Price must be a valid positive number greater than 0.");
      return;
    }

    // 4. የብዛት ማረጋገጫ (ኔጋቲቭ መሆን አይችልም)
    if (isNaN(quantity) || quantity < 0) {
      triggerError("Initial quantity cannot be negative.");
      return;
    }

    setActionLoading(true);
    try {
      const payload = {
        sku: trimmedSku,
        name: trimmedName,
        price: price,
        initial_quantity: quantity,
      };
      await api.registerProduct(payload);
      triggerSuccess("Product registered successfully!");
      setProductForm({ sku: "", name: "", price: "", initial_quantity: "" });
      await fetchDashboardData(true); // Silent reload to keep experience smooth
    } catch (err) {
      triggerError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleStockUpdate = async (productId, isAdding) => {
    const amount = parseInt(stockUpdates[productId], 10);
    
    // 1. ግብዓት ቼክ ማድረጊያ
    if (!amount || amount <= 0) {
      triggerError("Please enter a valid positive number!");
      return;
    }

    // የትኛውን ምርት እንደምናዘምን መፈለግ
    const product = products.find((p) => p.id === productId);
    if (!product) {
      triggerError("Product not found.");
      return;
    }

    // 2. ስቶክ ከዜሮ በታች እንዳይወርድ ፍሮንትኤንድ ላይ መከላከል
    if (!isAdding && product.quantity - amount < 0) {
      triggerError(`Cannot reduce stock below zero! Current stock is only ${product.quantity} units.`);
      return;
    }

    const changeAmount = isAdding ? amount : -amount;
    setActionLoading(true);

    try {
      await api.updateStock(productId, changeAmount);
      triggerSuccess(isAdding ? "Stock increased successfully!" : "Stock decreased successfully!");
      setStockUpdates({ ...stockUpdates, [productId]: "" });
      await fetchDashboardData(true); // Silent reload
    } catch (err) {
      triggerError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans antialiased">
      {/* Header */}
      <header className="bg-slate-900 text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-5 flex justify-between items-center">
          <h1 className="text-2xl font-bold tracking-wide">Ellatech Inventory Management</h1>
          <span className="bg-emerald-500 text-xs font-semibold px-2.5 py-1 rounded-full animate-pulse">
            API Connected
          </span>
        </div>
      </header>

      {/* Alert Notifications */}
      <div className="max-w-7xl mx-auto px-4 mt-6">
        {success && (
          <div className="p-4 mb-4 text-sm text-emerald-800 rounded-lg bg-emerald-50 border border-emerald-100 shadow-sm transition-all duration-300">
            ✅ {success}
          </div>
        )}
        {error && (
          <div className="p-4 mb-4 text-sm text-red-800 rounded-lg bg-red-50 border border-red-100 shadow-sm transition-all duration-300">
            ⚠️ {error}
          </div>
        )}
      </div>

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-10">
        
        {/* SECTION 1: REGISTRATION FORMS (Users & Products) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* User Registration Form */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h2 className="text-lg font-semibold text-slate-900 border-b pb-3 mb-4">User Registration</h2>
            <form onSubmit={handleUserSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={userForm.full_name}
                  onChange={(e) => setUserForm({ ...userForm, full_name: e.target.value })}
                  className="w-full rounded-lg border-slate-300 focus:border-indigo-500 focus:ring focus:ring-indigo-200 focus:ring-opacity-50 text-sm py-2 px-3 border"
                  placeholder="John Doe"
                  disabled={actionLoading}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={userForm.email}
                  onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                  className="w-full rounded-lg border-slate-300 focus:border-indigo-500 focus:ring focus:ring-indigo-200 focus:ring-opacity-50 text-sm py-2 px-3 border"
                  placeholder="john.doe@ellatech.co.uk"
                  disabled={actionLoading}
                />
              </div>
              <button
                type="submit"
                disabled={actionLoading}
                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium py-2 px-4 rounded-lg transition duration-200 text-sm shadow-sm"
              >
                {actionLoading ? "Registering..." : "Register User"}
              </button>
            </form>
          </div>

          {/* Product Registration Form */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h2 className="text-lg font-semibold text-slate-900 border-b pb-3 mb-4">Product Registration</h2>
            <form onSubmit={handleProductSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">SKU Code</label>
                <input
                  type="text"
                  required
                  value={productForm.sku}
                  onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })}
                  className="w-full rounded-lg border-slate-300 focus:border-indigo-500 focus:ring focus:ring-indigo-200 focus:ring-opacity-50 text-sm py-2 px-3 border"
                  placeholder="LAP-DELL-01"
                  disabled={actionLoading}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Product Name</label>
                <input
                  type="text"
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  className="w-full rounded-lg border-slate-300 focus:border-indigo-500 focus:ring focus:ring-indigo-200 focus:ring-opacity-50 text-sm py-2 px-3 border"
                  placeholder="Dell XPS 15"
                  disabled={actionLoading}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Price (USD)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={productForm.price}
                  onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                  className="w-full rounded-lg border-slate-300 focus:border-indigo-500 focus:ring focus:ring-indigo-200 focus:ring-opacity-50 text-sm py-2 px-3 border"
                  placeholder="1200.50"
                  disabled={actionLoading}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Initial Quantity</label>
                <input
                  type="number"
                  required
                  value={productForm.initial_quantity}
                  onChange={(e) => setProductForm({ ...productForm, initial_quantity: e.target.value })}
                  className="w-full rounded-lg border-slate-300 focus:border-indigo-500 focus:ring focus:ring-indigo-200 focus:ring-opacity-50 text-sm py-2 px-3 border"
                  placeholder="10"
                  disabled={actionLoading}
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-medium py-2 px-4 rounded-lg transition duration-200 text-sm shadow-sm"
                >
                  {actionLoading ? "Registering..." : "Register Product"}
                </button>
              </div>
            </form>
          </div>

        </div>

        {/* SECTION 2: PRODUCT MANAGEMENT DASHBOARD */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
            <h2 className="text-lg font-semibold text-slate-900">Products Dashboard</h2>
            {loading && <div className="text-slate-400 text-sm animate-pulse">Loading...</div>}
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
                <tr>
                  <th className="px-6 py-3">ID</th>
                  <th className="px-6 py-3">SKU</th>
                  <th className="px-6 py-3">Name</th>
                  <th className="px-6 py-3">Price</th>
                  <th className="px-6 py-3">Stock Level</th>
                  <th className="px-6 py-3">Last Updated</th>
                  <th className="px-6 py-3 text-center">Update Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {products.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-10 text-center text-slate-400">
                      No products registered yet. Please add a product above.
                    </td>
                  </tr>
                ) : (
                  products.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50 transition duration-150">
                      <td className="px-6 py-4 font-mono font-medium text-slate-500">#{p.id}</td>
                      <td className="px-6 py-4 font-mono font-bold text-slate-700">{p.sku}</td>
                      <td className="px-6 py-4 font-medium text-slate-900">{p.name}</td>
                      <td className="px-6 py-4">${p.price.toFixed(2)}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          p.quantity <= 3 ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-800"
                        }`}>
                          {p.quantity} Units
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500">
                        {new Date(p.updated_at).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 flex items-center justify-center space-x-2">
                        <input
                          type="number"
                          placeholder="Qty"
                          value={stockUpdates[p.id] || ""}
                          onChange={(e) => setStockUpdates({ ...stockUpdates, [p.id]: e.target.value })}
                          className="w-16 rounded-md border-slate-300 text-xs py-1 px-2 border focus:ring focus:ring-indigo-200 text-center"
                          disabled={actionLoading}
                        />
                        <button
                          onClick={() => handleStockUpdate(p.id, true)}
                          disabled={actionLoading}
                          className="bg-emerald-50 hover:bg-emerald-100 disabled:opacity-50 text-emerald-700 border border-emerald-200 font-semibold px-3 py-1 rounded text-xs transition duration-150"
                        >
                          + Add
                        </button>
                        <button
                          onClick={() => handleStockUpdate(p.id, false)}
                          disabled={actionLoading}
                          className="bg-rose-50 hover:bg-rose-100 disabled:opacity-50 text-rose-700 border border-rose-200 font-semibold px-3 py-1 rounded text-xs transition duration-150"
                        >
                          - Reduce
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* SECTION 3: TRANSACTION HISTORY (Ledger with Pagination) */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
            <h2 className="text-lg font-semibold text-slate-900">Transaction Ledger (Historical Logs)</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
                <tr>
                  <th className="px-6 py-3">Transaction ID</th>
                  <th className="px-6 py-3">Product</th>
                  <th className="px-6 py-3">Action Type</th>
                  <th className="px-6 py-3">Change Amount</th>
                  <th className="px-6 py-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-8 text-center text-slate-400">
                      No stock transactions recorded yet.
                    </td>
                  </tr>
                ) : (
                  transactions.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50 transition">
                      <td className="px-6 py-4 font-mono text-slate-500">TX-{t.id}</td>
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-900">{t.product_name}</div>
                        <div className="text-xs text-slate-400 font-mono">{t.sku}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold ${
                          t.transaction_type === "ADD" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                        }`}>
                          {t.transaction_type === "ADD" ? "INBOUND" : "OUTBOUND"}
                        </span>
                      </td>
                      <td className={`px-6 py-4 font-bold ${t.change_amount > 0 ? "text-emerald-600" : "text-rose-600"}`}>
                        {t.change_amount > 0 ? `+${t.change_amount}` : t.change_amount}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500">
                        {new Date(t.timestamp).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-sm text-slate-600">
              Page <strong>{page}</strong> of <strong>{Math.max(1, totalPages)}</strong>
            </span>
            <div className="inline-flex space-x-2">
              <button
                onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                disabled={page === 1 || loading}
                className="bg-white hover:bg-slate-100 text-slate-700 font-medium py-1 px-3 border border-slate-300 rounded text-sm transition disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
                disabled={page === totalPages || loading}
                className="bg-white hover:bg-slate-100 text-slate-700 font-medium py-1 px-3 border border-slate-300 rounded text-sm transition disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>

        </div>

      </main>
    </div>
  );
}

export default App;