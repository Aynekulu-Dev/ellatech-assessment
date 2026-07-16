// Using Vite's environment variable with a fallback to your local backend port
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api";

export const api = {
  // 1. User Registration
  registerUser: async (userData) => {
    const response = await fetch(`${API_BASE_URL}/users/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userData),
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || "Failed to register user.");
    }
    return response.json();
  },

  // 2. Product Registration
  registerProduct: async (productData) => {
    const response = await fetch(`${API_BASE_URL}/products/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(productData),
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || "Failed to register product.");
    }
    return response.json();
  },

  // 3. Get All Products (Dashboard)
  getProducts: async () => {
    const response = await fetch(`${API_BASE_URL}/products/`);
    if (!response.ok) {
      throw new Error("Failed to load products.");
    }
    return response.json();
  },

  // 4. Update Stock (Add / Reduce)
  updateStock: async (productId, changeAmount) => {
    const response = await fetch(`${API_BASE_URL}/products/${productId}/update-stock/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ change_amount: changeAmount }),
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || "Failed to update stock.");
    }
    return response.json();
  },

  // 5. Get Transaction Ledger (Paginated)
  getTransactions: async (page = 1, pageSize = 10) => {
    const response = await fetch(`${API_BASE_URL}/transactions/?page=${page}&page_size=${pageSize}`);
    if (!response.ok) {
      throw new Error("Failed to load transaction ledger.");
    }
    return response.json();
  }
};