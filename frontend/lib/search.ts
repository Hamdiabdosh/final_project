import { getAuthToken } from './auth'

const API_BASE = '/api'

export interface SearchResult {
  purchase_requests: Array<{
    purchase_request_id: number
    request_number: string
    status: string
    total_amount: number
    created_at: string
    supplier_name: string
    branch_name: string
  }>
  suppliers: Array<{
    supplier_id: number
    name: string
    email: string
    phone: string
    tin_number: string
    status: string
  }>
  products: Array<{
    product_id: number
    name: string
    sku: string
    category: string
    unit_price: number
    status: string
  }>
  customers: Array<{
    customer_id: number
    name: string
    email: string
    phone: string
    customer_type: string
    created_at: string
  }>
  employees: Array<{
    users_id: number
    username: string
    email: string
    role: string
    status: string
  }>
}

export interface QuickSearchResult {
  type: string
  id: number
  label: string
  sublabel: string
  status?: string
}

export async function searchEntities(query: string, type?: string, limit = 20): Promise<SearchResult> {
  const token = getAuthToken()
  const params = new URLSearchParams({ q: query, limit: String(limit) })
  if (type) params.append('type', type)
  
  const response = await fetch(`${API_BASE}/search?${params}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
  
  const data = await response.json()
  if (!data.success) {
    throw new Error(data.message || 'Search failed')
  }
  
  return data.data
}

export async function quickSearch(query: string, limit = 5): Promise<QuickSearchResult[]> {
  const token = getAuthToken()
  const params = new URLSearchParams({ q: query, limit: String(limit) })
  
  const response = await fetch(`${API_BASE}/search/quick-search?${params}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
  
  const data = await response.json()
  if (!data.success) {
    throw new Error(data.message || 'Quick search failed')
  }
  
  return data.data
}
