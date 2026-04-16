"use client"

import { useState, useEffect, useRef } from "react"
import { motion } from "framer-motion"
import ModalPortal from "@/components/modal-portal"
import axios from "axios"
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  RefreshCw, 
  Package, 
  Search, 
  Calendar,
  Building2,
  TrendingUp,
  TrendingDown,
  MinusCircle,
  PlusCircle,
  Download,
  ChevronLeft,
  ChevronRight,
  User,
  X,
  ExternalLink,
  LayoutGrid,
  List
} from "lucide-react"
import { toast } from "sonner"

// Movement types
type MovementType = "purchase" | "sale" | "return" | "adjustment"

// Interface for inventory movement
interface InventoryMovement {
  movement_id: number
  product_id: number | null
  variant_id: number | null
  branch_id: number
  user_id: number | null
  movement_type: MovementType
  quantity: number
  reference_type: string | null
  reference_id: number | null
  notes: string | null
  movement_date: string
  created_at: string
  // Joined data
  product_name?: string
  variant_name?: string
  branch_name?: string
  user_name?: string
}

// Interface for branches
interface Branch {
  branch_id: number
  name: string
}

// Interface for products/variants
interface ProductVariant {
  variant_id: number
  product_id: number
  product_name: string
  variant_name: string
  sku: string
}

// Interface for users
interface User {
  user_id: number
  full_name: string
  username: string
}

// Pagination interface
interface PaginationInfo {
  page: number
  limit: number
  total: number
  totalPages: number
}

const API_BASE_URL = "http://localhost:5000/api"
const ITEMS_PER_PAGE = 15

export default function MovementHistoryPage() {
  const [movements, setMovements] = useState<InventoryMovement[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [variants, setVariants] = useState<ProductVariant[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  
  // Filters
  const [searchTerm, setSearchTerm] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [showAutocomplete, setShowAutocomplete] = useState(false)
  const [filterBranch, setFilterBranch] = useState<string>("")
  const [filterType, setFilterType] = useState<string>("")
  const [filterUser, setFilterUser] = useState<string>("")
  const [filterDateFrom, setFilterDateFrom] = useState<string>("")
  const [filterDateTo, setFilterDateTo] = useState<string>("")
  const [viewMode, setViewMode] = useState<"table" | "grid">("table")
  
  // Pagination
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: ITEMS_PER_PAGE,
    total: 0,
    totalPages: 0
  })
  
  // Reference modal
  const [showReferenceModal, setShowReferenceModal] = useState(false)
  const [referenceData, setReferenceData] = useState<any>(null)
  const [referenceLoading, setReferenceLoading] = useState(false)
  
  // Autocomplete ref
  const autocompleteRef = useRef<HTMLDivElement>(null)
  
  const getAuthHeaders = () => {
    const token = localStorage.getItem("token")
    return {
      Authorization: token ? `Bearer ${token}` : "",
      "Content-Type": "application/json",
    }
  }

  // Fetch movements from API
  const fetchMovements = async () => {
    try {
      setLoading(true)
      const response = await axios.get(`${API_BASE_URL}/inventory/movements`, {
        headers: getAuthHeaders(),
        params: {
          branch_id: filterBranch || undefined,
          movement_type: filterType || undefined,
          user_id: filterUser || undefined,
          date_from: filterDateFrom || undefined,
          date_to: filterDateTo || undefined,
          search: searchQuery || undefined,
          page: pagination.page,
          limit: pagination.limit
        }
      })
      
      if (response.data.success) {
        setMovements(response.data.data || [])
        if (response.data.pagination) {
          setPagination(prev => ({
            ...prev,
            total: response.data.pagination.total || 0,
            totalPages: response.data.pagination.totalPages || 0
          }))
        }
      }
    } catch (error) {
      console.error("Error fetching movements:", error)
      // Try alternative endpoint
      try {
        const altResponse = await axios.get(`${API_BASE_URL}/inventory-movements`, {
          headers: getAuthHeaders()
        })
        if (altResponse.data.success) {
          setMovements(altResponse.data.data || [])
        }
      } catch (altError) {
        console.error("Alternative endpoint also failed:", altError)
        toast.error("Failed to load inventory movements")
      }
    } finally {
      setLoading(false)
    }
  }

  // Fetch branches
  const fetchBranches = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/branches`, {
        headers: getAuthHeaders()
      })
      if (response.data.success) {
        setBranches(response.data.data || [])
      }
    } catch (error) {
      console.error("Error fetching branches:", error)
    }
  }

  // Fetch variants for search autocomplete
  const fetchVariants = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/products/variants`, {
        headers: getAuthHeaders()
      })
      if (response.data.success) {
        setVariants(response.data.data || [])
      }
    } catch (error) {
      console.error("Error fetching variants:", error)
    }
  }

  // Fetch users
  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/users`, {
        headers: getAuthHeaders()
      })
      if (response.data.success) {
        setUsers(response.data.data || [])
      }
    } catch (error) {
      console.error("Error fetching users:", error)
    }
  }

  // Fetch reference details
  const fetchReferenceDetails = async (refType: string, refId: number) => {
    setReferenceLoading(true)
    setShowReferenceModal(true)
    setReferenceData(null)
    
    try {
      let endpoint = ""
      switch (refType.toLowerCase()) {
        case "sale":
          endpoint = `${API_BASE_URL}/sales/${refId}`
          break
        case "purchase":
        case "purchase_order":
        case "po":
          endpoint = `${API_BASE_URL}/purchase-requests/${refId}`
          break
        case "return":
        case "sales_return":
          endpoint = `${API_BASE_URL}/sales/returns/${refId}`
          break
        default:
          endpoint = `${API_BASE_URL}/inventory/movements/reference/${refType}/${refId}`
      }
      
      const response = await axios.get(endpoint, {
        headers: getAuthHeaders()
      })
      
      if (response.data.success) {
        setReferenceData(response.data.data)
      } else {
        setReferenceData({ error: "Reference not found" })
      }
    } catch (error) {
      console.error("Error fetching reference:", error)
      setReferenceData({ error: "Failed to load reference details" })
    } finally {
      setReferenceLoading(false)
    }
  }

  // Export to CSV
  const exportToCSV = () => {
    const headers = ["Date", "Type", "Product", "Variant", "Branch", "Quantity", "Reference", "User", "Notes"]
    const rows = filteredMovements.map(m => [
      new Date(m.movement_date || m.created_at).toLocaleDateString(),
      m.movement_type,
      m.product_name || "",
      m.variant_name || "",
      m.branch_name || "",
      m.quantity,
      m.reference_type && m.reference_id ? `${m.reference_type} #${m.reference_id}` : "",
      m.user_name || "",
      m.notes || ""
    ])
    
    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(","))
    ].join("\n")
    
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    const url = URL.createObjectURL(blob)
    link.setAttribute("href", url)
    link.setAttribute("download", `movement_history_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = "hidden"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success("Exported to CSV successfully")
  }

  useEffect(() => {
    fetchMovements()
  }, [filterBranch, filterType, filterUser, filterDateFrom, filterDateTo, pagination.page])

  useEffect(() => {
    fetchBranches()
    fetchVariants()
    fetchUsers()
  }, [])

  // Close autocomplete when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (autocompleteRef.current && !autocompleteRef.current.contains(event.target as Node)) {
        setShowAutocomplete(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  // Handle search from autocomplete
  const handleAutocompleteSelect = (variant: ProductVariant) => {
    setSearchTerm(`${variant.product_name} - ${variant.variant_name}`)
    setSearchQuery(variant.variant_name)
    setShowAutocomplete(false)
  }

  // Handle search submit
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setSearchQuery(searchTerm)
    setPagination(prev => ({ ...prev, page: 1 }))
    fetchMovements()
  }

  // Filter movements by search term (for display)
  const filteredMovements = movements.filter(movement => {
    if (!searchTerm && !searchQuery) return true
    const search = (searchTerm || searchQuery).toLowerCase()
    return (
      movement.product_name?.toLowerCase().includes(search) ||
      movement.variant_name?.toLowerCase().includes(search) ||
      movement.movement_type.toLowerCase().includes(search) ||
      movement.notes?.toLowerCase().includes(search)
    )
  })

  // Filtered suggestions for autocomplete
  const filteredSuggestions = variants.filter(v => 
    v.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.variant_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.sku?.toLowerCase().includes(searchTerm.toLowerCase())
  ).slice(0, 8)

  // Get movement icon and color
  const getMovementStyle = (type: MovementType) => {
    switch (type) {
      case "purchase":
        return { icon: ArrowDownRight, color: "text-green-500", bg: "bg-green-100 dark:bg-green-900/30", rowBg: "bg-green-50/50 dark:bg-green-900/10" }
      case "sale":
        return { icon: ArrowUpRight, color: "text-red-500", bg: "bg-red-100 dark:bg-red-900/30", rowBg: "bg-red-50/50 dark:bg-red-900/10" }
      case "return":
        return { icon: RefreshCw, color: "text-purple-500", bg: "bg-purple-100 dark:bg-purple-900/30", rowBg: "bg-purple-50/50 dark:bg-purple-900/10" }
      case "adjustment":
        return { icon: MinusCircle, color: "text-orange-500", bg: "bg-orange-100 dark:bg-orange-900/30", rowBg: "bg-orange-50/50 dark:bg-orange-900/10" }
      default:
        return { icon: Package, color: "text-gray-500", bg: "bg-gray-100", rowBg: "" }
    }
  }

  // Format quantity display
  const formatQuantity = (qty: number, type: MovementType) => {
    const prefix = qty > 0 ? "+" : ""
    return `${prefix}${qty}`
  }

  // Calculate summary stats (based on filtered data)
  const summary = {
    totalIn: filteredMovements.filter(m => m.movement_type === "purchase" || m.movement_type === "return").reduce((sum, m) => sum + Math.abs(m.quantity), 0),
    totalOut: filteredMovements.filter(m => m.movement_type === "sale").reduce((sum, m) => sum + Math.abs(m.quantity), 0),
    adjustments: filteredMovements.filter(m => m.movement_type === "adjustment").reduce((sum, m) => sum + m.quantity, 0),
    netMovement: filteredMovements.reduce((sum, m) => sum + m.quantity, 0)
  }

  // Handle pagination
  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPagination(prev => ({ ...prev, page: newPage }))
    }
  }

  return (
    <div className="sales-page p-1 md:p-2 space-y-6">
      {/* Header */}
      <div className="sales-surface flex items-center justify-between rounded-3xl border border-blue-400/20 bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 p-6 text-slate-100 shadow-[0_18px_40px_rgba(2,6,23,0.35)] backdrop-blur-xl">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Inventory Movement History</h1>
          <p className="text-slate-300">Track all stock changes across branches</p>
        </div>
        <button
          onClick={exportToCSV}
          className="sales-cta inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg hover:bg-blue-700 transition-colors"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        {[
          { label: "Stock In", value: `+${summary.totalIn}`, icon: TrendingUp },
          { label: "Stock Out", value: `-${summary.totalOut}`, icon: TrendingDown },
          { label: "Adjustments", value: summary.adjustments > 0 ? `+${summary.adjustments}` : `${summary.adjustments}`, icon: MinusCircle },
          { label: "Net Movement", value: `${summary.netMovement > 0 ? "+" : ""}${summary.netMovement}`, icon: Package },
        ].map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.08 }}
            className="sales-surface rounded-2xl border border-blue-300/15 bg-white/70 p-4 text-slate-900 shadow-[0_18px_40px_rgba(2,6,23,0.22)] backdrop-blur-xl dark:bg-slate-900/60 dark:text-slate-100"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-200/70 text-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
                <stat.icon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm text-slate-600 dark:text-slate-300">{stat.label}</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{stat.value}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Filters */}
      <div className="sales-surface flex flex-wrap items-end gap-4 rounded-3xl border border-blue-300/15 bg-white/70 p-4 text-slate-900 shadow-[0_18px_40px_rgba(2,6,23,0.22)] backdrop-blur-xl dark:bg-slate-900/60 dark:text-slate-100">
        {/* Autocomplete Search */}
        <div className="relative flex-1 min-w-[250px]" ref={autocompleteRef}>
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search products or variants..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value)
              setShowAutocomplete(true)
            }}
            onFocus={() => setShowAutocomplete(true)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch(e as any)}
            className="sales-input w-full rounded-xl border border-blue-300/20 bg-white/70 py-2 pl-10 pr-10 text-slate-900 dark:bg-slate-900/70 dark:text-slate-100"
          />
          {searchTerm && (
            <button
              onClick={() => {
                setSearchTerm("")
                setSearchQuery("")
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          
          {/* Autocomplete Dropdown */}
          {showAutocomplete && filteredSuggestions.length > 0 && (
            <div className="absolute z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-blue-300/20 bg-white shadow-lg dark:bg-slate-900">
              {filteredSuggestions.map((variant) => (
                <button
                  key={variant.variant_id}
                  onClick={() => handleAutocompleteSelect(variant)}
                  className="flex w-full items-center justify-between px-4 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <div>
                    <span className="font-medium">{variant.product_name}</span>
                    <span className="text-slate-400"> - {variant.variant_name}</span>
                  </div>
                  {variant.sku && <span className="text-xs text-slate-400">{variant.sku}</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Branch Filter */}
        <select
          value={filterBranch}
          onChange={(e) => setFilterBranch(e.target.value)}
          className="sales-input min-w-[150px] rounded-xl border border-blue-300/20 bg-white/70 px-4 py-2 text-slate-900 dark:bg-slate-900/70 dark:text-slate-100"
        >
          <option value="">All Branches</option>
          {branches.map(branch => (
            <option key={branch.branch_id} value={branch.branch_id}>{branch.name}</option>
          ))}
        </select>

        {/* Type Filter */}
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="sales-input min-w-[130px] rounded-xl border border-blue-300/20 bg-white/70 px-4 py-2 text-slate-900 dark:bg-slate-900/70 dark:text-slate-100"
        >
          <option value="">All Types</option>
          <option value="purchase">Purchase</option>
          <option value="sale">Sale</option>
          <option value="return">Return</option>
          <option value="adjustment">Adjustment</option>
        </select>

        {/* User Filter */}
        <select
          value={filterUser}
          onChange={(e) => setFilterUser(e.target.value)}
          className="sales-input min-w-[130px] rounded-xl border border-blue-300/20 bg-white/70 px-4 py-2 text-slate-900 dark:bg-slate-900/70 dark:text-slate-100"
        >
          <option value="">All Users</option>
          {users.map(user => (
            <option key={user.user_id} value={user.user_id}>{user.full_name || user.username}</option>
          ))}
        </select>

        {/* Date Range */}
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-slate-400" />
          <input
            type="date"
            value={filterDateFrom}
            onChange={(e) => setFilterDateFrom(e.target.value)}
            className="sales-input rounded-xl border border-blue-300/20 bg-white/70 px-3 py-2 text-sm text-slate-900 dark:bg-slate-900/70 dark:text-slate-100"
          />
          <span className="text-slate-400">to</span>
          <input
            type="date"
            value={filterDateTo}
            onChange={(e) => setFilterDateTo(e.target.value)}
            className="sales-input rounded-xl border border-blue-300/20 bg-white/70 px-3 py-2 text-sm text-slate-900 dark:bg-slate-900/70 dark:text-slate-100"
          />
        </div>
        
        {/* Clear Filters */}
        {(filterBranch || filterType || filterUser || filterDateFrom || filterDateTo || searchTerm) && (
          <button
            onClick={() => {
              setFilterBranch("")
              setFilterType("")
              setFilterUser("")
              setFilterDateFrom("")
              setFilterDateTo("")
              setSearchTerm("")
              setSearchQuery("")
            }}
            className="px-4 py-2 text-sm text-slate-500 hover:text-slate-700 dark:text-slate-300 dark:hover:text-slate-100"
          >
            Clear Filters
          </button>
        )}

        <div className="flex items-center gap-1 rounded-xl border border-blue-300/20 bg-white/70 p-1 shadow-sm dark:border-blue-300/20 dark:bg-slate-900/70">
          <button
            type="button"
            onClick={() => setViewMode("table")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === "table"
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100"
            }`}
          >
            <List className="h-3.5 w-3.5" />
            Table
          </button>
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === "grid"
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Grid
          </button>
        </div>
      </div>

      {/* Movements */}
      {viewMode === "grid" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {loading ? (
            <div className="col-span-full rounded-2xl border border-blue-300/15 bg-white/70 p-6 text-center text-slate-600 dark:bg-slate-900/60 dark:text-slate-300">
              Loading movements...
            </div>
          ) : filteredMovements.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-blue-300/15 bg-white/70 p-6 text-center text-slate-600 dark:bg-slate-900/60 dark:text-slate-300">
              No movements found
            </div>
          ) : (
            filteredMovements.map((movement) => {
              const style = getMovementStyle(movement.movement_type as MovementType)
              const Icon = style.icon
              return (
                <motion.div
                  key={movement.movement_id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="sales-surface rounded-2xl border border-blue-300/15 bg-white/70 p-4 text-slate-900 shadow-[0_14px_30px_rgba(2,6,23,0.18)] backdrop-blur-xl dark:bg-slate-900/60 dark:text-slate-100"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-200/70 text-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
                        <Icon className={`h-4 w-4 ${style.color}`} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold">
                          {movement.product_name || "Unknown Product"}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {movement.variant_name || "No variant"} • {movement.branch_name || "Unknown branch"}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full border border-slate-200/60 bg-white/70 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700/60 dark:bg-slate-900/70 dark:text-slate-300">
                      {movement.movement_type.charAt(0).toUpperCase() + movement.movement_type.slice(1)}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <div>
                      <p className="uppercase tracking-wide">Date</p>
                      <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {new Date(movement.movement_date || movement.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <p className="uppercase tracking-wide">Quantity</p>
                      <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {formatQuantity(movement.quantity, movement.movement_type as MovementType)}
                      </p>
                    </div>
                    <div className="col-span-2">
                      <p className="uppercase tracking-wide">Reference</p>
                      {movement.reference_type && movement.reference_id ? (
                        <button
                          onClick={() => fetchReferenceDetails(movement.reference_type!, movement.reference_id!)}
                          className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-800 dark:text-blue-300"
                        >
                          {movement.reference_type} #{movement.reference_id}
                          <ExternalLink className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <p className="mt-1 text-sm text-slate-400">-</p>
                      )}
                    </div>
                    <div className="col-span-2">
                      <p className="uppercase tracking-wide">User</p>
                      <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
                        {movement.user_name || "System"}
                      </p>
                    </div>
                    {movement.notes && (
                      <div className="col-span-2">
                        <p className="uppercase tracking-wide">Notes</p>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                          {movement.notes}
                        </p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )
            })
          )}
        </div>
      )}

      {viewMode === "table" && (
        <div className="sales-surface overflow-hidden rounded-3xl border border-blue-400/20 bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 text-slate-100 shadow-[0_18px_40px_rgba(2,6,23,0.35)] backdrop-blur-xl">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="sales-thead bg-slate-800/65">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium">Date</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Type</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Product</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Variant</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Branch</th>
                <th className="px-4 py-3 text-right text-sm font-medium">Quantity</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Reference</th>
                <th className="px-4 py-3 text-left text-sm font-medium">User</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-300/15">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-300">
                    Loading movements...
                  </td>
                </tr>
              ) : filteredMovements.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-300">
                    No movements found
                  </td>
                </tr>
              ) : (
                filteredMovements.map((movement) => {
                  const style = getMovementStyle(movement.movement_type as MovementType)
                  const Icon = style.icon
                  return (
                    <motion.tr
                      key={movement.movement_id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className={`hover:bg-slate-800/35 ${style.rowBg}`}
                    >
                      <td className="px-4 py-3 text-sm">
                        {new Date(movement.movement_date || movement.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium ${style.bg} ${style.color}`}>
                          <Icon className="w-3 h-3" />
                          {movement.movement_type.charAt(0).toUpperCase() + movement.movement_type.slice(1)}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {movement.product_name || "-"}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {movement.variant_name || "-"}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {movement.branch_name || "-"}
                      </td>
                      <td className="px-4 py-3 text-sm text-right font-medium">
                        <span className={movement.quantity > 0 ? "text-green-600" : "text-red-600"}>
                          {formatQuantity(movement.quantity, movement.movement_type as MovementType)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {movement.reference_type && movement.reference_id ? (
                          <button
                            onClick={() => fetchReferenceDetails(movement.reference_type!, movement.reference_id!)}
                            className="flex items-center gap-1 text-blue-600 hover:text-blue-800 hover:underline"
                          >
                            {movement.reference_type} #{movement.reference_id}
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-300">
                        {movement.user_name || "-"}
                      </td>
                      <td className="max-w-[200px] truncate px-4 py-3 text-sm text-slate-300">
                        {movement.notes || "-"}
                      </td>
                    </motion.tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-blue-300/15 px-4 py-3">
            <div className="text-sm text-slate-300">
              Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} entries
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page === 1}
                className="rounded-lg border border-blue-300/20 p-2 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                  let pageNum: number
                  if (pagination.totalPages <= 5) {
                    pageNum = i + 1
                  } else if (pagination.page <= 3) {
                    pageNum = i + 1
                  } else if (pagination.page >= pagination.totalPages - 2) {
                    pageNum = pagination.totalPages - 4 + i
                  } else {
                    pageNum = pagination.page - 2 + i
                  }
                  return (
                    <button
                      key={pageNum}
                      onClick={() => handlePageChange(pageNum)}
                      className={`w-8 h-8 rounded-lg text-sm ${
                        pagination.page === pageNum
                          ? "bg-primary text-primary-foreground"
                          : "border border-blue-300/20 hover:bg-slate-800"
                      }`}
                    >
                      {pageNum}
                    </button>
                  )
                })}
              </div>
              <button
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.page === pagination.totalPages}
                className="rounded-lg border border-blue-300/20 p-2 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
      )}

      {/* Legend */}
      <div className="sales-surface flex flex-wrap gap-4 rounded-2xl border border-blue-400/20 bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 px-4 py-3 text-sm text-slate-300 shadow-[0_18px_40px_rgba(2,6,23,0.35)] backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <ArrowDownRight className="w-4 h-4 text-green-500" />
          <span>Purchase (Stock In)</span>
        </div>
        <div className="flex items-center gap-2">
          <ArrowUpRight className="w-4 h-4 text-red-500" />
          <span>Sale (Stock Out)</span>
        </div>
        <div className="flex items-center gap-2">
          <RefreshCw className="w-4 h-4 text-purple-500" />
          <span>Return (Stock In)</span>
        </div>
        <div className="flex items-center gap-2">
          <MinusCircle className="w-4 h-4 text-orange-500" />
          <span>Adjustment</span>
        </div>
      </div>

      {/* Reference Details Modal */}
      {showReferenceModal && (
        <ModalPortal>
          <div className="fixed inset-0 z-[999999] flex items-center justify-center bg-black/60">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-lg overflow-hidden rounded-3xl border border-blue-400/20 bg-gradient-to-br from-slate-900/90 via-blue-950/80 to-slate-900/90 text-slate-100 shadow-[0_18px_40px_rgba(2,6,23,0.45)] backdrop-blur-xl"
          >
            <div className="flex items-center justify-between border-b border-blue-300/20 px-6 py-4">
              <h3 className="text-lg font-semibold text-slate-100">Reference Details</h3>
              <button
                onClick={() => setShowReferenceModal(false)}
                className="rounded p-1 hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              {referenceLoading ? (
                <div className="flex items-center justify-center py-8">
                  <RefreshCw className="w-6 h-6 animate-spin text-slate-300" />
                </div>
              ) : referenceData?.error ? (
                <div className="py-8 text-center text-slate-300">
                  {referenceData.error}
                </div>
              ) : referenceData ? (
                <div className="space-y-4">
                  {Object.entries(referenceData).map(([key, value]) => (
                    <div key={key} className="flex justify-between">
                      <span className="capitalize text-slate-300">{key.replace(/_/g, ' ')}</span>
                      <span className="font-medium text-slate-100">{String(value) || '-'}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-slate-300">
                  No data available
                </div>
              )}
            </div>
          </motion.div>
          </div>
        </ModalPortal>
      )}
    </div>
  )
}
