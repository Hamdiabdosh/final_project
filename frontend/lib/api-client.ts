const API_BASE = "http://localhost:5000/api"

export async function apiCall(endpoint: string, options: RequestInit = {}) {
  const url = `${API_BASE}${endpoint}`
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  }

  const response = await fetch(url, {
    ...options,
    headers,
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || "API call failed")
  }

  return response.json()
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      apiCall("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      }),
    register: (name: string, email: string, password: string, business_name: string) =>
      apiCall("/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, password, business_name }),
      }),
  },
  products: {
    list: (businessId: number) => apiCall(`/products?business_id=${businessId}`),
    create: (data: any) => apiCall("/products", { method: "POST", body: JSON.stringify(data) }),
    createWithVariants: (data: any) => apiCall("/products/with-variants", { method: "POST", body: JSON.stringify(data) }),
  },
  attributes: {
    list: () => apiCall("/product-attributes"),
    getById: (id: number) => apiCall(`/product-attributes/${id}`),
    create: (data: any) => apiCall("/product-attributes", { method: "POST", body: JSON.stringify(data) }),
    addValue: (attributeId: number, data: any) => apiCall(`/product-attributes/${attributeId}/values`, { method: "POST", body: JSON.stringify(data) }),
  },
  sales: {
    list: (businessId: number) => apiCall(`/sales?business_id=${businessId}`),
    create: (data: any) => apiCall("/sales", { method: "POST", body: JSON.stringify(data) }),
  },
  expenses: {
    list: (businessId: number) => apiCall(`/expenses?business_id=${businessId}`),
    create: (data: any) => apiCall("/expenses", { method: "POST", body: JSON.stringify(data) }),
  },
  purchaseRequests: {
    list: (params?: any) => {
      const query = params ? '?' + new URLSearchParams(params).toString() : ''
      return apiCall(`/purchase-requests${query}`)
    },
    getById: (id: number) => apiCall(`/purchase-requests/${id}`),
    create: (data: any) => apiCall("/purchase-requests", { method: "POST", body: JSON.stringify(data) }),
    update: (id: number, data: any) => apiCall(`/purchase-requests/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    verify: (id: number, data: any) => apiCall(`/purchase-requests/${id}/verify`, { method: "PUT", body: JSON.stringify(data) }),
    approve: (id: number, data: any) => apiCall(`/purchase-requests/${id}/approve`, { method: "PUT", body: JSON.stringify(data) }),
    deny: (id: number, data: any) => apiCall(`/purchase-requests/${id}/deny`, { method: "PUT", body: JSON.stringify(data) }),
  },
  suppliers: {
    list: () => apiCall("/suppliers"),
    getById: (id: number) => apiCall(`/suppliers/${id}`),
    create: (data: any) => apiCall("/suppliers", { method: "POST", body: JSON.stringify(data) }),
    update: (id: number, data: any) => apiCall(`/suppliers/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    delete: (id: number) => apiCall(`/suppliers/${id}`, { method: "DELETE" }),
  },
  branches: {
    list: () => apiCall("/branches"),
    getById: (id: number) => apiCall(`/branches/${id}`),
    create: (data: any) => apiCall("/branches", { method: "POST", body: JSON.stringify(data) }),
    update: (id: number, data: any) => apiCall(`/branches/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  },
  reports: {
    summary: (businessId: number) => apiCall(`/reports/summary?business_id=${businessId}`),
  },
}
