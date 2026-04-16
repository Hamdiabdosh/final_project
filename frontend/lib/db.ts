export interface Business {
  id: number
  name: string
  currency: string
}

export interface User {
  id: number
  business_id: number
  role_id: number
  name: string
  email: string
  phone?: string
  role: "owner" | "admin" | "employee"
}

export interface Product {
  id: number
  business_id: number
  category_id?: number
  name: string
  sku: string
  cost_price: number
  selling_price: number
  unit: string
  min_stock: number
  current_stock: number
}

export interface Sale {
  id: number
  business_id: number
  user_id: number
  total_amount: number
  total_cost: number
  created_at: string
  items: SaleItem[]
}

export interface SaleItem {
  id: number
  product_id: number
  product_name: string
  qty: number
  unit_price: number
  cost_price: number
}

export interface Expense {
  id: number
  business_id: number
  category_id?: number
  category_name: string
  amount: number
  note: string
  created_at: string
}

// Mock data store
export const mockDatabase = {
  businesses: [{ id: 1, name: "Demo Business", currency: "ETB" }] as Business[],

  users: [
    {
      id: 1,
      business_id: 1,
      role_id: 1,
      name: "John Owner",
      email: "owner@demo.com",
      phone: "0911234567",
      role: "owner" as const,
    },
    {
      id: 2,
      business_id: 1,
      role_id: 3,
      name: "Jane Employee",
      email: "employee@demo.com",
      phone: "0922345678",
      role: "employee" as const,
    },
  ] as User[],

  products: [
    {
      id: 1,
      business_id: 1,
      category_id: 1,
      name: "Laptop",
      sku: "LAP001",
      cost_price: 15000,
      selling_price: 18000,
      unit: "pcs",
      min_stock: 5,
      current_stock: 12,
    },
    {
      id: 2,
      business_id: 1,
      category_id: 1,
      name: "Mouse",
      sku: "MOU001",
      cost_price: 200,
      selling_price: 350,
      unit: "pcs",
      min_stock: 20,
      current_stock: 45,
    },
    {
      id: 3,
      business_id: 1,
      category_id: 1,
      name: "Keyboard",
      sku: "KEY001",
      cost_price: 500,
      selling_price: 800,
      unit: "pcs",
      min_stock: 15,
      current_stock: 28,
    },
    {
      id: 4,
      business_id: 1,
      category_id: 2,
      name: "Office Chair",
      sku: "CHR001",
      cost_price: 2000,
      selling_price: 3500,
      unit: "pcs",
      min_stock: 3,
      current_stock: 8,
    },
    {
      id: 5,
      business_id: 1,
      category_id: 2,
      name: "Desk",
      sku: "DSK001",
      cost_price: 3000,
      selling_price: 5000,
      unit: "pcs",
      min_stock: 2,
      current_stock: 5,
    },
  ] as Product[],

  sales: [
    {
      id: 1,
      business_id: 1,
      user_id: 2,
      total_amount: 18350,
      total_cost: 15200,
      created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      items: [
        { id: 1, product_id: 1, product_name: "Laptop", qty: 1, unit_price: 18000, cost_price: 15000 },
        { id: 2, product_id: 2, product_name: "Mouse", qty: 1, unit_price: 350, cost_price: 200 },
      ],
    },
    {
      id: 2,
      business_id: 1,
      user_id: 2,
      total_amount: 3150,
      total_cost: 2700,
      created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      items: [{ id: 3, product_id: 3, product_name: "Keyboard", qty: 2, unit_price: 800, cost_price: 500 }],
    },
    {
      id: 3,
      business_id: 1,
      user_id: 2,
      total_amount: 3500,
      total_cost: 2000,
      created_at: new Date().toISOString(),
      items: [{ id: 4, product_id: 4, product_name: "Office Chair", qty: 1, unit_price: 3500, cost_price: 2000 }],
    },
  ] as Sale[],

  expenses: [
    {
      id: 1,
      business_id: 1,
      category_id: 1,
      category_name: "Rent",
      amount: 5000,
      note: "Monthly office rent",
      created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 2,
      business_id: 1,
      category_id: 2,
      category_name: "Utilities",
      amount: 1200,
      note: "Electricity bill",
      created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 3,
      business_id: 1,
      category_id: 3,
      category_name: "Marketing",
      amount: 2000,
      note: "Social media ads",
      created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ] as Expense[],
}
