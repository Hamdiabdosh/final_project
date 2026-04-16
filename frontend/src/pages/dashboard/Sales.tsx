"use client"

import { useState, useMemo, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import ModalPortal from "@/components/modal-portal"
import {
  Plus,
  Search,
  Filter,
  TrendingUp,
  DollarSign,
  ShoppingCart,
  CreditCard,
  Calendar,
  User,
  Package,
  BarChart3,
  PieChart,
  Activity,
  Eye,
  Download,
  MoreVertical,
  CheckCircle,
  Clock,
  XCircle,
  Trash2,
  Banknote,
  X
} from "lucide-react"
import Link from "@/src/lib/next-link"
import { PieChart as RechartsPieChart, Cell, ResponsiveContainer, Pie, Tooltip, Legend } from "recharts"
import { getAuthToken } from "@/lib/auth"

interface Sale {
  sale_id: number
  user_id: number
  sale_date: string
  payment_method: "Cash" | "Bank Transfer" | "Mobile Agent"
  total_amount: number
  created_at: string
  updated_at: string
  user_name?: string
  user_email?: string
}

const paymentColors = {
  "Cash": "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400",
  "Bank Transfer": "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  "Mobile Agent": "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400"
}

const statusColors = {
  completed: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400",
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
}

interface CartItem {
  id: number
  variantId?: number  // For product variants (e.g., specific thickness)
  name: string
  price: number
  qty: number
  pricingType: 'retail' | 'dozen'
  image?: string
}

interface Product {
  product_id: number
  product_name: string
  sku: string
  category?: string
  quantity: number
  retail_price: number
  wholesale_price: number
  wholesale_quantity: number
  is_active: boolean
}

const resolveMediaUrl = (rawPath?: string | null): string | undefined => {
  if (!rawPath) return undefined
  let cleaned = String(rawPath).trim()
  cleaned = cleaned.replace(/^['"]+|['"]+$/g, "")
  cleaned = cleaned.replace(/\\/g, "/")
  cleaned = cleaned.replace(/\/{2,}/g, "/")
  if (!cleaned) return undefined

  if (cleaned.startsWith("http://") || cleaned.startsWith("https://")) {
    try {
      const parsed = new URL(cleaned)
      cleaned = `${parsed.pathname}${parsed.search || ""}${parsed.hash || ""}`
    } catch {
      return cleaned
    }
  }

  const uploadsIndex = cleaned.toLowerCase().indexOf("/uploads/")
  if (uploadsIndex >= 0) {
    cleaned = cleaned.slice(uploadsIndex)
  } else if (cleaned.toLowerCase().startsWith("uploads/")) {
    cleaned = `/${cleaned}`
  } else if (!cleaned.startsWith("/")) {
    cleaned = `/uploads/${cleaned}`
  }

  return cleaned
}

const paymentMethodData = [
  { name: "Cash", value: 45, color: "#10b981" },
  { name: "Card", value: 35, color: "#3b82f6" },
  { name: "Transfer", value: 20, color: "#8b5cf6" }
]

export default function SalesPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedPayment, setSelectedPayment] = useState("All")
  const [selectedStatus, setSelectedStatus] = useState("All")
  const [showNewSaleModal, setShowNewSaleModal] = useState(false)
  const [cart, setCart] = useState<CartItem[]>([])
  const [paymentMethod, setPaymentMethod] = useState("Cash")
  const [paymentProof, setPaymentProof] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [discountPercentage, setDiscountPercentage] = useState(10) // Default 10% discount
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [productCategory, setProductCategory] = useState("All")
  const [productSort, setProductSort] = useState("name")
  const [sales, setSales] = useState<Sale[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [fetchLoading, setFetchLoading] = useState(true)
  const token = getAuthToken()

  // Fetch sales data
  const fetchSales = async () => {
    if (!token) {
      console.error('No auth token available')
      setFetchLoading(false)
      return
    }

    try {
      const response = await fetch('/api/sales', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })
      if (response.ok) {
        const data = await response.json()
        setSales(Array.isArray(data) ? data : [])
      } else {
        console.error('Failed to fetch sales:', response.status, response.statusText)
        setSales([])
      }
    } catch (error) {
      console.error('Error fetching sales:', error)
      setSales([])
    } finally {
      setFetchLoading(false)
    }
  }

  // Fetch products data
  const fetchProducts = async () => {
    if (!token) {
      console.error('No auth token available for products')
      return
    }

    try {
      const response = await fetch('/api/products', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })
      if (response.ok) {
        const data = await response.json()
        setProducts(Array.isArray(data) ? data : (data.data || []))
      } else {
        console.error('Failed to fetch products:', response.status, response.statusText)
        setProducts([])
      }
    } catch (error) {
      console.error('Error fetching products:', error)
      setProducts([])
    }
  }

  // Fetch data on component mount
  useEffect(() => {
    if (token) {
      fetchSales()
      fetchProducts()
    }
  }, [token])

  const filteredSales = useMemo(() => {
    return sales.filter(sale => {
      const matchesSearch = (sale.user_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                            (sale.user_email || '').toLowerCase().includes(searchTerm.toLowerCase())
      const matchesPayment = selectedPayment === "All" || sale.payment_method === selectedPayment
      return matchesSearch && matchesPayment
    })
  }, [searchTerm, selectedPayment, selectedStatus, sales])

  const categoryOptions = useMemo(() => {
    const set = new Set<string>()
    products.forEach((p) => {
      if (p.category) set.add(p.category)
    })
    return ["All", ...Array.from(set)]
  }, [products])

  const visibleProducts = useMemo(() => {
    let list = products.filter((p) => p.is_active !== false)
    if (productCategory !== "All") {
      list = list.filter((p) => (p.category || "Uncategorized") === productCategory)
    }
    if (productSort === "price_low") {
      list = [...list].sort((a, b) => (a.retail_price || 0) - (b.retail_price || 0))
    } else if (productSort === "price_high") {
      list = [...list].sort((a, b) => (b.retail_price || 0) - (a.retail_price || 0))
    } else if (productSort === "stock") {
      list = [...list].sort((a, b) => (b.quantity || 0) - (a.quantity || 0))
    } else {
      list = [...list].sort((a, b) => (a.product_name || "").localeCompare(b.product_name || ""))
    }
    return list
  }, [products, productCategory, productSort])


  const addToCart = (product: Product, pricingType: 'retail' | 'dozen') => {
    const price = pricingType === 'retail' ? (product.retail_price || 0) : (product.wholesale_price || 0)
    const rawProductImage = (product as any).image_url || (product as any).photo || (product as any).image || ""
    const productImage = resolveMediaUrl(rawProductImage) || ""
    const existing = cart.find((item) => item.id === product.product_id && item.pricingType === pricingType)
    if (existing) {
      setCart(cart.map((item) => (item.id === product.product_id && item.pricingType === pricingType ? { ...item, qty: item.qty + 1 } : item)))
    } else {
      setCart([...cart, { id: product.product_id, name: product.product_name, price, qty: 1, pricingType, image: productImage }])
    }
  }

  const removeFromCart = (id: number, pricingType: 'retail' | 'dozen') => {
    setCart(cart.filter((item) => !(item.id === id && item.pricingType === pricingType)))
  }

  const updateQty = (id: number, pricingType: 'retail' | 'dozen', qty: number) => {
    if (qty <= 0) {
      removeFromCart(id, pricingType)
    } else {
      setCart(cart.map((item) => (item.id === id && item.pricingType === pricingType ? { ...item, qty } : item)))
    }
  }

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0)
  const taxRate = 0.15 // 15% tax
  const discountAmount = (subtotal * discountPercentage) / 100
  const taxableAmount = subtotal - discountAmount
  const tax = Math.round(taxableAmount * taxRate * 100) / 100
  const total = Math.max(0, taxableAmount + tax)

  const handleCheckout = async () => {
    if (cart.length === 0) return
    if (paymentMethod !== "Cash" && !paymentProof) {
      alert("Please upload payment screenshot for this payment method.")
      return
    }

    setLoading(true)
    try {
      const response = await fetch("/api/sales", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          items: cart.map((item) => ({
            productId: item.id,
            variantId: item.variantId || null, // Include variant ID if available
            qty: item.qty,
            unitPrice: item.price,
          })),
          paymentMethod,
          totalAmount: total,
          discountPercentage: discountPercentage || 10, // Send discount to backend
        }),
      })

      if (response.ok) {
        setCart([])
        setPaymentProof(null)
        setPaymentMethod("Cash")
        alert("Sale recorded successfully!")
        setShowNewSaleModal(false)
        // Refresh sales data
        fetchSales()
      }
    } catch (error) {
      console.error("Failed to record sale:", error)
    } finally {
      setLoading(false)
    }
  }

  const handlePrintReceipt = () => {
    if (cart.length === 0) return
    const receiptRows = cart
      .map(
        (item) => `
        <tr>
          <td style="padding:8px 0;border-bottom:1px solid #e5e7eb;">${item.name}</td>
          <td style="padding:8px 0;border-bottom:1px solid #e5e7eb;text-align:center;">${item.qty}</td>
          <td style="padding:8px 0;border-bottom:1px solid #e5e7eb;text-align:right;">ETB ${(item.price * item.qty).toLocaleString()}</td>
        </tr>`
      )
      .join("")

    const receiptHtml = `
      <html>
        <head>
          <title>Receipt</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; color: #0f172a; }
            .card { max-width: 420px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; }
            h2 { margin: 0 0 8px; font-size: 20px; }
            .muted { color: #64748b; font-size: 12px; margin-bottom: 16px; }
            table { width: 100%; border-collapse: collapse; font-size: 14px; }
            .totals { margin-top: 14px; border-top: 1px solid #e2e8f0; padding-top: 12px; }
            .row { display: flex; justify-content: space-between; margin: 4px 0; }
            .grand { font-weight: 700; font-size: 16px; }
          </style>
        </head>
        <body>
          <div class="card">
            <h2>Sami General Trading</h2>
            <div class="muted">Sales Receipt | ${new Date().toLocaleString()}</div>
            <table>
              <thead>
                <tr>
                  <th style="text-align:left;padding-bottom:8px;">Product</th>
                  <th style="text-align:center;padding-bottom:8px;">Qty</th>
                  <th style="text-align:right;padding-bottom:8px;">Total</th>
                </tr>
              </thead>
              <tbody>${receiptRows}</tbody>
            </table>
            <div class="totals">
              <div class="row"><span>Subtotal</span><span>ETB ${subtotal.toLocaleString()}</span></div>
              <div class="row"><span>Discount ({discountPercentage}%)</span><span>-ETB ${discountAmount.toLocaleString()}</span></div>
              <div class="row"><span>Tax (15%)</span><span>ETB ${tax.toLocaleString()}</span></div>
              <div class="row grand"><span>Grand Total</span><span>ETB ${total.toLocaleString()}</span></div>
            </div>
          </div>
        </body>
      </html>
    `

    const printWindow = window.open("", "_blank", "width=520,height=700")
    if (!printWindow) return
    printWindow.document.open()
    printWindow.document.write(receiptHtml)
    printWindow.document.close()
    printWindow.focus()
    printWindow.print()
  }

  const salesStats = useMemo(() => {
    const totalSales = filteredSales.length
    const totalRevenue = filteredSales.reduce((sum, sale) => sum + sale.total_amount, 0)
    const avgOrderValue = totalSales > 0 ? totalRevenue / totalSales : 0
    const today = new Date().toDateString()
    const todaysRevenue = filteredSales
      .filter((sale) => new Date(sale.sale_date).toDateString() === today)
      .reduce((sum, sale) => sum + sale.total_amount, 0)

    return { totalSales, totalRevenue, avgOrderValue, todaysRevenue }
  }, [filteredSales])

  return (
    <div className="min-h-screen sales-page font-sans">
      <div className="p-1 md:p-2 space-y-8">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">
              Sales Management
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-lg">
              Track and manage all your sales transactions with modern analytics
            </p>
          </div>
          <Link href="/dashboard/sales/new">
            <motion.button
              whileHover={{ scale: 1.05, boxShadow: "0 20px 40px rgba(0,0,0,0.1)" }}
              whileTap={{ scale: 0.95 }}
              className="sales-cta inline-flex items-center gap-3 px-8 py-4 bg-blue-500/85 hover:bg-blue-500 text-white rounded-2xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <Plus size={24} />
              New Sale
            </motion.button>
          </Link>
        </motion.div>

        {/* KPI Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {[
            {
              title: "Total Sales",
              value: salesStats.totalSales,
              icon: ShoppingCart,
              color: "from-blue-500 to-blue-600",
              bgColor: "from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20",
              change: "+12%"
            },
            {
              title: "Total Revenue",
              value: `ETB ${salesStats.totalRevenue.toLocaleString()}`,
              icon: DollarSign,
              color: "from-emerald-500 to-emerald-600",
              bgColor: "from-emerald-50 to-emerald-100 dark:from-emerald-900/20 dark:to-emerald-800/20",
              change: "+18%"
            },
            {
              title: "Avg Order Value",
              value: `ETB ${Math.round(salesStats.avgOrderValue).toLocaleString()}`,
              icon: TrendingUp,
              color: "from-amber-500 to-amber-600",
              bgColor: "from-amber-50 to-amber-100 dark:from-amber-900/20 dark:to-amber-800/20",
              change: "+5%"
            },
            {
              title: "Today's Revenue",
              value: `ETB ${Math.round(salesStats.todaysRevenue).toLocaleString()}`,
              icon: Calendar,
              color: "from-indigo-500 to-indigo-600",
              bgColor: "from-indigo-50 to-indigo-100 dark:from-indigo-900/20 dark:to-indigo-800/20",
              change: "Today"
            }
          ].map((stat, index) => (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.1 }}
              whileHover={{ y: -5, scale: 1.02 }}
              className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-3xl p-6 shadow-[0_18px_40px_rgba(2,6,23,0.35)] hover:shadow-[0_22px_46px_rgba(2,6,23,0.42)] transition-all duration-300 text-slate-100 backdrop-blur-xl"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`w-12 h-12 bg-gradient-to-br ${stat.color} rounded-2xl flex items-center justify-center shadow-lg`}>
                  <stat.icon size={24} className="text-white" />
                </div>
                <div className={`flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r ${stat.color} text-white text-xs font-semibold`}>
                  <TrendingUp size={12} />
                  {stat.change}
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-slate-300 text-sm font-medium">{stat.title}</p>
                <p className="text-3xl font-bold text-slate-100">{stat.value}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Charts Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-1 lg:grid-cols-3 gap-8"
        >
          {/* Payment Methods Chart */}
          <div className="sales-surface lg:col-span-2 bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-3xl p-6 shadow-[0_18px_40px_rgba(2,6,23,0.35)] text-slate-100 backdrop-blur-xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-linear-to-br from-indigo-500 to-indigo-600 rounded-2xl flex items-center justify-center">
                <PieChart size={20} className="text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100">Payment Methods</h3>
                <p className="text-sm text-slate-300">Distribution of payment types</p>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={250}>
              <RechartsPieChart>
                <Pie
                  data={paymentMethodData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {paymentMethodData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => [`${value}%`, 'Percentage']}
                  contentStyle={{
                    backgroundColor: 'rgba(255,255,255,0.95)',
                    backdropFilter: 'blur(20px)',
                    border: '1px solid rgba(0,0,0,0.1)',
                    borderRadius: '16px',
                    boxShadow: '0 25px 50px rgba(0,0,0,0.15)',
                  }}
                />
                <Legend />
              </RechartsPieChart>
            </ResponsiveContainer>
          </div>

          {/* Recent Activity */}
          <div className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-3xl p-6 shadow-[0_18px_40px_rgba(2,6,23,0.35)] text-slate-100 backdrop-blur-xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-linear-to-br from-emerald-500 to-emerald-600 rounded-2xl flex items-center justify-center">
                <Activity size={20} className="text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100">Recent Activity</h3>
                <p className="text-sm text-slate-300">Latest transactions</p>
              </div>
            </div>
            <div className="space-y-4">
              {sales.slice(0, 4).map((sale, index) => (
                <motion.div
                  key={sale.sale_id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="flex items-center gap-3 p-3 bg-slate-800/45 border border-blue-300/15 rounded-xl"
                >
                  <div className="w-8 h-8 bg-linear-to-br from-blue-500 to-indigo-500 rounded-lg flex items-center justify-center">
                    <User size={16} className="text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-100 truncate">
                      {sale.user_name || 'Unknown User'}
                    </p>
                    <p className="text-xs text-slate-300">
                      ETB {sale.total_amount.toLocaleString()}
                    </p>
                  </div>
                  <div className="px-2 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400">
                    Completed
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Filters and Search */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-3xl p-6 shadow-[0_18px_40px_rgba(2,6,23,0.35)] text-slate-100 backdrop-blur-xl"
        >
          <div className="flex flex-col lg:flex-row gap-6 items-start lg:items-center justify-between">
            <div className="flex flex-col sm:flex-row gap-4 flex-1">
              {/* Search */}
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-300" size={20} />
                <input
                  type="text"
                  placeholder="Search by customer or seller..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="sales-input w-full pl-12 pr-4 py-3 bg-slate-900/70 border border-blue-300/20 rounded-2xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-transparent transition-all duration-200 placeholder:text-slate-400"
                />
              </div>

              {/* Payment Filter */}
              <select
                value={selectedPayment}
                onChange={(e) => setSelectedPayment(e.target.value)}
                className="sales-input px-4 py-3 bg-slate-900/70 border border-blue-300/20 rounded-2xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-transparent transition-all duration-200"
              >
                <option value="All">All Payments</option>
                <option value="Cash">Cash</option>
                <option value="Card">Card</option>
                <option value="Transfer">Transfer</option>
              </select>

              {/* Status Filter */}
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="sales-input px-4 py-3 bg-slate-900/70 border border-blue-300/20 rounded-2xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-transparent transition-all duration-200"
              >
                <option value="All">All Status</option>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div className="flex items-center gap-3">
              <Link href="/dashboard/sales/new">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="sales-cta px-6 py-3 bg-blue-600 text-white rounded-2xl font-semibold shadow-lg hover:shadow-xl hover:bg-blue-700 transition-all duration-300 flex items-center gap-2"
                >
                  <Plus size={18} />
                  New Sale
                </motion.button>
              </Link>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="sales-cta px-6 py-3 bg-blue-500/85 text-white rounded-2xl font-semibold shadow-lg hover:shadow-xl hover:bg-blue-500 transition-all duration-300 flex items-center gap-2"
              >
                <Download size={18} />
                Export
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* Sales Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-3xl overflow-hidden shadow-[0_18px_40px_rgba(2,6,23,0.35)] text-slate-100 backdrop-blur-xl"
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="sales-thead bg-slate-800/65">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">Date</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">Seller</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">Amount</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">Payment</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">Actions</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {filteredSales.map((sale, index) => (
                    <motion.tr
                      key={sale.sale_id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ delay: index * 0.02 }}
                      className="sales-row border-b border-blue-300/15 hover:bg-slate-800/45 transition-all duration-200"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Calendar size={16} className="text-slate-300" />
                          <span className="text-sm font-medium text-slate-100">
                            {new Date(sale.sale_date).toLocaleDateString()}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-linear-to-br from-blue-500 to-indigo-500 rounded-lg flex items-center justify-center">
                            <User size={16} className="text-white" />
                          </div>
                          <span className="font-medium text-slate-100">
                            {sale.user_name || 'Unknown User'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-lg font-bold text-slate-100">
                          ETB {sale.total_amount.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold ${
                          paymentColors[sale.payment_method as keyof typeof paymentColors] || paymentColors.Cash
                        }`}>
                          <CreditCard size={12} />
                          {sale.payment_method}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.95 }}
                            className="p-2 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400 transition-colors"
                          >
                            <Eye size={18} />
                          </motion.button>
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.95 }}
                            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700/60 rounded-xl text-slate-300 transition-colors"
                          >
                            <MoreVertical size={18} />
                          </motion.button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>

          {/* Empty State */}
          {filteredSales.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-16"
            >
              <div className="w-24 h-24 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-6">
                <ShoppingCart size={48} className="text-slate-400" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">No sales found</h3>
              <p className="text-slate-600 dark:text-slate-400 mb-6">
                {searchTerm || selectedPayment !== "All" || selectedStatus !== "All"
                  ? "Try adjusting your filters or search terms"
                  : "Start by creating your first sale"}
              </p>
              {!searchTerm && selectedPayment === "All" && selectedStatus === "All" && (
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowNewSaleModal(true)}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-semibold transition-colors"
                  >
                    <Plus size={20} />
                    Create First Sale
                  </motion.button>
                </motion.div>
              )}
            </motion.div>
          )}
        </motion.div>
      </div>

      {/* New Sale Modal */}
      <ModalPortal>
      <AnimatePresence>
        {showNewSaleModal && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[999999] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
              onClick={() => setShowNewSaleModal(false)}
            >
              {/* Modal Content */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="relative z-[1000000] w-full max-w-6xl max-h-[90vh] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900 flex flex-col"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-r from-blue-500/20 via-indigo-500/15 to-cyan-500/20" />
                {/* Header */}
                <div className="relative flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white">New Sale</h2>
                    <p className="text-slate-500 dark:text-slate-400">Fast POS interface for recording sales</p>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.1, rotate: 90 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setShowNewSaleModal(false)}
                    className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                  >
                    <X size={24} />
                  </motion.button>
                </div>

                {/* Modal Body */}
                <div className="flex-1 overflow-y-auto p-6">
                  <div className="grid lg:grid-cols-3 gap-6">
                    {/* Products */}
                    <div className="lg:col-span-2 space-y-6">
                      <div className="bg-gradient-to-b from-white to-slate-50 dark:from-slate-900 dark:to-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 shadow-sm">
                        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                          <h3 className="font-bold text-lg text-slate-900 dark:text-white">Available Products</h3>
                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              value={productCategory}
                              onChange={(e) => setProductCategory(e.target.value)}
                              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                            >
                              {categoryOptions.map((category) => (
                                <option key={category} value={category}>{category}</option>
                              ))}
                            </select>
                            <select
                              value={productSort}
                              onChange={(e) => setProductSort(e.target.value)}
                              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                            >
                              <option value="name">Sort: Name</option>
                              <option value="price_low">Sort: Price Low</option>
                              <option value="price_high">Sort: Price High</option>
                              <option value="stock">Sort: Stock</option>
                            </select>
                          </div>
                        </div>
                        <div className="grid md:grid-cols-2 gap-4 max-h-96 overflow-y-auto [&::-webkit-scrollbar]:w-3 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-400 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb:hover]:bg-gray-500 [&::-webkit-scrollbar]:opacity-0 hover:[&::-webkit-scrollbar]:opacity-100 transition-opacity duration-300">
                          {visibleProducts.map((product) => (
                            <motion.div
                              key={product.product_id}
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              className="overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-sm transition-colors hover:border-primary dark:border-slate-700 dark:bg-slate-800"
                            >
                              <div
                                className="h-32 w-full bg-slate-100 dark:bg-slate-700"
                                onClick={() => setSelectedProduct(product)}
                              >
                                {((product as any).image_url || (product as any).photo || (product as any).image) ? (
                                  <img
                                    src={resolveMediaUrl((product as any).image_url || (product as any).photo || (product as any).image)}
                                    alt={product.product_name}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full items-center justify-center text-2xl font-bold text-slate-500 dark:text-slate-300">
                                    {product.product_name.slice(0, 2).toUpperCase()}
                                  </div>
                                )}
                              </div>
                              <div className="space-y-3 p-4">
                                <div>
                                  <p className="truncate font-semibold text-slate-900 dark:text-slate-100">{product.product_name}</p>
                                  <p className="text-xs text-slate-500 dark:text-slate-400">SKU: {product.sku}</p>
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
                                    ETB {(product.retail_price || 0).toLocaleString()}
                                  </span>
                                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                                    Stock: {product.quantity || 0}
                                  </span>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  <button
                                    onClick={() => addToCart(product, 'retail')}
                                    className="rounded-lg bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                                  >
                                    Add Retail
                                  </button>
                                  <button
                                    onClick={() => addToCart(product, 'dozen')}
                                    className="rounded-lg border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                  >
                                    Add Dozen
                                  </button>
                                </div>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Cart Summary */}
                    <div className="sticky top-4 bg-gradient-to-b from-white to-slate-50 dark:from-slate-900 dark:to-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 h-fit shadow-sm">
                      <h3 className="font-bold text-lg mb-4 text-slate-900 dark:text-white">Cart</h3>

                      {/* Cart Items */}
                      <div className="space-y-3 mb-6 max-h-64 overflow-y-auto scrollbar scrollbar-thumb-primary scrollbar-track-muted/30 scrollbar-w-2 hover:scrollbar-thumb-primary/80">
                        {cart.length === 0 ? (
                          <p className="text-muted-foreground text-center py-8">No items in cart</p>
                        ) : (
                          cart.map((item) => (
                            <motion.div
                              key={`${item.id}-${item.pricingType}`}
                              initial={{ opacity: 0, x: 20 }}
                              animate={{ opacity: 1, x: 0 }}
                              className="flex items-center justify-between p-3 bg-muted rounded-lg"
                            >
                              <div className="flex flex-1 items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-md bg-slate-100 dark:bg-slate-700">
                                  {item.image ? (
                                    <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                                  ) : (
                                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-200">
                                      {item.name.slice(0, 2).toUpperCase()}
                                    </span>
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate font-medium text-sm">{item.name}</p>
                                  <p className="text-xs text-muted-foreground">
                                    ETB {item.price} ({item.pricingType === 'retail' ? 'retail' : 'dozen'})
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => updateQty(item.id, item.pricingType, item.qty - 1)}
                                  className="px-2 py-1 hover:bg-background rounded"
                                >
                                  -
                                </button>
                                <span className="w-6 text-center font-semibold">{item.qty}</span>
                                <button
                                  onClick={() => updateQty(item.id, item.pricingType, item.qty + 1)}
                                  className="px-2 py-1 hover:bg-background rounded"
                                >
                                  +
                                </button>
                                <button
                                  onClick={() => removeFromCart(item.id, item.pricingType)}
                                  className="ml-2 p-1 hover:bg-destructive/10 rounded text-destructive"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </motion.div>
                          ))
                        )}
                      </div>

                      {/* Totals */}
                      <div className="border-t border-border pt-4 space-y-2 mb-6">
                        <div className="flex justify-between text-sm">
                          <span>Subtotal:</span>
                          <span>ETB {total.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between font-bold text-lg">
                          <span>Total:</span>
                          <span className="text-primary">ETB {total.toLocaleString()}</span>
                        </div>
                      </div>

                      {/* Payment Method */}
                      <div className="space-y-3 mb-6">
                        <label className="text-sm font-medium">Payment Method</label>
                        <div className="space-y-2">
                          {[
                            { value: "Cash", label: "Cash", icon: Banknote },
                            { value: "Bank Transfer", label: "Bank Transfer", icon: CreditCard },
                            { value: "Mobile Agent", label: "Mobile Agent", icon: DollarSign },
                          ].map(({ value, label, icon: Icon }) => (
                            <label
                              key={value}
                              className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-all ${
                                paymentMethod === value
                                  ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                                  : "border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                              }`}
                            >
                              <input
                                type="radio"
                                name="payment"
                                value={value}
                                checked={paymentMethod === value}
                                onChange={(e) => {
                                  const next = e.target.value
                                  setPaymentMethod(next)
                                  if (next === "Cash") setPaymentProof(null)
                                }}
                                className="w-4 h-4"
                              />
                              <Icon size={18} />
                              <span>{label}</span>
                            </label>
                          ))}
                        </div>
                        {(paymentMethod === "Bank Transfer" || paymentMethod === "Mobile Agent") && (
                          <div className="mt-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 dark:border-slate-600 dark:bg-slate-800/60">
                            <label className="mb-2 block text-xs font-medium text-slate-300">
                              Upload payment screenshot
                            </label>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => setPaymentProof(e.target.files?.[0] || null)}
                              className="block w-full text-xs file:mr-3 file:rounded-md file:border-0 file:bg-blue-600 file:px-3 file:py-1.5 file:text-white hover:file:bg-blue-700"
                            />
                            {paymentProof && (
                              <div className="mt-2 rounded-md border border-slate-200 bg-white p-2 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                                Selected: {paymentProof.name}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Checkout Button */}
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handlePrintReceipt}
                        disabled={cart.length === 0}
                        className="mb-3 w-full py-3 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 disabled:opacity-50 transition-colors"
                      >
                        Print Receipt
                      </motion.button>

                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleCheckout}
                        disabled={cart.length === 0 || loading}
                        className="w-full py-3 bg-primary text-primary-foreground rounded-lg font-bold hover:opacity-90 disabled:opacity-50 transition-opacity"
                      >
                        {loading ? "Processing..." : "Complete Sale"}
                      </motion.button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>

            {/* Product Detail Modal */}
            {selectedProduct && (
              <ModalPortal>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-[999999] bg-black/50 flex items-center justify-center p-4"
                  onClick={() => setSelectedProduct(null)}
                >
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="z-[1000000] bg-card border border-border rounded-xl p-6 max-w-md w-full"
                    onClick={(e) => e.stopPropagation()}
                  >
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-xl">{selectedProduct.product_name}</h3>
                    <button
                      onClick={() => setSelectedProduct(null)}
                      className="p-2 hover:bg-muted rounded-lg transition-colors"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div className="bg-muted/50 p-4 rounded-lg">
                      <h4 className="font-semibold mb-3">Choose Pricing Option</h4>
                      <div className="space-y-3">
                        <div className="flex justify-between items-center p-3 border border-border rounded-lg">
                          <div>
                            <span className="font-medium">Retail</span>
                            <p className="text-sm text-muted-foreground">Per unit</p>
                          </div>
                          <span className="font-bold text-primary">ETB {(selectedProduct.retail_price || 0).toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between items-center p-3 border border-border rounded-lg">
                          <div>
                            <span className="font-medium">Wholesale</span>
                            <p className="text-sm text-muted-foreground">{selectedProduct.wholesale_quantity} units</p>
                          </div>
                          <span className="font-bold text-primary">ETB {(selectedProduct.wholesale_price || 0).toLocaleString()}</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                          addToCart(selectedProduct, 'retail')
                          setSelectedProduct(null)
                        }}
                        className="py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity"
                      >
                        Add Retail
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                          addToCart(selectedProduct, 'dozen')
                          setSelectedProduct(null)
                        }}
                        className="py-3 bg-secondary text-secondary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity"
                      >
                        Add Wholesale
                      </motion.button>
                    </div>

                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setSelectedProduct(null)}
                      className="w-full py-2 bg-muted text-muted-foreground rounded-lg font-medium hover:bg-muted/80 transition-colors"
                    >
                      Cancel
                    </motion.button>
                  </div>
                  </motion.div>
                </motion.div>
              </ModalPortal>
            )}
          </>
        )}
      </AnimatePresence>
      </ModalPortal>
    </div>
  )
}




