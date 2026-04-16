import { Routes, Route, Navigate } from "react-router-dom"
import { useState, useEffect, createContext, useContext } from "react"
import { Toaster } from "sonner"
import Login from "./pages/auth/Login"
import Register from "./pages/auth/Register"
import DashboardHome from "./pages/dashboard/DashboardHome"
import Employees from "./pages/dashboard/Employees"
import Products from "./pages/dashboard/Products"
import Sales from "./pages/dashboard/Sales"
import SalesNew from "./pages/dashboard/SalesNew"
import Expenses from "./pages/dashboard/Expenses"
import Ideas from "./pages/dashboard/Ideas"
import Reports from "./pages/dashboard/Reports"
import Settings from "./pages/dashboard/Settings"
import Accountant from "./pages/dashboard/Accountant"
import Notifications from "./pages/dashboard/Notifications"
import Permissions from "./pages/dashboard/Permissions"
import Inventory from "./pages/dashboard/Inventory"
import IssuesReport from "./pages/dashboard/IssuesReport"
import ReceiveStock from "./pages/dashboard/ReceiveStock"
import Suppliers from "./pages/dashboard/Suppliers"
import Customers from "./pages/dashboard/Customers"
import ProductAttributes from "./pages/dashboard/ProductAttributes"
import MovementHistory from "./pages/dashboard/MovementHistory"
import PurchaseRequests from "./pages/dashboard/PurchaseRequests"
import Branches from "./pages/dashboard/Branches"
import ProcurementOrders from "./pages/dashboard/ProcurementOrders"
import AccountantPayments from "./pages/dashboard/AccountantPayments"
import InventoryTransfers from "./pages/dashboard/InventoryTransfers"
import AuditLogs from "./pages/dashboard/AuditLogs"
import LoginHistory from "./pages/dashboard/LoginHistory"
import PurchaseLifecycle from "./pages/dashboard/PurchaseLifecycle"
import EmployeeDashboard from "./pages/employee/EmployeeDashboard"
import EmployeeSales from "./pages/employee/EmployeeSales"
import EmployeeStock from "./pages/employee/EmployeeStock"
import EmployeePerformance from "./pages/employee/EmployeePerformance"
import DashboardLayout from "./components/DashboardLayout"
import EmployeeLayout from "./components/EmployeeLayout"
import AuthLayout from "./components/AuthLayout"

interface ThemeContextType {
  theme: "light" | "dark"
  setTheme: (theme: "light" | "dark") => void
}

export const ThemeContext = createContext<ThemeContextType>({
  theme: "light",
  setTheme: () => {},
})

export const useTheme = () => useContext(ThemeContext)

function App() {
  const [theme, setTheme] = useState<"light" | "dark">("light")

  useEffect(() => {
    const savedTheme = localStorage.getItem("bizhub-theme")
    if (savedTheme) {
      setTheme(savedTheme as "light" | "dark")
    } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      setTheme("dark")
    }
  }, [])

  useEffect(() => {
    const root = window.document.documentElement
    root.classList.remove("light", "dark")
    root.classList.add(theme)
    localStorage.setItem("bizhub-theme", theme)
  }, [theme])

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      <Toaster position="top-right" richColors closeButton toastOptions={{ duration: 4000 }} />
      <Routes>
        <Route path="/auth" element={<AuthLayout />}>
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
        </Route>

        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<DashboardHome />} />
          <Route path="employees" element={<Employees />} />
          <Route path="products" element={<Products />} />
          <Route path="product-attributes" element={<ProductAttributes />} />
          <Route path="sales" element={<Sales />} />
          <Route path="sales/new" element={<SalesNew />} />
          <Route path="expenses" element={<Expenses />} />
          <Route path="ideas" element={<Ideas />} />
          <Route path="reports" element={<Reports />} />
          <Route path="settings/*" element={<Settings />} />
          <Route path="accountant" element={<Accountant />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="permissions" element={<Permissions />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="inventory/transfer" element={<InventoryTransfers />} />
          <Route path="inventory/receive" element={<ReceiveStock />} />
          <Route path="inventory/receive/pending" element={<Inventory />} />
          <Route path="inventory/receive/approved" element={<Inventory />} />
          <Route path="inventory/receive/history" element={<Inventory />} />
          <Route path="inventory/issues" element={<IssuesReport />} />
          <Route path="inventory/damaged" element={<Inventory />} />
          <Route path="inventory/reports" element={<Inventory />} />
          <Route path="inventory/movements" element={<MovementHistory />} />
          <Route path="suppliers" element={<Suppliers />} />
          <Route path="customers" element={<Customers />} />
          <Route path="purchase-requests" element={<PurchaseRequests />} />
          <Route path="purchase-orders/:id/lifecycle" element={<PurchaseLifecycle />} />
          <Route path="procurement-orders" element={<ProcurementOrders />} />
          <Route path="accountant-payments" element={<AccountantPayments />} />
          <Route path="audit-logs" element={<AuditLogs />} />
          <Route path="login-history" element={<LoginHistory />} />
          <Route path="branches" element={<Branches />} />
        </Route>

        <Route path="/employee" element={<EmployeeLayout />}>
          <Route path="dashboard" element={<EmployeeDashboard />} />
          <Route path="sales/new" element={<EmployeeSales />} />
          <Route path="stock" element={<EmployeeStock />} />
          <Route path="performance" element={<EmployeePerformance />} />
        </Route>

        <Route path="/" element={<Navigate to="/auth/login" replace />} />
        <Route path="*" element={<Navigate to="/auth/login" replace />} />
      </Routes>
    </ThemeContext.Provider>
  )
}

export default App
