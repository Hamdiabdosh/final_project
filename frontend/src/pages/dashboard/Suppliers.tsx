
"use client"

import { useEffect, useMemo, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import ModalPortal from "@/components/modal-portal"
import axios from "axios"
import {
  ArrowUpRight,
  Building2,
  Calendar,
  CheckCircle,
  Edit2,
  Filter,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  Trash2,
  User,
  X,
  AlertTriangle,
} from "lucide-react"
import { toast } from "sonner"

interface Supplier {
  supplier_id: number
  name: string
  phone: string
  email: string
  address: string
  tax_type: "VAT" | "TOT" | "EXEMPT" | "NONE"
  tin_number: string | null
  vat_registration_number?: string | null
  created_by: number
  updated_by: number | null
  created_at: string
  updated_at: string | null
  is_active?: boolean
  transaction_count?: number
}

interface SupplierStats {
  total: number
  withPhone: number
  withEmail: number
  missingAnyContact: number
  addedLast30Days: number
}

type ModalMode = "add" | "edit" | "view"
type SupplierFilter = "all" | "withPhone" | "withEmail" | "missingContact"
type SupplierSort = "newest" | "alphabetical" | "updated"

const filterOptions: { id: SupplierFilter; label: string }[] = [
  { id: "all", label: "All suppliers" },
  { id: "withPhone", label: "With phone" },
  { id: "withEmail", label: "With email" },
  { id: "missingContact", label: "Missing contact" },
]

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
})

function parseDate(value: string | null): Date {
  if (!value) return new Date(0)
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? new Date(0) : date
}

// API base URL - change this to match your backend
const API_BASE_URL = "http://localhost:5000/api"

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [activeFilter, setActiveFilter] = useState<SupplierFilter>("all")
  const [sortBy, setSortBy] = useState<SupplierSort>("newest")
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [showModal, setShowModal] = useState(false)
  const [modalMode, setModalMode] = useState<ModalMode>("add")
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    tax_type: "NONE" as "VAT" | "TOT" | "EXEMPT" | "NONE",
    tin_number: "",
    vat_registration_number: "",
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    loadSuppliers()
  }, [searchTerm])

  const stats: SupplierStats = useMemo(() => {
    const now = new Date()
    const last30Days = new Date(now)
    last30Days.setDate(now.getDate() - 30)

    const withPhone = suppliers.filter((s) => s.phone && s.phone.trim() !== "").length
    const withEmail = suppliers.filter((s) => s.email && s.email.trim() !== "").length
    const missingAnyContact = suppliers.filter((s) => !s.phone?.trim() || !s.email?.trim()).length
    const addedLast30Days = suppliers.filter((s) => parseDate(s.created_at) >= last30Days).length

    return {
      total: suppliers.length,
      withPhone,
      withEmail,
      missingAnyContact,
      addedLast30Days,
    }
  }, [suppliers])

  const activeInactive = useMemo(() => {
    const active = suppliers.filter((s) => s.is_active !== false).length
    const inactive = suppliers.filter((s) => s.is_active === false).length
    return { active, inactive }
  }, [suppliers])

  const topSuppliersByTransactions = useMemo(() => {
    const withCounts = suppliers.map((s) => {
      const anySupplier = s as unknown as Record<string, unknown>
      const count =
        (typeof s.transaction_count === "number" ? s.transaction_count : null) ??
        (typeof anySupplier.transactions_count === "number" ? (anySupplier.transactions_count as number) : null) ??
        (typeof anySupplier.total_transactions === "number" ? (anySupplier.total_transactions as number) : null) ??
        0
      return { supplier: s, count }
    })

    return withCounts
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
  }, [suppliers])

  const filteredSuppliers = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()

    const bySearch = suppliers.filter((s) => {
      if (!query) return true
      return (
        s.name.toLowerCase().includes(query) ||
        (s.phone && s.phone.toLowerCase().includes(query)) ||
        (s.email && s.email.toLowerCase().includes(query)) ||
        (s.address && s.address.toLowerCase().includes(query))
      )
    })

    const byFilter = bySearch.filter((s) => {
      switch (activeFilter) {
        case "withPhone":
          return s.phone && s.phone.trim() !== ""
        case "withEmail":
          return s.email && s.email.trim() !== ""
        case "missingContact":
          return !s.phone?.trim() || !s.email?.trim()
        default:
          return true
      }
    })

    return [...byFilter].sort((a, b) => {
      if (sortBy === "alphabetical") return a.name.localeCompare(b.name)
      if (sortBy === "updated") return parseDate(b.updated_at).getTime() - parseDate(a.updated_at).getTime()
      return parseDate(b.created_at).getTime() - parseDate(a.created_at).getTime()
    })
  }, [suppliers, searchTerm, activeFilter, sortBy])

  const getAuthHeaders = () => {
    const token = localStorage.getItem("token")
    return {
      Authorization: token ? `Bearer ${token}` : "",
      "Content-Type": "application/json",
    }
  }

  const loadSuppliers = async (showLoadingToast = false) => {
    setIsLoading(true)
    try {
      const params: Record<string, string> = {}
      if (searchTerm.trim()) {
        params.search = searchTerm.trim()
      }
      
      const response = await axios.get(`${API_BASE_URL}/suppliers`, {
        headers: getAuthHeaders(),
        params,
      })

      if (response.data.success) {
        setSuppliers(response.data.data || [])
      } else {
        toast.error(response.data.message || "Failed to load suppliers")
        setSuppliers([])
      }
    } catch (error: any) {
      console.error("Failed to load suppliers:", error)
      
      let errorMessage = "Failed to load suppliers. Please check your connection."
      
      if (error.response) {
        if (error.response.status === 401) {
          errorMessage = "Unauthorized. Please log in again."
        } else if (error.response.data?.message) {
          errorMessage = error.response.data.message
        }
      } else if (error.request) {
        errorMessage = "Unable to connect to server. Is the backend running?"
      }
      
      toast.error(errorMessage)
      setSuppliers([])
    } finally {
      setIsLoading(false)
    }
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}
    
    if (!formData.name.trim()) {
      newErrors.name = "Supplier name is required"
    } else if (formData.name.trim().length < 2) {
      newErrors.name = "Name must be at least 2 characters"
    } else if (formData.name.trim().length > 255) {
      newErrors.name = "Name must not exceed 255 characters"
    }
    
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address"
    }
    
    if (formData.phone && !/^[\d\s\-\+\(\)]{7,50}$/.test(formData.phone)) {
      newErrors.phone = "Please enter a valid phone number"
    }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const resetForm = () => {
    setFormData({ name: "", phone: "", email: "", address: "", tax_type: "NONE", tin_number: "", vat_registration_number: "" })
    setErrors({})
    setSelectedSupplier(null)
  }

  const openAddModal = () => {
    setModalMode("add")
    resetForm()
    setShowModal(true)
  }

  const openEditModal = (supplier: Supplier) => {
    setModalMode("edit")
    setSelectedSupplier(supplier)
    setFormData({
      name: supplier.name,
      phone: supplier.phone || "",
      email: supplier.email || "",
      address: supplier.address || "",
      tax_type: (supplier.tax_type as "VAT" | "TOT" | "EXEMPT" | "NONE") || "NONE",
      tin_number: supplier.tin_number || "",
      vat_registration_number: supplier.vat_registration_number || "",
    })
    setErrors({})
    setShowModal(true)
  }

  const openViewModal = (supplier: Supplier) => {
    setModalMode("view")
    setSelectedSupplier(supplier)
    setShowModal(true)
  }

  const handleAddSupplier = async () => {
    if (!validateForm()) {
      toast.error("Please fix the validation errors")
      return
    }
    
    setIsSubmitting(true)
    try {
      const response = await axios.post(
        `${API_BASE_URL}/suppliers`,
        {
          name: formData.name.trim(),
          phone: formData.phone.trim() || null,
          email: formData.email.trim().toLowerCase() || null,
          address: formData.address.trim() || null,
          tax_type: formData.tax_type || "NONE",
          tin_number: formData.tin_number.trim() || null,
          vat_registration_number: formData.vat_registration_number.trim() || null,
        },
        { headers: getAuthHeaders() }
      )

      if (response.data.success) {
        toast.success("Supplier created successfully!")
        setSuppliers([response.data.data, ...suppliers])
        setShowModal(false)
        resetForm()
      } else {
        toast.error(response.data.message || "Failed to create supplier")
      }
    } catch (error: any) {
      console.error("Failed to add supplier:", error)
      
      let errorMessage = "Failed to create supplier. Please try again."
      
      if (error.response) {
        if (error.response.status === 400 && error.response.data?.errors) {
          // Handle validation errors from backend
          const backendErrors = error.response.data.errors
          const newErrors: Record<string, string> = {}
          backendErrors.forEach((err: string) => {
            if (err.toLowerCase().includes("name")) newErrors.name = err
            if (err.toLowerCase().includes("email")) newErrors.email = err
            if (err.toLowerCase().includes("phone")) newErrors.phone = err
          })
          setErrors(newErrors)
          errorMessage = "Please fix the validation errors"
        } else if (error.response.status === 409) {
          errorMessage = error.response.data.message || "A supplier with this name already exists"
        } else if (error.response.data?.message) {
          errorMessage = error.response.data.message
        }
      } else if (error.request) {
        errorMessage = "Unable to connect to server"
      }
      
      toast.error(errorMessage)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdateSupplier = async () => {
    if (!selectedSupplier || !validateForm()) {
      toast.error("Please fix the validation errors")
      return
    }
    
    setIsSubmitting(true)
    try {
      const response = await axios.put(
        `${API_BASE_URL}/suppliers/${selectedSupplier.supplier_id}`,
        {
          name: formData.name.trim(),
          phone: formData.phone.trim() || null,
          email: formData.email.trim().toLowerCase() || null,
          address: formData.address.trim() || null,
          tax_type: formData.tax_type || "NONE",
          tin_number: formData.tin_number.trim() || null,
          vat_registration_number: formData.vat_registration_number.trim() || null,
        },
        { headers: getAuthHeaders() }
      )

      if (response.data.success) {
        toast.success("Supplier updated successfully!")
        setSuppliers(suppliers.map((s) => (s.supplier_id === selectedSupplier.supplier_id ? response.data.data : s)))
        setShowModal(false)
        resetForm()
      } else {
        toast.error(response.data.message || "Failed to update supplier")
      }
    } catch (error: any) {
      console.error("Failed to update supplier:", error)
      
      let errorMessage = "Failed to update supplier. Please try again."
      
      if (error.response) {
        if (error.response.status === 400 && error.response.data?.errors) {
          const backendErrors = error.response.data.errors
          const newErrors: Record<string, string> = {}
          backendErrors.forEach((err: string) => {
            if (err.toLowerCase().includes("name")) newErrors.name = err
            if (err.toLowerCase().includes("email")) newErrors.email = err
            if (err.toLowerCase().includes("phone")) newErrors.phone = err
          })
          setErrors(newErrors)
          errorMessage = "Please fix the validation errors"
        } else if (error.response.status === 404) {
          errorMessage = "Supplier not found"
        } else if (error.response.status === 409) {
          errorMessage = error.response.data.message || "A supplier with this name already exists"
        } else if (error.response.data?.message) {
          errorMessage = error.response.data.message
        }
      } else if (error.request) {
        errorMessage = "Unable to connect to server"
      }
      
      toast.error(errorMessage)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteSupplier = async (id: number) => {
    try {
      const response = await axios.delete(`${API_BASE_URL}/suppliers/${id}`, {
        headers: getAuthHeaders(),
      })

      if (response.data.success) {
        toast.success("Supplier deleted successfully!")
        setSuppliers(suppliers.filter((s) => s.supplier_id !== id))
      } else {
        toast.error(response.data.message || "Failed to delete supplier")
      }
    } catch (error: any) {
      console.error("Failed to delete supplier:", error)
      
      let errorMessage = "Failed to delete supplier. Please try again."
      
      if (error.response) {
        if (error.response.status === 404) {
          errorMessage = "Supplier not found"
        } else if (error.response.data?.message) {
          errorMessage = error.response.data.message
        }
      } else if (error.request) {
        errorMessage = "Unable to connect to server"
      }
      
      toast.error(errorMessage)
    }
  }

  const contactCoverage = stats.total === 0 ? 0 : Math.round(((stats.withPhone + stats.withEmail) / (stats.total * 2)) * 100)

  return (
    <div className="suppliers-page min-h-screen">
      <div className="relative space-y-6 p-1 md:p-2">
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="sales-surface relative overflow-hidden rounded-3xl border border-blue-400/20 bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 p-8 shadow-[0_18px_40px_rgba(2,6,23,0.35)] text-slate-100 backdrop-blur-xl"
        >
          {/* Background decorative elements */}
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-gradient-to-br from-cyan-300/30 to-blue-400/20 blur-3xl" />
          <div className="absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-gradient-to-br from-violet-300/20 to-purple-400/15 blur-3xl" />
          
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-4xl font-black tracking-tight text-slate-100 md:text-5xl">Suppliers</h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={openAddModal}
                className="sales-cta inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-lg hover:shadow-xl hover:bg-blue-700 transition-all duration-300"
              >
                <Plus className="h-5 w-5" />
                Add Supplier
              </button>
            </div>
          </div>
        </motion.section>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.05, type: "spring", stiffness: 100 }}
            className="sales-surface group relative overflow-hidden rounded-3xl border border-blue-400/20 bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 p-6 text-slate-100 shadow-[0_18px_40px_rgba(2,6,23,0.35)] backdrop-blur-xl"
          >
            <div className="relative">
              <div className="mb-4 flex items-center justify-between">
                <div className="rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 p-3 shadow-lg shadow-slate-900/20">
                  <Building2 className="h-5 w-5 text-white" />
                </div>
              </div>
              <p className="text-xs font-bold uppercase tracking-widest text-slate-300">Total Suppliers</p>
              <p className="mt-3 text-4xl font-black tracking-tight text-slate-100">{stats.total}</p>
              <p className="mt-2 text-sm font-medium text-slate-300">{stats.addedLast30Days} added last 30d</p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.1, type: "spring", stiffness: 100 }}
            className="sales-surface group relative overflow-hidden rounded-3xl border border-blue-400/20 bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 p-6 text-slate-100 shadow-[0_18px_40px_rgba(2,6,23,0.35)] backdrop-blur-xl"
          >
            <div className="relative">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-300">Active vs Inactive</p>
              <div className="mt-4 grid grid-cols-2 gap-4">
                <div className="rounded-2xl border border-blue-300/15 bg-slate-900/60 p-4">
                  <p className="text-xs font-semibold text-slate-300">Active</p>
                  <p className="mt-2 text-3xl font-black text-slate-100">{activeInactive.active}</p>
                </div>
                <div className="rounded-2xl border border-blue-300/15 bg-slate-900/60 p-4">
                  <p className="text-xs font-semibold text-slate-300">Inactive</p>
                  <p className="mt-2 text-3xl font-black text-slate-100">{activeInactive.inactive}</p>
                </div>
              </div>
              <p className="mt-3 text-sm font-medium text-slate-300">Suppliers marked active by status</p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.15, type: "spring", stiffness: 100 }}
            className="sales-surface group relative overflow-hidden rounded-3xl border border-blue-400/20 bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 p-6 text-slate-100 shadow-[0_18px_40px_rgba(2,6,23,0.35)] backdrop-blur-xl"
          >
            <div className="relative">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-300">Top Suppliers by Transactions</p>
              <div className="mt-4 space-y-3">
                {topSuppliersByTransactions.every((x) => x.count === 0) ? (
                  <p className="text-sm text-slate-300">No transaction totals available yet.</p>
                ) : (
                  topSuppliersByTransactions.map(({ supplier, count }) => (
                    <div key={supplier.supplier_id} className="flex items-center justify-between gap-3 rounded-2xl border border-blue-300/15 bg-slate-900/60 px-4 py-3">
                      <p className="min-w-0 truncate text-sm font-semibold text-slate-100">{supplier.name}</p>
                      <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-slate-100">{count}</span>
                    </div>
                  ))
                )}
              </div>
              <p className="mt-3 text-sm font-medium text-slate-300">Uses `transaction_count` from the API when available</p>
            </div>
          </motion.div>
        </section>

        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="sales-surface relative overflow-hidden rounded-3xl border border-blue-400/20 bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 p-5 shadow-[0_18px_40px_rgba(2,6,23,0.35)] text-slate-100 backdrop-blur-xl md:p-6"
        >
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="relative w-full xl:max-w-xl">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-300" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name, email, phone or address..."
                className="sales-input w-full rounded-xl border border-blue-300/20 bg-slate-900/70 py-3 pl-11 pr-4 text-sm text-slate-100 outline-none ring-blue-400 transition focus:ring-2 placeholder:text-slate-400"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 rounded-xl border border-blue-300/20 bg-slate-900/70 px-3 py-2">
                <Filter className="h-4 w-4 text-slate-300" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SupplierSort)}
                  className="bg-transparent text-sm font-medium text-slate-100 outline-none"
                >
                  <option value="newest">Newest first</option>
                  <option value="alphabetical">A-Z</option>
                  <option value="updated">Recently updated</option>
                </select>
              </div>
            </div>
          </div>
        </motion.section>

        {isLoading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="h-10 w-10 animate-spin text-cyan-600" />
          </div>
        ) : filteredSuppliers.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            className="sales-surface relative overflow-hidden rounded-3xl border border-blue-400/20 bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 p-12 text-center shadow-[0_18px_40px_rgba(2,6,23,0.35)] text-slate-100 backdrop-blur-xl"
          >
            <div className="absolute -right-20 -top-20 h-48 w-48 rounded-full bg-gradient-to-br from-cyan-300/20 to-blue-400/15 blur-3xl" />
            <div className="absolute -bottom-16 -left-16 h-32 w-32 rounded-full bg-gradient-to-br from-violet-300/15 to-purple-400/10 blur-2xl" />
            
            <div className="relative">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-slate-700 to-slate-800">
                <Building2 className="h-10 w-10 text-slate-100" />
              </div>
              <h3 className="mt-6 text-2xl font-bold text-slate-100">No suppliers found</h3>
              <p className="mx-auto mt-3 max-w-md text-sm text-slate-300">
                {searchTerm 
                  ? "Try adjusting your search criteria" 
                  : "Start by adding your first supplier to build your vendor database"}
              </p>
              {!searchTerm && (
                <button
                  onClick={openAddModal}
                  className="sales-cta mt-8 inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-lg hover:shadow-xl hover:bg-blue-700 transition-all duration-300"
                >
                  <Plus className="h-5 w-5" />
                  Add Supplier
                </button>
              )}
            </div>
          </motion.div>
        ) : (
          <div className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-2xl overflow-hidden shadow-[0_18px_40px_rgba(2,6,23,0.35)] text-slate-100 backdrop-blur-xl">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="sales-thead bg-slate-800/65">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">Supplier</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">Contact</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">Address</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">Tax Type</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">TIN Number</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">Created</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSuppliers.map((supplier, index) => (
                    <motion.tr
                      key={supplier.supplier_id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: index * 0.02 }}
                      className="border-b border-blue-300/15 hover:bg-slate-800/45 transition-colors cursor-pointer"
                      onClick={() => openViewModal(supplier)}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-cyan-600 to-blue-700 rounded-xl flex items-center justify-center">
                            <span className="text-white font-bold text-sm">
                              {supplier.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                            </span>
                          </div>
                          <div>
                            <div className="font-medium text-slate-100">{supplier.name}</div>
                            <div className="text-sm text-slate-300">ID: {supplier.supplier_id}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-slate-300">
                          <div>{supplier.email || '-'}</div>
                          {supplier.phone && <div className="text-xs">{supplier.phone}</div>}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-300">
                        {supplier.address || '-'}
                      </td>
                      <td className="px-6 py-4">
                        {supplier.tax_type === 'VAT' && (
                          <span className="inline-flex items-center rounded-full bg-amber-100 dark:bg-amber-900/40 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:text-amber-200">VAT (15%)</span>
                        )}
                        {supplier.tax_type === 'TOT' && (
                          <span className="inline-flex items-center rounded-full bg-purple-100 dark:bg-purple-900/40 px-2.5 py-0.5 text-xs font-medium text-purple-800 dark:text-purple-200">TOT (2%)</span>
                        )}
                        {supplier.tax_type === 'EXEMPT' && (
                          <span className="inline-flex items-center rounded-full bg-cyan-100 dark:bg-cyan-900/40 px-2.5 py-0.5 text-xs font-medium text-cyan-800 dark:text-cyan-200">EXEMPT</span>
                        )}
                        {supplier.tax_type === 'NONE' && (
                          <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-700/40 px-2.5 py-0.5 text-xs font-medium text-slate-800 dark:text-slate-300">No Tax</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-300">
                        {supplier.tin_number || '-'}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-300">
                        {supplier.created_at ? dateFormatter.format(parseDate(supplier.created_at)) : '-'}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={(e) => { e.stopPropagation(); openEditModal(supplier); }}
                            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-700/60 hover:text-cyan-300"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleDeleteSupplier(supplier.supplier_id); }}
                            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-700/60 hover:text-rose-300"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <ModalPortal>
        <AnimatePresence>
          {showModal && (
            <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
                onClick={() => setShowModal(false)}
              />

              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 16 }}
                className="relative z-[1000000] w-full max-w-lg max-h-[80vh] overflow-y-auto rounded-3xl border border-slate-200 dark:border-blue-400/20 bg-white/80 dark:bg-gradient-to-br dark:from-slate-900/80 dark:via-blue-950/75 dark:to-slate-900/80 shadow-[0_18px_40px_rgba(2,6,23,0.35)] backdrop-blur-xl text-slate-900 dark:text-slate-100"
              >
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-blue-300/20 px-5 py-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    {modalMode === "add" && "Create Supplier"}
                    {modalMode === "edit" && "Edit Supplier"}
                    {modalMode === "view" && "Supplier Profile"}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    {modalMode === "view" ? "Detailed supplier information" : "Keep your supplier database clean and complete"}
                  </p>
                </div>
                <button
                  onClick={() => setShowModal(false)}
                  className="rounded-lg p-2 text-slate-600 dark:text-slate-300 transition hover:bg-slate-700/60"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-5">
                {modalMode === "view" && selectedSupplier ? (
                  <div className="space-y-5">
                    <div className="flex items-center gap-4 rounded-2xl border border-slate-200 dark:border-blue-300/20 bg-slate-800/40 p-4">
                      <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-600 to-blue-700 text-xl font-bold text-white">
                        {selectedSupplier.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">{selectedSupplier.name}</p>
                        <p className="text-sm text-slate-600 dark:text-slate-300">Supplier #{selectedSupplier.supplier_id}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <div className="rounded-xl border border-slate-200 dark:border-blue-300/20 bg-slate-800/40 p-4">
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-600 dark:text-slate-300">Phone</p>
                        <p className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">{selectedSupplier.phone || "Not set"}</p>
                      </div>
                      <div className="rounded-xl border border-slate-200 dark:border-blue-300/20 bg-slate-800/40 p-4">
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-600 dark:text-slate-300">Email</p>
                        <p className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">{selectedSupplier.email || "Not set"}</p>
                      </div>
                      <div className="rounded-xl border border-slate-200 dark:border-blue-300/20 bg-slate-800/40 p-4 md:col-span-2">
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-600 dark:text-slate-300">Address</p>
                        <p className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">{selectedSupplier.address || "Not set"}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-300">
                      <span>Created: {selectedSupplier.created_at ? dateFormatter.format(parseDate(selectedSupplier.created_at)) : "Unknown"}</span>
                      <span>Updated: {selectedSupplier.updated_at ? dateFormatter.format(parseDate(selectedSupplier.updated_at)) : "Never"}</span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-900 dark:text-slate-100">Supplier Name *</label>
                      <input
                        value={formData.name}
                        onChange={(e) => {
                          setFormData({ ...formData, name: e.target.value })
                          if (errors.name) setErrors({ ...errors, name: "" })
                        }}
                        placeholder="Enter supplier name"
                        className={`w-full rounded-xl border bg-background dark:bg-slate-900/70 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none ring-blue-400 transition focus:ring-2 ${
                          errors.name ? "border-rose-400" : "border-slate-200 dark:border-blue-300/20"
                        }`}
                      />
                      {errors.name && (
                        <div className="mt-1.5 flex items-center gap-1 text-xs text-rose-500">
                          <AlertTriangle className="h-3 w-3" />
                          {errors.name}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <label className="mb-2 block text-sm font-medium text-slate-900 dark:text-slate-100">Phone</label>
                        <input
                          value={formData.phone}
                          onChange={(e) => {
                            setFormData({ ...formData, phone: e.target.value })
                            if (errors.phone) setErrors({ ...errors, phone: "" })
                          }}
                          placeholder="+251 11 123 4567"
                          className={`w-full rounded-xl border bg-background dark:bg-slate-900/70 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none ring-blue-400 transition focus:ring-2 ${
                            errors.phone ? "border-rose-400" : "border-slate-200 dark:border-blue-300/20"
                          }`}
                        />
                        {errors.phone && (
                          <div className="mt-1.5 flex items-center gap-1 text-xs text-rose-500">
                            <AlertTriangle className="h-3 w-3" />
                            {errors.phone}
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-slate-900 dark:text-slate-100">Email</label>
                        <input
                          value={formData.email}
                          onChange={(e) => {
                            setFormData({ ...formData, email: e.target.value })
                            if (errors.email) setErrors({ ...errors, email: "" })
                          }}
                          placeholder="contact@company.com"
                          className={`w-full rounded-xl border bg-background dark:bg-slate-900/70 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none ring-blue-400 transition focus:ring-2 ${
                            errors.email ? "border-rose-400" : "border-slate-200 dark:border-blue-300/20"
                          }`}
                        />
                        {errors.email && (
                          <div className="mt-1.5 flex items-center gap-1 text-xs text-rose-500">
                            <AlertTriangle className="h-3 w-3" />
                            {errors.email}
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-900 dark:text-slate-100">Address</label>
                      <textarea
                        value={formData.address}
                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        rows={3}
                        placeholder="Supplier office or warehouse address"
                        className="w-full resize-none rounded-xl border border-slate-200 dark:border-blue-300/20 bg-background dark:bg-slate-900/70 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none ring-blue-400 transition focus:ring-2"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-900 dark:text-slate-100">Tax Type</label>
                      <select
                        value={formData.tax_type}
                        onChange={(e) => setFormData({ ...formData, tax_type: e.target.value as "VAT" | "TOT" | "EXEMPT" | "NONE" })}
                        className="w-full rounded-xl border border-slate-200 dark:border-blue-300/20 bg-background dark:bg-slate-900/70 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 outline-none ring-blue-400 transition focus:ring-2"
                      >
                        <option value="NONE">No Tax</option>
                        <option value="VAT">VAT (15%)</option>
                        <option value="TOT">TOT (2%)</option>
                        <option value="EXEMPT">EXEMPT</option>
                      </select>
                      <p className="mt-1 text-xs text-slate-500">Tax type for purchases from this supplier</p>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-900 dark:text-slate-100">TIN Number</label>
                      <input
                        type="text"
                        value={formData.tin_number}
                        onChange={(e) => setFormData({ ...formData, tin_number: e.target.value })}
                        placeholder="Tax Identification Number"
                        className="w-full rounded-xl border border-slate-200 dark:border-blue-300/20 bg-background dark:bg-slate-900/70 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none ring-blue-400 transition focus:ring-2"
                      />
                      <p className="mt-1 text-xs text-slate-500">TIN for VAT/TOT invoice compliance</p>
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-900 dark:text-slate-100">VAT Registration Number</label>
                      <input
                        type="text"
                        value={formData.vat_registration_number}
                        onChange={(e) => setFormData({ ...formData, vat_registration_number: e.target.value })}
                        placeholder="For VAT-registered suppliers"
                        className="w-full rounded-xl border border-slate-200 dark:border-blue-300/20 bg-background dark:bg-slate-900/70 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none ring-blue-400 transition focus:ring-2"
                      />
                      <p className="mt-1 text-xs text-slate-500">Optional but recommended for VAT suppliers</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-200 dark:border-blue-300/20 px-6 py-4">
                <button
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-slate-200 dark:border-blue-300/25 bg-background dark:bg-slate-900/70 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 transition hover:bg-slate-100 dark:hover:bg-slate-700/60"
                  disabled={isSubmitting}
                >
                  {modalMode === "view" ? "Close" : "Cancel"}
                </button>

                {modalMode !== "view" && (
                  <button
                    onClick={modalMode === "add" ? handleAddSupplier : handleUpdateSupplier}
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-500/85 px-4 py-2 text-sm font-semibold text-white shadow-[0_12px_30px_-16px_rgba(37,99,235,0.85)] hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : modalMode === "add" ? (
                      <Plus className="h-4 w-4" />
                    ) : (
                      <CheckCircle className="h-4 w-4" />
                    )}
                    {modalMode === "add" ? "Create Supplier" : "Save Changes"}
                  </button>
                )}
              </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </ModalPortal>
    </div>
  )
}
