"use client"

import { useEffect, useMemo, useState } from "react"
import { motion } from "framer-motion"
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Package, 
  AlertCircle,
  ShoppingCart,
  Users,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  SlidersHorizontal,
  Ellipsis,
  Crown,
  FileText,
  Truck,
  CreditCard,
  AlertTriangle,
  ShoppingBag,
  CheckCircle,
  XCircle,
} from "lucide-react"
import { getAuthToken, getUser } from "@/lib/auth"
import PremiumKPICard from "@/components/premium-kpi-card"

interface DashboardData {
  totalRevenue: number
  totalExpenses: number
  netProfit: number
  totalProducts: number
  lowStockItems: number
  pendingOrders: number
  totalCustomers: number
  recentSales: Array<{
    id: number
    amount: number
    date: string
    items: number
  }>
}

interface AppearanceSettings {
  theme: string
  accentColor: string
  fontSize: string
  sidebarStyle: string
}

const accentColorMap: Record<string, string> = {
  blue: "#3b82f6",
  green: "#10b981",
  purple: "#8b5cf6",
  red: "#ef4444",
  orange: "#f97316",
  pink: "#ec4899",
  cyan: "#06b6d4",
  violet: "#7c3aed",
}

// Mock data for sparklines
const revenueSparkline = [30, 45, 35, 50, 42, 60, 55]
const expenseSparkline = [25, 30, 35, 28, 40, 32, 38]
const profitSparkline = [20, 35, 25, 45, 30, 55, 40]
const productsSparkline = [40, 42, 38, 45, 43, 48, 45]

// Mock recent activity data
const recentActivity = [
  { id: 1, type: "sale", title: "New Sale", description: "Order #1234 - ETB 2,500", time: "2 min ago", icon: ShoppingCart, color: "emerald" },
  { id: 2, type: "low_stock", title: "Low Stock Alert", description: "Product A is running low", time: "15 min ago", icon: AlertCircle, color: "amber" },
  { id: 3, type: "order", title: "New Order", description: "Order #1235 - ETB 1,800", time: "1 hour ago", icon: Package, color: "blue" },
  { id: 4, type: "customer", title: "New Customer", description: "John Doe registered", time: "2 hours ago", icon: Users, color: "purple" },
]

const topProducts = [
  { name: "Product A", sales: 145, revenue: 14500, trend: 12 },
  { name: "Product B", sales: 98, revenue: 9800, trend: 8 },
  { name: "Product C", sales: 76, revenue: 7600, trend: -3 },
  { name: "Product D", sales: 54, revenue: 5400, trend: 15 },
]

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [revenueRange, setRevenueRange] = useState<"Monthly" | "Yearly">("Yearly")
  const [activeRevenueMonth, setActiveRevenueMonth] = useState(7) // Aug
  const [showRevenueTooltip, setShowRevenueTooltip] = useState(false)
  const [showScaleMenu, setShowScaleMenu] = useState(false)
  const [yAxisMax, setYAxisMax] = useState(40000)
  const [yAxisStep, setYAxisStep] = useState(10000)
  const token = getAuthToken()
  const user = getUser()
  const userRole = user?.role || 'admin'
  
  // Role-based dashboard data
  const [procurementData, setProcurementData] = useState({
    pendingNegotiations: 0,
    awaitingDelivery: 0,
    deliveredToday: 0,
    priceReviewsPending: 0,
  })
  
  const [accountantData, setAccountantData] = useState({
    advancePending: 0,
    finalPaymentPending: 0,
    reconciled: 0,
    damageResolutionsPending: 0,
  })
  
  const [inventoryData, setInventoryData] = useState({
    readyToReceive: 0,
    lowStock: 0,
    deliveredToday: 0,
    inspectionsPending: 0,
  })
  
  // Fetch role-specific data
  useEffect(() => {
    const fetchRoleData = async () => {
      if (!token) return
      
      try {
        // Fetch purchase requests for role-based data
        const prRes = await fetch("/api/purchase-requests", {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (prRes.ok) {
          const prs = await prRes.json()
          const requests = Array.isArray(prs) ? prs : (prs?.data || [])
          
          // Procurement stats
          setProcurementData({
            pendingNegotiations: requests.filter((r: any) => r.status === 'negotiating').length,
            awaitingDelivery: requests.filter((r: any) => r.status === 'awaiting_delivery').length,
            deliveredToday: requests.filter((r: any) => r.status === 'delivered').length,
            priceReviewsPending: requests.filter((r: any) => r.status === 'negotiating' && r.price_review_status === 'pending').length,
          })
          
          // Accountant stats
          setAccountantData({
            advancePending: requests.filter((r: any) => r.status === 'po_created').length,
            finalPaymentPending: requests.filter((r: any) => r.status === 'reconciled').length,
            reconciled: requests.filter((r: any) => r.status === 'reconciled').length,
            damageResolutionsPending: requests.filter((r: any) => r.status === 'damage_resolution' && r.damage_resolution_status === 'proposed').length,
          })
          
          // Inventory stats
          setInventoryData({
            readyToReceive: requests.filter((r: any) => r.status === 'ready_to_receive' && r.is_price_locked).length,
            lowStock: 0, // Would come from inventory API
            deliveredToday: requests.filter((r: any) => r.status === 'delivered').length,
            inspectionsPending: requests.filter((r: any) => r.status === 'inspected').length,
          })
        }
      } catch (error) {
        console.error("Failed to fetch role data:", error)
      }
    }
    
    fetchRoleData()
  }, [token])
  
  // Widget settings - will be fetched from backend
  const [widgetSettings, setWidgetSettings] = useState<Record<string, boolean>>({})
  
  // Fetch widget settings on mount
  useEffect(() => {
    const fetchWidgetSettings = async () => {
      try {
        const savedWidgets = localStorage.getItem("bizhub-dashboard-widgets")
        if (savedWidgets) {
          const parsed = JSON.parse(savedWidgets)
          const userRole = user?.role || 'admin'
          setWidgetSettings(parsed[userRole] || {
            recentSales: true,
            topProducts: true,
            lowStock: true,
            activityFeed: true,
            revenueChart: true,
            inventorySummary: true,
            purchaseRequests: true,
            quickActions: true
          })
        } else {
          // Default settings if nothing saved
          setWidgetSettings({
            recentSales: true,
            topProducts: true,
            lowStock: true,
            activityFeed: true,
            revenueChart: true,
            inventorySummary: true,
            purchaseRequests: true,
            quickActions: true
          })
        }
      } catch (error) {
        console.error("Failed to load widget settings:", error)
      }
    }
    fetchWidgetSettings()
  }, [user?.role])

  // Check if a widget should be shown
  const showWidget = (widgetKey: string): boolean => {
    return widgetSettings[widgetKey] !== false
  }
  
  const [topBuyers, setTopBuyers] = useState<Array<{
    customer_id: number
    name: string
    type: string
    total_purchases: number
  }>>([])
  const [appearance, setAppearance] = useState<AppearanceSettings>({
    theme: "system",
    accentColor: "blue",
    fontSize: "base",
    sidebarStyle: "default"
  })
  const firstName = (user?.name || "Admin").trim().split(/\s+/)[0]

  const revenueByMonth = useMemo(() => {
    // Design-first mock numbers (ETB) for the UI chart.
    const monthly = [18000, 26000, 19000, 31000, 17000, 24000, 22430, 21000, 23000, 20500, 27500, 22000]
    const yearly = [16000, 22000, 18000, 28000, 15000, 21000, 22430, 19000, 21500, 20000, 25500, 20500]
    return revenueRange === "Monthly" ? monthly : yearly
  }, [revenueRange])
  const salesGrowthPct = useMemo(() => 70.8, [])
  const salesCurrent = useMemo(() => 3884, [])
  const salesTarget = useMemo(() => 20000, [])
  const salesProgress = useMemo(() => {
    if (salesTarget <= 0) return 0
    return Math.max(0, Math.min(1, salesCurrent / salesTarget))
  }, [salesCurrent, salesTarget])

  // Load appearance settings from localStorage
  useEffect(() => {
    const loadAppearance = () => {
      const savedAppearance = localStorage.getItem("bizhub-appearance")
      if (savedAppearance) {
        try {
          const parsed = JSON.parse(savedAppearance)
          setAppearance({
            theme: parsed.theme || "system",
            accentColor: parsed.accentColor || "blue",
            fontSize: parsed.fontSize || "base",
            sidebarStyle: parsed.sidebarStyle || "default"
          })
          
          // Apply accent color to CSS variable
          const accentColor = accentColorMap[parsed.accentColor] || "#3b82f6"
          document.documentElement.style.setProperty("--dashboard-accent", accentColor)
        } catch (e) {
          console.error("Error parsing appearance:", e)
        }
      }
    }
    
    loadAppearance()
    
    // Listen for changes
    window.addEventListener('storage', loadAppearance)
    const interval = setInterval(loadAppearance, 1000)
    
    return () => {
      window.removeEventListener('storage', loadAppearance)
      clearInterval(interval)
    }
  }, [])

  // Apply font size
  useEffect(() => {
    document.documentElement.classList.remove('text-sm', 'text-base', 'text-lg')
    document.documentElement.classList.add(`text-${appearance.fontSize}`)
  }, [appearance.fontSize])

  // Fetch customer data for KPIs
  useEffect(() => {
    const fetchCustomerData = async () => {
      if (!token) return
      try {
        // Fetch top buyers
        const topBuyersRes = await fetch("/api/customers/top-buyers?limit=5", {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (topBuyersRes.ok) {
          const buyers = await topBuyersRes.json()
          setTopBuyers(buyers)
        }
      } catch (error) {
        console.error("Failed to fetch customer data:", error)
      }
    }
    fetchCustomerData()
  }, [token])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch("/api/reports/summary?from=2025-01-01&to=2025-12-31", {
          headers: { Authorization: `Bearer ${token}` },
        })

        if (response.ok) {
          const summary = await response.json()
          setData({
            totalRevenue: summary.revenue || 245680,
            totalExpenses: summary.expenses || 45620,
            netProfit: summary.profit || 200060,
            totalProducts: 45,
            lowStockItems: 3,
            pendingOrders: 12,
            totalCustomers: 156,
            recentSales: [],
          })
        } else {
          // Use mock data if API fails
          setData({
            totalRevenue: 245680,
            totalExpenses: 45620,
            netProfit: 200060,
            totalProducts: 45,
            lowStockItems: 3,
            pendingOrders: 12,
            totalCustomers: 156,
            recentSales: [],
          })
        }
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error)
        // Use mock data on error
        setData({
          totalRevenue: 245680,
          totalExpenses: 45620,
          netProfit: 200060,
          totalProducts: 45,
          lowStockItems: 3,
          pendingOrders: 12,
          totalCustomers: 156,
          recentSales: [],
        })
      } finally {
        setLoading(false)
      }
    }

    if (token) {
      fetchData()
    } else {
      // Use mock data if no token
      setData({
        totalRevenue: 245680,
        totalExpenses: 45620,
        netProfit: 200060,
        totalProducts: 45,
        lowStockItems: 3,
        pendingOrders: 12,
        totalCustomers: 156,
        recentSales: [],
      })
      setLoading(false)
    }
  }, [token])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-slate-200 dark:border-slate-700 rounded-full" />
            <div className="absolute inset-0 w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 animate-pulse">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="dashboard-page sales-page p-1 md:p-2 space-y-3 sm:space-y-4 font-sans">
      {/* Premium Header with Greeting */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }} 
        animate={{ opacity: 1, y: 0 }}
        className="relative"
      >
        {/* Background gradient orb */}
        <div className="absolute -top-20 -right-20 w-64 h-64 bg-gradient-to-br from-primary/10 via-secondary/5 to-transparent rounded-full blur-3xl" />
        
        <div className="relative z-10">
          <p className="mb-2 text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 dark:text-slate-100">
            Welcome back, {firstName}!
          </p>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2 text-slate-900 dark:text-white">
            Dashboard
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm sm:text-base">
            Welcome back! Here's your business overview for today.
          </p>
        </div>
      </motion.div>

      {/* Premium Bento Grid Layout */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
        
        {/* Revenue Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <PremiumKPICard
            title="Total Revenue"
            value={data?.totalRevenue || 0}
            prefix="ETB "
            trend={12}
            icon={DollarSign}
            sparklineData={revenueSparkline}
            colorScheme="blue"
          />
        </motion.div>

        {/* Expenses Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <PremiumKPICard
            title="Total Expenses"
            value={data?.totalExpenses || 0}
            prefix="ETB "
            trend={-5}
            icon={TrendingDown}
            sparklineData={expenseSparkline}
            colorScheme="blue"
          />
        </motion.div>

        {/* Net Profit Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <PremiumKPICard
            title="Net Profit"
            value={data?.netProfit || 0}
            prefix="ETB "
            trend={18}
            icon={TrendingUp}
            sparklineData={profitSparkline}
            colorScheme="blue"
          />
        </motion.div>

        {/* Products Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <PremiumKPICard
            title="Total Products"
            value={data?.totalProducts || 0}
            trend={5}
            icon={Package}
            sparklineData={productsSparkline}
            colorScheme="blue"
          />
        </motion.div>

      </div>

      {/* Top Buyers Section */}
      {topBuyers.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="sales-surface rounded-2xl p-6 border border-blue-400/20 bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 text-slate-100"
        >
          <div className="flex items-center gap-3 mb-4">
            <Crown className="h-5 w-5 text-amber-400" />
            <h3 className="text-lg font-semibold">🏆 Top Buyers</h3>
          </div>
          <div className="space-y-3">
            {topBuyers.map((buyer, index) => (
              <div key={buyer.customer_id} className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                <div className="flex items-center gap-3">
                  <span className="text-lg font-bold text-amber-400">#{index + 1}</span>
                  <div>
                    <p className="font-medium">{buyer.name}</p>
                    <p className="text-xs text-slate-400 capitalize">{buyer.type}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-emerald-400">
                    ETB {(buyer.total_purchases || 0).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Second Row - Charts and Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
        
        {/* Revenue Insights - Takes 2 columns */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-2"
        >
          <div className="sales-surface relative overflow-hidden rounded-[24px] border border-blue-400/20 bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 text-slate-100 shadow-[0_18px_40px_rgba(2,6,23,0.35)] backdrop-blur-xl">
            <div className="pointer-events-none absolute -right-20 -top-16 h-56 w-56 rounded-full bg-blue-500/20 blur-3xl" />
            <div className="pointer-events-none absolute -left-24 bottom-0 h-56 w-56 rounded-full bg-cyan-500/10 blur-3xl" />
            <div className="p-4 sm:p-6">
              <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-blue-300/20">
                    <button
                      type="button"
                      onClick={() => setShowScaleMenu((prev) => !prev)}
                      className="inline-flex h-full w-full items-center justify-center rounded-xl"
                      aria-label="Adjust graph scale"
                    >
                      <SlidersHorizontal className="h-4.5 w-4.5 text-slate-100" />
                    </button>
                  </div>
                  <div className="flex flex-col">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-300">
                      Total Revenue
                    </p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <h3 className="text-lg font-semibold text-slate-100">
                        ETB {(data?.totalRevenue || 245680).toLocaleString()}
                      </h3>
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-300 ring-1 ring-emerald-300/20">
                        +12.4%
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="inline-flex h-10 items-center rounded-xl bg-white/10 p-1 ring-1 ring-blue-300/20">
                    <button
                      type="button"
                      onClick={() => setRevenueRange("Monthly")}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        revenueRange === "Monthly"
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-300"
                      }`}
                    >
                      Monthly
                    </button>
                    <button
                      type="button"
                      onClick={() => setRevenueRange("Yearly")}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        revenueRange === "Yearly"
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-300"
                      }`}
                    >
                      Yearly
                    </button>
                  </div>
                  <button
                    type="button"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-blue-300/20"
                    aria-label="More options"
                  >
                    <Ellipsis className="h-4 w-4 text-slate-300" />
                  </button>
                </div>
              </div>

              {showScaleMenu ? (
                <div className="mb-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-800/80">
                  <span className="px-1 text-xs font-medium text-slate-500 dark:text-slate-400">Y-axis</span>
                  <label className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
                    Max
                    <input
                      type="number"
                      min={1000}
                      step={1000}
                      value={yAxisMax}
                      onChange={(e) => setYAxisMax(Math.max(1000, Number(e.target.value) || 1000))}
                      className="w-20 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 outline-none dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100"
                    />
                  </label>
                  <label className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
                    Step
                    <input
                      type="number"
                      min={500}
                      step={500}
                      value={yAxisStep}
                      onChange={(e) => setYAxisStep(Math.max(500, Number(e.target.value) || 500))}
                      className="w-20 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 outline-none dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowScaleMenu(false)}
                    className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 dark:bg-slate-700 dark:text-slate-100 dark:ring-slate-600"
                  >
                    Done
                  </button>
                </div>
              ) : null}

              <div className="grid grid-cols-[58px_1fr] gap-3">
                <div className="relative h-64">
                  {[yAxisMax, yAxisMax - yAxisStep, yAxisMax - yAxisStep * 2, yAxisMax - yAxisStep * 3, 0]
                    .map((value) => Math.max(0, value))
                    .map((value, idx) => (
                    <span
                      key={`${value}-${idx}`}
                      className="absolute left-0 text-xs font-semibold text-slate-300/80"
                      style={{ top: `${idx * 25}%`, transform: "translateY(-50%)" }}
                    >
                      ETB {Math.round(value / 1000)}k
                    </span>
                  ))}
                </div>

                <div className="relative h-64">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="absolute left-0 right-0 border-t border-dashed border-blue-300/15"
                      style={{ top: `${idx * 25}%` }}
                    />
                  ))}

                  <div className="absolute inset-0 flex items-end justify-between gap-2 pb-8">
                    {["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((m, idx) => {
                      const v = revenueByMonth[idx] || 0
                      const ratio = Math.max(0, Math.min(v / yAxisMax, 1))
                      const barHeight = Math.max(36, Math.round(ratio * 180))
                      const isActive = idx === activeRevenueMonth

                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            if (idx === activeRevenueMonth) {
                              setShowRevenueTooltip((prev) => !prev)
                            } else {
                              setActiveRevenueMonth(idx)
                              setShowRevenueTooltip(false)
                            }
                          }}
                          className="relative flex flex-1 flex-col items-center justify-end"
                          aria-label={`Set active month ${m}`}
                        >
                          <div className="relative w-full">
                            <div
                              className={`mx-auto w-[26px] rounded-[10px] transition-colors ${
                                isActive
                                  ? "relative overflow-hidden bg-gradient-to-t from-cyan-500 via-blue-500 to-indigo-400 shadow-[0_12px_28px_rgba(56,189,248,0.45)] ring-1 ring-cyan-200/20"
                                  : "bg-slate-700/70 ring-1 ring-slate-600/50"
                              }`}
                              style={{ height: `${barHeight}px` }}
                            >
                              <div className={`absolute left-0 right-0 top-0 h-1/2 bg-gradient-to-b ${isActive ? "from-white/35 to-transparent" : "from-white/10 to-transparent"}`} />
                            </div>

                            {isActive && showRevenueTooltip ? (
                              <>
                                <div
                                  className="absolute left-1/2 h-4.5 w-4.5 -translate-x-1/2 rounded-full bg-cyan-300 ring-2 ring-slate-900"
                                  style={{ top: `${barHeight - 9}px` }}
                                />
                                <div
                                  className="absolute left-1/2 min-w-[170px] -translate-x-1/2 rounded-2xl border border-blue-200/20 bg-slate-900/95 px-3.5 py-2.5 text-left shadow-xl backdrop-blur-md"
                                  style={{ top: `${barHeight - 72}px` }}
                                >
                                  <p className="text-[11px] font-medium text-slate-300">{m}</p>
                                  <p className="text-[11px] font-medium text-slate-400">Earnings</p>
                                  <p className="mt-0.5 text-[18px] font-semibold leading-none text-white">
                                    ETB {v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </p>
                                </div>
                              </>
                            ) : null}
                          </div>
                          <span className={`mt-3 text-xs font-semibold ${isActive ? "text-cyan-300" : "text-slate-400"}`}>
                            {m}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
        >
          <div className="sales-surface relative h-full overflow-hidden rounded-2xl sm:rounded-3xl border border-blue-400/20 bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 text-slate-100 shadow-[0_18px_40px_rgba(2,6,23,0.35)] backdrop-blur-xl">
            <div className="pointer-events-none absolute -right-16 top-8 h-44 w-44 rounded-full bg-indigo-500/20 blur-3xl" />
            <div className="p-4 sm:p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-100">Sales Overview</p>
                  <p className="text-xs text-slate-300">Live performance pulse and target tracking</p>
                </div>
                <button type="button" className="h-9 w-9 rounded-xl border border-blue-300/25 bg-white/10 text-slate-300">
                  <span className="text-xl leading-none">...</span>
                </button>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4">
                <div className="relative mx-auto flex h-44 w-44 items-center justify-center">
                  <div
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: `conic-gradient(from -90deg, #3b82f6 0 ${Math.round(salesGrowthPct * 3.6)}deg, rgba(148,163,184,0.28) ${Math.round(salesGrowthPct * 3.6)}deg 360deg)`,
                    }}
                  />
                  <div className="absolute inset-3 rounded-full bg-slate-950/90" />
                  <div className="absolute inset-6 rounded-full bg-gradient-to-br from-slate-900/95 to-blue-950/60" />
                  <div className="relative text-center">
                    <p className="text-3xl font-black text-white">{salesGrowthPct.toFixed(1)}%</p>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">Growth</p>
                  </div>
                </div>

                <div className="rounded-2xl border border-blue-300/20 bg-slate-900/45 p-3">
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800/80">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 via-cyan-400 to-indigo-500"
                      style={{ width: `${Math.round(salesProgress * 100)}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs font-semibold text-slate-300">
                    <span>Completion</span>
                    <span>{Math.round(salesProgress * 100)}%</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-2xl border border-blue-300/20 bg-slate-900/55 px-3 py-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-300">Current Sales</p>
                    <p className="mt-1 text-sm font-black text-white">
                      ${salesCurrent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-blue-300/20 bg-slate-900/55 px-3 py-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-300">Target</p>
                    <p className="mt-1 text-sm font-black text-white">
                      ${salesTarget.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

      </div>

      {/* Third Row - Top Products and Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
        
        {/* Top Products */}
        {showWidget('topProducts') && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="lg:col-span-2"
        >
          <div className="
            sales-surface relative overflow-hidden
            border border-blue-400/20
            rounded-2xl sm:rounded-3xl
            bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 text-slate-100
            shadow-[0_18px_40px_rgba(2,6,23,0.35)] hover:shadow-[0_22px_46px_rgba(2,6,23,0.42)]
            backdrop-blur-xl transition-all duration-300
          ">
            {/* Decorative elements */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-violet-5 to-transparent rounded-full blur-3xl" />
            
            <div className="relative z-10 p-4 sm:p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Top Products
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Best selling items this month
                  </p>
                </div>
              </div>
              
              <div className="space-y-4">
                {topProducts.map((product, index) => (
                  <motion.div
                    key={product.name}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.6 + index * 0.1 }}
                    className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-sm font-bold text-slate-600 dark:text-slate-300">
                      {index + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-white">{product.name}</p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">{product.sales} sales</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-900 dark:text-white">ETB {product.revenue.toLocaleString()}</p>
                      <div className={`flex items-center gap-1 text-xs ${product.trend > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                        {product.trend > 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                        {Math.abs(product.trend)}%
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
        )}

        {/* Recent Activity */}
        {showWidget('activityFeed') && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55 }}
        >
          <div className="sales-surface h-full border border-blue-400/20 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 text-slate-100 shadow-[0_18px_40px_rgba(2,6,23,0.35)] backdrop-blur-xl transition-all duration-300">
            <div className="relative z-10 p-4 sm:p-6">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Recent Activity</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Latest updates</p>
                </div>
                <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  <Activity className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                </div>
              </div>

              <div className="space-y-4">
                {recentActivity.map((activity, index) => (
                  <motion.div
                    key={activity.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.6 + index * 0.1 }}
                    className="flex items-start gap-3 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <div
                      className={`
                        p-2 rounded-lg
                        ${activity.color === "emerald" ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400" : ""}
                        ${activity.color === "amber" ? "bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400" : ""}
                        ${activity.color === "blue" ? "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400" : ""}
                        ${activity.color === "purple" ? "bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400" : ""}
                      `}
                    >
                      <activity.icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{activity.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{activity.description}</p>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-slate-400">
                      <Clock className="w-3 h-3" />
                      {activity.time}
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
        )}
      </div>

      {/* Role-Based Dashboard Sections */}
      {(userRole === 'procurement' || userRole === 'admin' || userRole === 'manager') && (
        <div className="mt-6">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-violet-600" />
            Procurement Overview
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-700">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="w-4 h-4 text-amber-600" />
                <span className="text-xs font-medium text-amber-600">In Negotiation</span>
              </div>
              <p className="text-2xl font-bold text-amber-700 dark:text-amber-300">{procurementData.pendingNegotiations}</p>
            </div>
            <div className="p-4 rounded-xl bg-orange-50 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-700">
              <div className="flex items-center gap-2 mb-2">
                <Truck className="w-4 h-4 text-orange-600" />
                <span className="text-xs font-medium text-orange-600">Awaiting Delivery</span>
              </div>
              <p className="text-2xl font-bold text-orange-700 dark:text-orange-300">{procurementData.awaitingDelivery}</p>
            </div>
            <div className="p-4 rounded-xl bg-teal-50 dark:bg-teal-500/10 border border-teal-200 dark:border-teal-700">
              <div className="flex items-center gap-2 mb-2">
                <Package className="w-4 h-4 text-teal-600" />
                <span className="text-xs font-medium text-teal-600">Delivered Today</span>
              </div>
              <p className="text-2xl font-bold text-teal-700 dark:text-teal-300">{procurementData.deliveredToday}</p>
            </div>
            <div className="p-4 rounded-xl bg-violet-50 dark:bg-violet-500/10 border border-violet-200 dark:border-violet-700">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="w-4 h-4 text-violet-600" />
                <span className="text-xs font-medium text-violet-600">Price Reviews</span>
              </div>
              <p className="text-2xl font-bold text-violet-700 dark:text-violet-300">{procurementData.priceReviewsPending}</p>
            </div>
          </div>
        </div>
      )}

      {(userRole === 'accountant' || userRole === 'admin' || userRole === 'manager') && (
        <div className="mt-6">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-emerald-600" />
            Finance Overview
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-700">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-4 h-4 text-blue-600" />
                <span className="text-xs font-medium text-blue-600">Advance Pending</span>
              </div>
              <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">{accountantData.advancePending}</p>
            </div>
            <div className="p-4 rounded-xl bg-pink-50 dark:bg-pink-500/10 border border-pink-200 dark:border-pink-700">
              <div className="flex items-center gap-2 mb-2">
                <CreditCard className="w-4 h-4 text-pink-600" />
                <span className="text-xs font-medium text-pink-600">Final Payment</span>
              </div>
              <p className="text-2xl font-bold text-pink-700 dark:text-pink-300">{accountantData.finalPaymentPending}</p>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-700">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <span className="text-xs font-medium text-emerald-600">Reconciled</span>
              </div>
              <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">{accountantData.reconciled}</p>
            </div>
            <div className="p-4 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-700">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="w-4 h-4 text-red-600" />
                <span className="text-xs font-medium text-red-600">Damage Resolution</span>
              </div>
              <p className="text-2xl font-bold text-red-700 dark:text-red-300">{accountantData.damageResolutionsPending}</p>
            </div>
          </div>
        </div>
      )}

      {(userRole === 'inventory_staff' || userRole === 'admin' || userRole === 'manager') && (
        <div className="mt-6">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Package className="w-5 h-5 text-cyan-600" />
            Inventory Overview
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-700">
              <div className="flex items-center gap-2 mb-2">
                <Package className="w-4 h-4 text-indigo-600" />
                <span className="text-xs font-medium text-indigo-600">Ready to Receive</span>
              </div>
              <p className="text-2xl font-bold text-indigo-700 dark:text-indigo-300">{inventoryData.readyToReceive}</p>
            </div>
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-700">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                <span className="text-xs font-medium text-amber-600">Low Stock</span>
              </div>
              <p className="text-2xl font-bold text-amber-700 dark:text-amber-300">{inventoryData.lowStock}</p>
            </div>
            <div className="p-4 rounded-xl bg-teal-50 dark:bg-teal-500/10 border border-teal-200 dark:border-teal-700">
              <div className="flex items-center gap-2 mb-2">
                <Truck className="w-4 h-4 text-teal-600" />
                <span className="text-xs font-medium text-teal-600">Delivered Today</span>
              </div>
              <p className="text-2xl font-bold text-teal-700 dark:text-teal-300">{inventoryData.deliveredToday}</p>
            </div>
            <div className="p-4 rounded-xl bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-200 dark:border-cyan-700">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="w-4 h-4 text-cyan-600" />
                <span className="text-xs font-medium text-cyan-600">Inspections Pending</span>
              </div>
              <p className="text-2xl font-bold text-cyan-700 dark:text-cyan-300">{inventoryData.inspectionsPending}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
