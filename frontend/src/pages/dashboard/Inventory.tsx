"use client"

import { useEffect, useMemo, useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import axios from "axios"
import {
  Package,
  Plus,
  AlertTriangle,
  BarChart3,
  Building2,
  Tags,
  DollarSign,
  TrendingUp,
} from "lucide-react"
import { motion } from "framer-motion"
import {
  InventoryGrid,
  StockDetailModal,
  SmartPurchaseRequestForm,
  LowStockBanner,
  type InventoryProduct,
  type StockItem,
  type PurchaseRequestItem,
  type NewProductForm,
} from "@/components/modern-inventory"

const API_BASE_URL = "http://localhost:5000/api"

const getAuthHeaders = () => {
  const token = localStorage.getItem("token")
  return {
    Authorization: token ? `Bearer ${token}` : "",
  }
}


export default function InventoryPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [products, setProducts] = useState<InventoryProduct[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [suppliers, setSuppliers] = useState<{ id: number; name: string }[]>([])
  const [variantsByProduct, setVariantsByProduct] = useState<Record<number, any[]>>({})
  const [branches, setBranches] = useState<Record<number, string>>({})
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [selectedProductDetails, setSelectedProductDetails] = useState<any>(null)
  const [movementHistory, setMovementHistory] = useState<any[]>([])
  const [prefillRequest, setPrefillRequest] = useState<{ product: InventoryProduct; key: number } | null>(null)
  const [showPurchaseForm, setShowPurchaseForm] = useState(false)
  const [selectedStockItem, setSelectedStockItem] = useState<StockItem | null>(null)
  const [activeTab, setActiveTab] = useState<"grid" | "stock">("grid")

  const getImageUrl = (imagePath: string | null | undefined): string | undefined => {
    if (!imagePath) return undefined
    let cleaned = String(imagePath).trim()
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

    const encodedPath = cleaned
      .split("/")
      .map((segment, idx) => {
        if (idx === 0 || !segment) return segment
        return encodeURIComponent(segment)
      })
      .join("/")
    return encodedPath
  }

  const toStockItem = (product: any): StockItem => ({
    stock_id: product.stock_id || product.product_id,
    product_id: product.product_id,
    branch_id: product.branch_id || 1,
    branch_name: product.branch_name || branches[product.branch_id || 1],
    stock_quantity: Number(product.total_stock ?? product.stock_quantity ?? 0),
    low_threshold: Number(product.low_threshold ?? 0),
    category_id: product.category_id || 0,
    category_name: product.category_name,
    name: product.name,
    description: product.description,
    image_url: getImageUrl(product.card_image || product.image),
  })

  const fetchProducts = async () => {
    setLoadingProducts(true)
    try {
      const response = await axios.get(`${API_BASE_URL}/products`, {
        headers: getAuthHeaders(),
      })
      if (response.data.success) {
        const data = response.data.data || []
        const normalized = data.map((p: any) => ({
          ...p,
          image_url: getImageUrl(p.card_image || p.image),
        }))
        setProducts(normalized)
      } else {
        setProducts([])
      }
    } catch (error) {
      console.error("Error fetching products:", error)
      setProducts([])
    } finally {
      setLoadingProducts(false)
    }
  }

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/products/categories/list`, {
        headers: getAuthHeaders(),
      })
      if (response.data.success) {
        const data = response.data.data || []
        setCategories(data.map((c: any) => c.name))
      }
    } catch (error) {
      console.error("Error fetching categories:", error)
    }
  }

  const fetchSuppliers = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/suppliers`, {
        headers: getAuthHeaders(),
      })
      if (response.data.success) {
        const data = response.data.data || []
        setSuppliers(data.map((s: any) => ({ id: s.supplier_id, name: s.name })))
      }
    } catch (error) {
      console.error("Error fetching suppliers:", error)
    }
  }

  const fetchBranches = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/branches`, {
        headers: getAuthHeaders(),
      })
      if (response.data.success) {
        const data = response.data.data || []
        const map: Record<number, string> = {}
        data.forEach((b: any) => {
          map[b.branch_id] = b.name
        })
        setBranches(map)
      }
    } catch (error) {
      console.error("Error fetching branches:", error)
    }
  }

  const fetchVariants = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/variants`, {
        headers: getAuthHeaders(),
      })
      if (response.data.success) {
        const data = response.data.data || []
        const map: Record<number, any[]> = {}
        for (const v of data) {
          if (!map[v.product_id]) map[v.product_id] = []
          map[v.product_id].push({
            variant_id: v.variant_id,
            sku: v.sku,
            name: v.sku,
            cost_price: v.cost_price,
            stock_quantity: v.stock_quantity,
            low_threshold: v.low_threshold,
            retail_price: v.retail_price,
            wholesale_price: v.wholesale_price,
          })
        }
        setVariantsByProduct(map)
      }
    } catch (error) {
      console.error("Error fetching variants:", error)
    }
  }

  useEffect(() => {
    fetchProducts()
    fetchCategories()
    fetchSuppliers()
    fetchVariants()
    fetchBranches()
  }, [])

  useEffect(() => {
    if (Object.keys(variantsByProduct).length === 0) return
    setProducts((prev) =>
      prev.map((p) => ({
        ...p,
        variants: variantsByProduct[p.product_id] || [],
      }))
    )
  }, [variantsByProduct])

  // Determine current view based on URL path
  const getCurrentView = () => {
    const path = location.pathname
    if (path.includes("/receive")) return "receive"
    if (path.includes("/issues")) return "issues"
    if (path.includes("/transfer")) return "transfer"
    if (path.includes("/damaged")) return "damaged"
    if (path.includes("/reports")) return "reports"
    return "overview"
  }

  const currentView = getCurrentView()

  const handleProductClick = async (product: InventoryProduct) => {
    setSelectedStockItem(toStockItem(product))
    setSelectedProductDetails(null)
    setMovementHistory([])
    try {
      const response = await axios.get(`${API_BASE_URL}/products/${product.product_id}`, {
        headers: getAuthHeaders(),
      })
      if (response.data.success) {
        const detail = response.data.data
        setSelectedProductDetails(detail)
        setSelectedStockItem(toStockItem(detail))
      }
    } catch (error) {
      console.error("Error fetching product details:", error)
    }

    try {
      const response = await axios.get(`${API_BASE_URL}/inventory/movements`, {
        headers: getAuthHeaders(),
        params: { product_id: product.product_id },
      })
      if (response.data.success) {
        setMovementHistory(response.data.data || [])
      }
    } catch (error) {
      console.error("Error fetching movement history:", error)
    }
  }

  const handleAddToRequest = (product: InventoryProduct) => {
    setPrefillRequest({ product, key: Date.now() })
    setShowPurchaseForm(true)
  }

  const handleSubmitPurchaseRequest = async (items: PurchaseRequestItem[]) => {
    if (items.length === 0) return

    const supplierIds = Array.from(new Set(items.map((i) => i.supplier_id).filter(Boolean)))
    if (supplierIds.length !== 1) {
      window.alert("Please create a separate request per supplier.")
      return
    }

    const branchIds = Array.from(new Set(items.map((i) => i.branch_id || 1)))
    if (branchIds.length !== 1) {
      window.alert("Please create a separate request per branch.")
      return
    }

    // Get cost_price from products to auto-fill unit_cost
    const getCostPrice = (item: PurchaseRequestItem) => {
      if (item.variant_id && item.variant_id !== null) {
        const productVariants = variantsByProduct[item.product_id]
        const variant = productVariants?.find((v: any) => v.variant_id === item.variant_id)
        if (variant?.cost_price) return Number(variant.cost_price)
      }
      // Fall back to product's cost_price
      const product = products.find((p) => p.product_id === item.product_id)
      return product?.cost_price ? Number(product.cost_price) : 0
    }

    const payload = {
      supplier_id: supplierIds[0],
      branch_id: branchIds[0],
      priority: "normal",
      notes: null,
      items: items.map((item) => ({
        product_id: item.product_id,
        variant_id: item.variant_id || null,
        product_name: item.product_name,
        requested_quantity: item.requested_quantity,
        unit_cost: getCostPrice(item),
        notes: item.description || null,
      })),
    }

    try {
      await axios.post(`${API_BASE_URL}/purchase-requests`, payload, {
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
      })
      fetchProducts()
    } catch (error) {
      console.error("Failed to create purchase request:", error)
    }
  }

  const handleRequestRestock = (item: StockItem) => {
    const product = products.find((p) => p.product_id === item.product_id)
    if (product) {
      setPrefillRequest({ product, key: Date.now() })
    }
    setSelectedStockItem(null)
    setShowPurchaseForm(true)
  }

  const handleAddNewProduct = (product: NewProductForm) => {
    console.log("New product request:", product)
  }

  const handleAddNewCategory = (category: string) => {
    console.log("New category request:", category)
  }

  const stockItems = useMemo(() => {
    return products.map((p) => toStockItem(p))
  }, [products])

  const lowStockItems = useMemo(() => {
    return products
      .filter((p) => {
        const totalStock = Number(p.total_stock ?? p.stock_quantity ?? 0)
        const lowThreshold = Number(p.low_threshold ?? 0)
        const isLow = p.variant_low_stock ? true : totalStock <= lowThreshold
        return isLow
      })
      .map((p) => ({
        product_id: p.product_id,
        name: p.name,
        current_quantity: Number(p.total_stock ?? p.stock_quantity ?? 0),
        low_threshold: Number(p.low_threshold ?? 0),
        category_name: p.category_name,
      }))
  }, [products])

  const stats = useMemo(() => {
    const totalProducts = products.length
    const totalCategories = categories.length
    const lowStockCount = lowStockItems.length
    const totalValue = products.reduce((sum, p) => {
      const qty = Number(p.total_stock ?? p.stock_quantity ?? 0)
      const cost = Number(p.cost_price ?? 0)
      return sum + qty * cost
    }, 0)
    return [
      {
        title: "Total Products",
        value: totalProducts,
        icon: Package,
        color: "from-blue-500 to-blue-600",
        iconBg: "bg-blue-100 dark:bg-blue-900/30",
        iconColor: "text-blue-600 dark:text-blue-300",
        bgColor: "from-blue-50/80 to-blue-100/60 dark:from-blue-900/20 dark:to-blue-800/20",
        change: ""
      },
      {
        title: "Categories",
        value: totalCategories,
        icon: Tags,
        color: "from-purple-500 to-purple-600",
        iconBg: "bg-purple-100 dark:bg-purple-900/30",
        iconColor: "text-purple-600 dark:text-purple-300",
        bgColor: "from-purple-50/80 to-purple-100/60 dark:from-purple-900/20 dark:to-purple-800/20",
        change: ""
      },
      {
        title: "Low Stock",
        value: lowStockCount,
        icon: AlertTriangle,
        color: "from-amber-500 to-amber-600",
        iconBg: "bg-amber-100 dark:bg-amber-900/30",
        iconColor: "text-amber-600 dark:text-amber-300",
        bgColor: "from-amber-50/80 to-amber-100/60 dark:from-amber-900/20 dark:to-amber-800/20",
        change: ""
      },
      {
        title: "Total Value",
        value: `$${totalValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
        icon: DollarSign,
        color: "from-emerald-500 to-emerald-600",
        iconBg: "bg-emerald-100 dark:bg-emerald-900/30",
        iconColor: "text-emerald-600 dark:text-emerald-300",
        bgColor: "from-emerald-50/80 to-emerald-100/60 dark:from-emerald-900/20 dark:to-emerald-800/20",
        change: ""
      },
    ]
  }, [products, categories, lowStockItems])

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 via-blue-50/30 to-indigo-50/50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="p-1 md:p-2 space-y-8">
        {/* Render different views based on current route */}
        {currentView === "receive" ? (
          /* Receive Stock View */
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div>
              <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">
                Receive Stock
              </h1>
              <p className="text-slate-600 dark:text-slate-400 text-lg">
                Inspect and receive pending stock deliveries
              </p>
            </div>
            
            {/* Pending Receipts List */}
            <div className="grid gap-4">
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                      Receipt #RCV-001
                    </h3>
                    <p className="text-slate-600 dark:text-slate-400">
                      From: Tech Supplies Inc. • 5 items
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <button className="px-4 py-2 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 font-medium hover:bg-amber-500/30 transition-colors">
                      Inspect
                    </button>
                    <button className="px-4 py-2 rounded-xl bg-green-600 text-white font-medium hover:bg-green-700 transition-colors">
                      Accept
                    </button>
                  </div>
                </div>
              </div>
              
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                      Receipt #RCV-002
                    </h3>
                    <p className="text-slate-600 dark:text-slate-400">
                      From: Office Depot • 3 items
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <button className="px-4 py-2 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 font-medium hover:bg-amber-500/30 transition-colors">
                      Inspect
                    </button>
                    <button className="px-4 py-2 rounded-xl bg-green-600 text-white font-medium hover:bg-green-700 transition-colors">
                      Accept
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        ) : currentView === "issues" ? (
          /* Issues Report View */
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div>
              <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">
                Issues Report
              </h1>
              <p className="text-slate-600 dark:text-slate-400 text-lg">
                Track and manage inventory issues
              </p>
            </div>
            
            {/* Issues List */}
            <div className="grid gap-4">
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-red-100 dark:bg-red-900/30">
                      <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                        Damaged Items - Wireless Keyboard
                      </h3>
                      <p className="text-slate-600 dark:text-slate-400">
                        Reported: Jan 15, 2025 • Qty: 5 units
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button className="px-4 py-2 rounded-xl bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors">
                      Resolve
                    </button>
                  </div>
                </div>
              </div>
              
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-orange-100 dark:bg-orange-900/30">
                      <AlertTriangle className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                        Missing Items - USB-C Hub
                      </h3>
                      <p className="text-slate-600 dark:text-slate-400">
                        Reported: Jan 14, 2025 • Qty: 2 units
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button className="px-4 py-2 rounded-xl bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors">
                      Resolve
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        ) : currentView === "transfer" ? (
          /* Stock Transfer View */
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div>
              <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">
                Stock Transfer
              </h1>
              <p className="text-slate-600 dark:text-slate-400 text-lg">
                Transfer stock between branches
              </p>
            </div>
            
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 shadow-sm text-center py-12">
              <Package className="w-16 h-16 text-slate-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                Stock Transfer
              </h3>
              <p className="text-slate-600 dark:text-slate-400 mb-6">
                Transfer inventory between locations
              </p>
              <button
                onClick={() => navigate("/dashboard/inventory/transfer")}
                className="px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity"
              >
                Open Stock Transfer
              </button>
            </div>
          </motion.div>
        ) : currentView === "damaged" ? (
          /* Damaged Goods View */
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div>
              <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">
                Damaged Goods
              </h1>
              <p className="text-slate-600 dark:text-slate-400 text-lg">
                Track and manage damaged inventory
              </p>
            </div>
            
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 shadow-sm text-center py-12">
              <AlertTriangle className="w-16 h-16 text-slate-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                Damaged Goods Inventory
              </h3>
              <p className="text-slate-600 dark:text-slate-400">
                View and manage damaged items
              </p>
            </div>
          </motion.div>
        ) : currentView === "reports" ? (
          /* Inventory Reports View */
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div>
              <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">
                Inventory Reports
              </h1>
              <p className="text-slate-600 dark:text-slate-400 text-lg">
                View inventory analytics and reports
              </p>
            </div>
            
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 shadow-sm text-center py-12">
              <BarChart3 className="w-16 h-16 text-slate-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                Inventory Analytics
              </h3>
              <p className="text-slate-600 dark:text-slate-400">
                View detailed inventory reports
              </p>
            </div>
          </motion.div>
        ) : (
          /* Default: Overview View - existing content */
          <>
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">
              Inventory Management
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-lg">
              Track stock levels, manage products, and create purchase requests
            </p>
          </div>
          <motion.button
            whileHover={{ scale: 1.05, boxShadow: "0 20px 40px rgba(0,0,0,0.1)" }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowPurchaseForm(true)}
            className="inline-flex items-center gap-3 px-8 py-4 bg-linear-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-2xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300 dark:text-white dark:!text-white"
          >
            <Plus size={24} />
            Create Purchase Request
          </motion.button>
        </motion.div>

        {/* Low Stock Banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <LowStockBanner
            items={lowStockItems}
            onItemClick={(item) => {
              const product = products.find((p) => p.product_id === item.product_id)
              if (product) handleProductClick(product)
            }}
          />
        </motion.div>

        {/* Stats Cards - Same style as sales page */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {stats.map((stat, index) => (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.1 }}
              whileHover={{ y: -5, scale: 1.02 }}
              className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl shadow-slate-300/35 dark:border-blue-300/20 dark:bg-gradient-to-br dark:from-[#0b1529]/88 dark:via-[#0f2747]/82 dark:to-[#08111f]/88 dark:text-slate-100 dark:shadow-[0_18px_44px_rgba(2,6,23,0.42)] backdrop-blur-xl transition-all duration-300 dark:before:pointer-events-none dark:before:absolute dark:before:inset-0 dark:before:bg-[radial-gradient(120%_90%_at_0%_0%,rgba(96,165,250,0.20),transparent_45%),radial-gradient(90%_70%_at_100%_100%,rgba(56,189,248,0.10),transparent_45%)] dark:hover:border-blue-200/35 dark:hover:shadow-[0_24px_56px_rgba(2,6,23,0.52)]"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`w-12 h-12 ${stat.iconBg} rounded-2xl flex items-center justify-center shadow-[0_8px_18px_rgba(15,23,42,0.28)] ring-1 ring-white/10`}>
                  <stat.icon size={24} className={stat.iconColor} />
                </div>
                <div className={`flex items-center gap-1 px-3 py-1 rounded-full bg-linear-to-r ${stat.color} text-white text-xs font-semibold shadow-sm`}>
                  <TrendingUp size={12} />
                  {stat.change}
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-slate-600 dark:text-slate-300 text-sm font-medium">{stat.title}</p>
                <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">{stat.value}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Tabs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="flex gap-3"
        >
          {[
            { id: "grid", label: "Product Grid", icon: BarChart3 },
            { id: "stock", label: "Stock Levels", icon: Building2 },
          ].map((tab) => (
            <motion.button
              key={tab.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setActiveTab(tab.id as "grid" | "stock")}
              className={`px-6 py-3 rounded-xl font-medium text-sm flex items-center gap-2 transition-all ${
                activeTab === tab.id
                  ? "bg-blue-500/85 text-white shadow-lg"
                  : "border border-slate-200 bg-white text-slate-700 shadow-sm dark:border-blue-300/25 dark:bg-gradient-to-br dark:from-[#0b1529]/88 dark:via-[#0f2747]/82 dark:to-[#08111f]/88 dark:text-slate-200 dark:shadow-[0_10px_24px_rgba(2,6,23,0.30)] backdrop-blur-xl dark:hover:border-blue-200/40"
              }`}
            >
              <tab.icon size={18} />
              {tab.label}
            </motion.button>
          ))}
        </motion.div>

        {/* Content */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.3 }}
        >
          {activeTab === "grid" && (
            <InventoryGrid
              products={products}
              categories={categories}
              onProductClick={handleProductClick}
              onAddToRequest={handleAddToRequest}
            />
          )}

          {activeTab === "stock" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {stockItems.map((item, index) => (
                <motion.div
                  key={item.stock_id}
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  whileHover={{ y: -5, scale: 1.02 }}
                  onClick={() => setSelectedStockItem(item)}
                  className="relative overflow-hidden rounded-3xl border border-blue-300/20 bg-gradient-to-br from-[#0b1529]/88 via-[#0f2747]/82 to-[#08111f]/88 backdrop-blur-xl cursor-pointer shadow-[0_18px_44px_rgba(2,6,23,0.42)] transition-all duration-300 before:pointer-events-none before:absolute before:inset-0 before:bg-[radial-gradient(110%_70%_at_0%_0%,rgba(96,165,250,0.18),transparent_45%),radial-gradient(80%_60%_at_100%_100%,rgba(14,165,233,0.10),transparent_45%)] hover:border-blue-200/35 hover:shadow-[0_24px_56px_rgba(2,6,23,0.52)]"
                >
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-linear-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-[0_10px_20px_rgba(59,130,246,0.32)] ring-1 ring-blue-200/25">
                          <Package size={24} className="text-white" />
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">{item.name}</h3>
                          <p className="text-slate-500 dark:text-slate-300 text-sm">
                            {item.category_name} • {item.branch_name}
                          </p>
                        </div>
                      </div>

                      {item.stock_quantity <= item.low_threshold * 0.5 && (
                        <motion.div
                          animate={{
                            scale: [1, 1.2, 1],
                            opacity: [0.5, 1, 0.5],
                          }}
                          transition={{ duration: 2, repeat: Infinity }}
                          className="w-3 h-3 rounded-full bg-red-500 shadow-lg shadow-red-500/50"
                        />
                      )}
                    </div>

                    <div className="mb-2 relative z-10">
                      <div className="flex justify-between mb-2">
                        <span className="text-slate-600 dark:text-slate-300 text-sm font-medium">Stock Level</span>
                        <span className="text-slate-900 dark:text-slate-100 font-bold">
                          {item.stock_quantity}/{item.low_threshold}
                        </span>
                      </div>
                      <div className="relative h-3 bg-slate-200 dark:bg-slate-700/70 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{
                            width: `${Math.min(100, (item.stock_quantity / item.low_threshold) * 100)}%`,
                          }}
                          transition={{ duration: 0.8, ease: "easeOut" }}
                          className={`absolute inset-y-0 left-0 rounded-full ${
                            item.stock_quantity <= item.low_threshold * 0.5
                              ? "bg-linear-to-r from-red-500 to-red-600"
                              : item.stock_quantity <= item.low_threshold
                                ? "bg-linear-to-r from-amber-500 to-amber-600"
                                : "bg-linear-to-r from-emerald-500 to-emerald-600"
                          }`}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="px-6 py-4 bg-slate-900/45 border-t border-blue-300/15 flex gap-3">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedStockItem(item)
                      }}
                      className="flex-1 py-3 rounded-xl border border-blue-300/25 bg-slate-900/65 text-slate-100 font-medium text-sm hover:bg-slate-800/80 transition-colors"
                    >
                      View Details
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={(e) => {
                        e.stopPropagation()
                        handleRequestRestock(item)
                      }}
                      className="flex-1 py-3 rounded-xl bg-linear-to-r from-blue-600 to-indigo-600 text-white font-medium text-sm shadow-[0_10px_22px_rgba(37,99,235,0.35)] hover:from-blue-500 hover:to-indigo-500 transition-all"
                    >
                      Restock
                    </motion.button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Modals */}
        <StockDetailModal
          isOpen={!!selectedStockItem}
          onClose={() => setSelectedStockItem(null)}
          stockItem={selectedStockItem}
          variants={selectedProductDetails?.variants || []}
          movements={movementHistory}
          branchNameById={branches}
          onRequestRestock={handleRequestRestock}
        />

        <SmartPurchaseRequestForm
          isOpen={showPurchaseForm}
          onClose={() => setShowPurchaseForm(false)}
          products={products}
          suppliers={suppliers}
          onSubmit={handleSubmitPurchaseRequest}
          prefillProduct={prefillRequest?.product || null}
          prefillKey={prefillRequest?.key}
        />
        </>
        )}
      </div>
    </div>
  )
}

