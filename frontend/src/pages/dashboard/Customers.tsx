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
  CreditCard,
  Edit2,
  Filter,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  Star,
  Trash2,
  User,
  X,
  AlertTriangle,
  DollarSign,
} from "lucide-react"
import { toast } from "sonner"

interface Customer {
  customer_id: number
  name: string
  type: "individual" | "company" | "government" | "vip"
  phone: string
  email: string
  address: string
  tin_number: string
  is_vip: boolean
  notes: string
  created_by: number
  updated_by: number | null
  created_at: string
  updated_at: string | null
  sales_history?: Sale[]
  total_purchases?: number
}

interface Sale {
  sale_id: number
  total_amount: number
  payment_method: string
  sale_date: string
  user_name: string
}

interface CustomerStats {
  total: number
  vip: number
  individual: number
  company: number
  government: number
  withTin: number
  addedLast30Days: number
  totalRevenue: number
}

type ModalMode = "add" | "edit" | "view"
type CustomerFilter = "all" | "vip" | "individual" | "company" | "government" | "withTin"
type CustomerSort = "newest" | "alphabetical" | "purchases" | "updated"

const filterOptions: { id: CustomerFilter; label: string }[] = [
  { id: "all", label: "All customers" },
  { id: "vip", label: "VIP customers" },
  { id: "individual", label: "Individual" },
  { id: "company", label: "Company" },
  { id: "government", label: "Government" },
  { id: "withTin", label: "With TIN" },
]

const customerTypeLabels: Record<string, string> = {
  individual: "Individual",
  company: "Company",
  government: "Government",
  vip: "VIP",
}

const customerTypeColors: Record<string, string> = {
  individual: "bg-blue-100 text-blue-800",
  company: "bg-purple-100 text-purple-800",
  government: "bg-gray-100 text-gray-800",
  vip: "bg-amber-100 text-amber-800",
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
})

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "ETB",
})

function parseDate(value: string | null): Date {
  if (!value) return new Date(0)
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? new Date(0) : date
}

const API_BASE_URL = "http://localhost:5000/api"

const authHeaders = () => {
  const token = localStorage.getItem("token")
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [activeFilter, setActiveFilter] = useState<CustomerFilter>("all")
  const [sortBy, setSortBy] = useState<CustomerSort>("newest")
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [showModal, setShowModal] = useState(false)
  const [modalMode, setModalMode] = useState<ModalMode>("add")
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    type: "individual" as "individual" | "company" | "government" | "vip",
    phone: "",
    email: "",
    address: "",
    tin_number: "",
    is_vip: false,
    notes: "",
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    loadCustomers()
  }, [searchTerm])

  const stats: CustomerStats = useMemo(() => {
    const now = new Date()
    const last30Days = new Date(now)
    last30Days.setDate(now.getDate() - 30)

    const vip = customers.filter((c) => c.is_vip).length
    const individual = customers.filter((c) => c.type === "individual").length
    const company = customers.filter((c) => c.type === "company").length
    const government = customers.filter((c) => c.type === "government").length
    const withTin = customers.filter((c) => c.tin_number && c.tin_number.trim() !== "").length
    const addedLast30Days = customers.filter(
      (c) => parseDate(c.created_at) >= last30Days
    ).length

    return {
      total: customers.length,
      vip,
      individual,
      company,
      government,
      withTin,
      addedLast30Days,
      totalRevenue: 0,
    }
  }, [customers])

  const filteredCustomers = useMemo(() => {
    let result = [...customers]

    // Apply filter
    if (activeFilter !== "all") {
      if (activeFilter === "vip") {
        result = result.filter((c) => c.is_vip)
      } else if (activeFilter === "withTin") {
        result = result.filter((c) => c.tin_number && c.tin_number.trim() !== "")
      } else {
        result = result.filter((c) => c.type === activeFilter)
      }
    }

    // Apply search
    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(term) ||
          c.phone?.toLowerCase().includes(term) ||
          c.email?.toLowerCase().includes(term) ||
          c.tin_number?.toLowerCase().includes(term)
      )
    }

    // Apply sorting
    switch (sortBy) {
      case "alphabetical":
        result.sort((a, b) => a.name.localeCompare(b.name))
        break
      case "purchases":
        result.sort((a, b) => (b.total_purchases || 0) - (a.total_purchases || 0))
        break
      case "updated":
        result.sort((a, b) => parseDate(b.updated_at).getTime() - parseDate(a.updated_at).getTime())
        break
      case "newest":
      default:
        result.sort((a, b) => parseDate(b.created_at).getTime() - parseDate(a.created_at).getTime())
    }

    return result
  }, [customers, activeFilter, searchTerm, sortBy])

  const loadCustomers = async () => {
    try {
      setIsLoading(true)
      const response = await axios.get(`${API_BASE_URL}/customers`, {
        headers: authHeaders(),
        params: { search: searchTerm },
      })
      setCustomers(response.data.customers || [])
    } catch (error) {
      console.error("Error loading customers:", error)
      toast.error("Failed to load customers")
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validation
    const newErrors: Record<string, string> = {}
    if (!formData.name.trim()) {
      newErrors.name = "Name is required"
    }
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Invalid email format"
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    try {
      setIsSubmitting(true)
      setErrors({})

      if (modalMode === "add") {
        await axios.post(`${API_BASE_URL}/customers`, formData, { headers: authHeaders() })
        toast.success("Customer added successfully")
      } else if (modalMode === "edit" && selectedCustomer) {
        await axios.put(`${API_BASE_URL}/customers/${selectedCustomer.customer_id}`, formData, {
          headers: authHeaders(),
        })
        toast.success("Customer updated successfully")
      }

      setShowModal(false)
      loadCustomers()
      resetForm()
    } catch (error) {
      console.error("Error saving customer:", error)
      toast.error(`Failed to ${modalMode} customer`)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (customer: Customer) => {
    if (!confirm(`Are you sure you want to delete ${customer.name}?`)) return

    try {
      await axios.delete(`${API_BASE_URL}/customers/${customer.customer_id}`, { headers: authHeaders() })
      toast.success("Customer deleted successfully")
      loadCustomers()
    } catch (error) {
      console.error("Error deleting customer:", error)
      toast.error("Failed to delete customer")
    }
  }

  const openAddModal = () => {
    resetForm()
    setModalMode("add")
    setShowModal(true)
  }

  const openEditModal = async (customer: Customer) => {
    setSelectedCustomer(customer)
    setFormData({
      name: customer.name,
      type: customer.type,
      phone: customer.phone || "",
      email: customer.email || "",
      address: customer.address || "",
      tin_number: customer.tin_number || "",
      is_vip: customer.is_vip,
      notes: customer.notes || "",
    })
    setModalMode("edit")
    setShowModal(true)
  }

  const openViewModal = async (customer: Customer) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/customers/${customer.customer_id}`, {
        headers: authHeaders(),
      })
      setSelectedCustomer(response.data)
      setModalMode("view")
      setShowModal(true)
    } catch (error) {
      console.error("Error loading customer details:", error)
      toast.error("Failed to load customer details")
    }
  }

  const resetForm = () => {
    setFormData({
      name: "",
      type: "individual",
      phone: "",
      email: "",
      address: "",
      tin_number: "",
      is_vip: false,
      notes: "",
    })
    setErrors({})
    setSelectedCustomer(null)
  }

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }))
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }))
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Customers</h1>
            <p className="text-sm text-gray-600">Manage your customer database</p>
          </div>
          <button
            onClick={openAddModal}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Customer
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-6">
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500">Total Customers</p>
            <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500">VIP Customers</p>
            <p className="text-2xl font-bold text-amber-600">{stats.vip}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500">Companies</p>
            <p className="text-2xl font-bold text-purple-600">{stats.company}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500">Government</p>
            <p className="text-2xl font-bold text-gray-600">{stats.government}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500">With TIN</p>
            <p className="text-2xl font-bold text-green-600">{stats.withTin}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500">Added (30d)</p>
            <p className="text-2xl font-bold text-blue-600">{stats.addedLast30Days}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-6">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name, phone, email, or TIN..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Filter Buttons */}
            <div className="flex flex-wrap gap-2">
              {filterOptions.map((filter) => (
                <button
                  key={filter.id}
                  onClick={() => setActiveFilter(filter.id)}
                  className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                    activeFilter === filter.id
                      ? "bg-blue-100 text-blue-700"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            {/* Sort */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as CustomerSort)}
              className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="newest">Newest First</option>
              <option value="alphabetical">Alphabetical</option>
              <option value="purchases">Most Purchases</option>
              <option value="updated">Recently Updated</option>
            </select>
          </div>
        </div>

        {/* Customer List */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-gray-500">
              <User className="w-12 h-12 mb-2" />
              <p>No customers found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Customer</th>
                    <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Type</th>
                    <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Contact</th>
                    <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">TIN</th>
                    <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Total Purchases</th>
                    <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Added</th>
                    <th className="text-right px-4 py-3 text-sm font-medium text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredCustomers.map((customer) => (
                    <tr key={customer.customer_id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                            {customer.is_vip ? (
                              <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                            ) : (
                              <User className="w-5 h-5 text-blue-600" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{customer.name}</p>
                            <p className="text-sm text-gray-500">
                              {dateFormatter.format(parseDate(customer.created_at))}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            customerTypeColors[customer.type]
                          }`}
                        >
                          {customerTypeLabels[customer.type]}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm">
                          {customer.phone && (
                            <p className="flex items-center gap-1 text-gray-600">
                              <Phone className="w-3 h-3" />
                              {customer.phone}
                            </p>
                          )}
                          {customer.email && (
                            <p className="flex items-center gap-1 text-gray-600">
                              <Mail className="w-3 h-3" />
                              {customer.email}
                            </p>
                          )}
                          {!customer.phone && !customer.email && (
                            <p className="text-gray-400">No contact info</p>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {customer.tin_number ? (
                          <span className="text-sm font-mono text-gray-600">{customer.tin_number}</span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-gray-900">
                          {customer.total_purchases
                            ? currencyFormatter.format(customer.total_purchases)
                            : "-"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {dateFormatter.format(parseDate(customer.created_at))}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openViewModal(customer)}
                            className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                            title="View"
                          >
                            <ArrowUpRight className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openEditModal(customer)}
                            className="p-1.5 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg"
                            title="Edit"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(customer)}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      <ModalPortal>
        <AnimatePresence>
          {showModal && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[999999] bg-black/50"
                onClick={() => setShowModal(false)}
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="fixed inset-0 z-[1000000] flex items-center justify-center p-4"
              >
              <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                {/* Modal Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-100">
                  <h2 className="text-xl font-semibold text-gray-900">
                    {modalMode === "add"
                      ? "Add New Customer"
                      : modalMode === "edit"
                      ? "Edit Customer"
                      : "Customer Details"}
                  </h2>
                  <button
                    onClick={() => setShowModal(false)}
                    className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Modal Content */}
                {modalMode === "view" && selectedCustomer ? (
                  <div className="p-6 space-y-6">
                    {/* Customer Info */}
                    <div className="flex items-start gap-4">
                      <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center">
                        {selectedCustomer.is_vip ? (
                          <Star className="w-8 h-8 text-amber-500 fill-amber-500" />
                        ) : (
                          <User className="w-8 h-8 text-blue-600" />
                        )}
                      </div>
                      <div>
                        <h3 className="text-xl font-semibold text-gray-900">{selectedCustomer.name}</h3>
                        <span
                          className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium mt-1 ${
                            customerTypeColors[selectedCustomer.type]
                          }`}
                        >
                          {customerTypeLabels[selectedCustomer.type]}
                        </span>
                        {selectedCustomer.is_vip && (
                          <span className="inline-flex items-center gap-1 ml-2 px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                            <Star className="w-3 h-3 fill-amber-500" />
                            VIP
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Contact Info */}
                    <div className="grid grid-cols-2 gap-4">
                      {selectedCustomer.phone && (
                        <div className="p-4 bg-gray-50 rounded-lg">
                          <p className="text-sm text-gray-500 mb-1">Phone</p>
                          <p className="font-medium text-gray-900 flex items-center gap-2">
                            <Phone className="w-4 h-4 text-gray-400" />
                            {selectedCustomer.phone}
                          </p>
                        </div>
                      )}
                      {selectedCustomer.email && (
                        <div className="p-4 bg-gray-50 rounded-lg">
                          <p className="text-sm text-gray-500 mb-1">Email</p>
                          <p className="font-medium text-gray-900 flex items-center gap-2">
                            <Mail className="w-4 h-4 text-gray-400" />
                            {selectedCustomer.email}
                          </p>
                        </div>
                      )}
                      {selectedCustomer.address && (
                        <div className="p-4 bg-gray-50 rounded-lg col-span-2">
                          <p className="text-sm text-gray-500 mb-1">Address</p>
                          <p className="font-medium text-gray-900 flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-gray-400" />
                            {selectedCustomer.address}
                          </p>
                        </div>
                      )}
                      {selectedCustomer.tin_number && (
                        <div className="p-4 bg-gray-50 rounded-lg">
                          <p className="text-sm text-gray-500 mb-1">TIN Number</p>
                          <p className="font-medium text-gray-900 flex items-center gap-2">
                            <CreditCard className="w-4 h-4 text-gray-400" />
                            {selectedCustomer.tin_number}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Purchase Stats */}
                    <div className="p-4 bg-blue-50 rounded-lg">
                      <p className="text-sm text-blue-600 mb-1">Total Purchases</p>
                      <p className="text-2xl font-bold text-blue-900 flex items-center gap-2">
                        <DollarSign className="w-6 h-6" />
                        {selectedCustomer.total_purchases
                          ? currencyFormatter.format(selectedCustomer.total_purchases)
                          : currencyFormatter.format(0)}
                      </p>
                    </div>

                    {/* Notes */}
                    {selectedCustomer.notes && (
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-500 mb-1">Notes</p>
                        <p className="text-gray-900">{selectedCustomer.notes}</p>
                      </div>
                    )}

                    {/* Sales History */}
                    {selectedCustomer.sales_history && selectedCustomer.sales_history.length > 0 && (
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-3">Recent Sales</h4>
                        <div className="space-y-2">
                          {selectedCustomer.sales_history.slice(0, 5).map((sale) => (
                            <div
                              key={sale.sale_id}
                              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                            >
                              <div>
                                <p className="font-medium text-gray-900">
                                  Sale #{sale.sale_id}
                                </p>
                                <p className="text-sm text-gray-500">
                                  {dateFormatter.format(parseDate(sale.sale_date))} • {sale.user_name}
                                </p>
                              </div>
                              <p className="font-semibold text-gray-900">
                                {currencyFormatter.format(sale.total_amount)}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-3 pt-4 border-t border-gray-100">
                      <button
                        onClick={() => openEditModal(selectedCustomer)}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                        Edit Customer
                      </button>
                      <button
                        onClick={() => setShowModal(false)}
                        className="px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {/* Name */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Customer Name *
                      </label>
                      <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                          errors.name ? "border-red-500" : "border-gray-200"
                        }`}
                        placeholder="Enter customer name"
                      />
                      {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
                    </div>

                    {/* Type */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                      <select
                        name="type"
                        value={formData.type}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="individual">Individual</option>
                        <option value="company">Company</option>
                        <option value="government">Government</option>
                        <option value="vip">VIP</option>
                      </select>
                    </div>

                    {/* VIP Toggle */}
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        name="is_vip"
                        id="is_vip"
                        checked={formData.is_vip}
                        onChange={handleInputChange}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <label htmlFor="is_vip" className="text-sm font-medium text-gray-700">
                        Mark as VIP customer
                      </label>
                    </div>

                    {/* Contact Info */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                        <input
                          type="tel"
                          name="phone"
                          value={formData.phone}
                          onChange={handleInputChange}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="+251..."
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                        <input
                          type="email"
                          name="email"
                          value={formData.email}
                          onChange={handleInputChange}
                          className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                            errors.email ? "border-red-500" : "border-gray-200"
                          }`}
                          placeholder="customer@example.com"
                        />
                        {errors.email && (
                          <p className="text-red-500 text-sm mt-1">{errors.email}</p>
                        )}
                      </div>
                    </div>

                    {/* TIN Number */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        TIN Number (Tax ID)
                      </label>
                      <input
                        type="text"
                        name="tin_number"
                        value={formData.tin_number}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Tax Identification Number"
                      />
                    </div>

                    {/* Address */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                      <textarea
                        name="address"
                        value={formData.address}
                        onChange={handleInputChange}
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter address"
                      />
                    </div>

                    {/* Notes */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                      <textarea
                        name="notes"
                        value={formData.notes}
                        onChange={handleInputChange}
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Additional notes..."
                      />
                    </div>

                    {/* Submit Buttons */}
                    <div className="flex gap-3 pt-4">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="w-4 h-4" />
                            {modalMode === "add" ? "Add Customer" : "Save Changes"}
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowModal(false)}
                        className="px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </ModalPortal>
    </div>
  )
}
