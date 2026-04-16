import { api } from "./api-client"

export interface User {
  id: number
  name: string
  email: string
  role: "admin" | "cashier" | "inventory_staff" | "accountant" | "manager" | "procurement"
  business_id: number
}

export interface AuthToken {
  token: string
  user: User
}

export const getAuthToken = (): string | null => {
  if (typeof window === "undefined") return null
  return localStorage.getItem("token")
}

export const getUser = (): User | null => {
  if (typeof window === "undefined") return null
  const user = localStorage.getItem("user")
  return user ? JSON.parse(user) : null
}

export const logout = () => {
  localStorage.removeItem("token")
  localStorage.removeItem("user")
}

export const isAuthenticated = (): boolean => {
  return !!getAuthToken()
}

export const login = async (email: string, password: string) => {
  const response = await api.auth.login(email, password)
  localStorage.setItem("token", response.token)
  localStorage.setItem("user", JSON.stringify(response.user))
  return response
}

export const register = async (name: string, email: string, password: string, business_name: string) => {
  const response = await api.auth.register(name, email, password, business_name)
  localStorage.setItem("token", response.token)
  localStorage.setItem("user", JSON.stringify(response.user))
  return response
}
