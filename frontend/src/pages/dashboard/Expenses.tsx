"use client"

import { useState, useEffect, useMemo } from "react"
import { motion, AnimatePresence } from "framer-motion"
import ModalPortal from "@/components/modal-portal"
import {
  Plus,
  Search,
  Trash2,
  X,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Calendar,
  Receipt,
  Filter,
  PieChart,
  BarChart3,
  Target,
  AlertTriangle,
  CheckCircle,
  Clock,
  CreditCard,
  Edit3,
  MoreVertical
} from "lucide-react"
import { PieChart as RechartsPieChart, Cell, ResponsiveContainer, Pie, Tooltip, Legend } from "recharts"

interface Expense {
  id: number
  description: string
  category: string
  categoryId?: number
  branchId?: number
  amount: number
  date: string
  expenseDate?: string
  note?: string
  employee?: string
}

const categoryColors = [
  "#ef4444", "#f97316", "#eab308", "#22c55e", "#06b6d4",
  "#3b82f6", "#8b5cf6", "#ec4899", "#6366f1", "#14b8a6"
]

const categoryIcons = {
  "Rent": Receipt,
  "Utilities": Target,
  "Salaries": DollarSign,
  "Transport": CheckCircle,
  "Supplies": AlertTriangle,
  "Marketing": TrendingUp,
  "Equipment": BarChart3,
  "Other": PieChart
}

interface AddExpenseModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (expense: Omit<Expense, "id">) => void
}

function AddExpenseModal({ isOpen, onClose, onSave }: AddExpenseModalProps) {
  const [formData, setFormData] = useState({
    description: "",
    amount: 0,
    expenseDate: new Date().toISOString().split("T")[0],
    categoryId: "",
    branchId: "",
  })

  const [categories, setCategories] = useState([
    { id: 1, name: "Rent" },
    { id: 2, name: "Utilities" },
    { id: 3, name: "Salaries" },
    { id: 4, name: "Transport" },
    { id: 5, name: "Supplies" },
    { id: 6, name: "Marketing" },
    { id: 7, name: "Equipment" },
    { id: 8, name: "Other" },
  ])

  const [branches, setBranches] = useState([
    { id: 1, name: "Main Branch" },
    { id: 2, name: "Branch A" },
    { id: 3, name: "Branch B" },
  ])

  const [showNewCategory, setShowNewCategory] = useState(false)
  const [newCategory, setNewCategory] = useState({ name: "", description: "" })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave({
      description: formData.description,
      category: categories.find(c => c.id.toString() === formData.categoryId)?.name || "",
      categoryId: parseInt(formData.categoryId) || undefined,
      branchId: parseInt(formData.branchId) || undefined,
      amount: formData.amount,
      date: formData.expenseDate,
      expenseDate: formData.expenseDate,
      note: formData.description,
      employee: formData.branchId,
    })
    setFormData({
      description: "",
      amount: 0,
      expenseDate: new Date().toISOString().split("T")[0],
      categoryId: "",
      branchId: "",
    })
    onClose()
  }

  const handleAddNewCategory = () => {
    if (newCategory.name.trim()) {
      const newId = Math.max(...categories.map(c => c.id)) + 1
      const newCat = { id: newId, name: newCategory.name.trim() }
      setCategories([...categories, newCat])
      setFormData({ ...formData, categoryId: newId.toString() })
      setNewCategory({ name: "", description: "" })
      setShowNewCategory(false)
    }
  }

  return (
    <ModalPortal>
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[999999] bg-black/50 backdrop-blur-sm"
              onClick={onClose}
            />

            {/* Modal */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed inset-4 md:inset-8 lg:inset-16 z-[1000000] bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-2xl overflow-hidden flex flex-col max-w-lg mx-auto shadow-[0_18px_40px_rgba(2,6,23,0.35)] text-slate-100 backdrop-blur-xl"
            >
            {/* Header */}
            <div className="flex items-center justify-between p-8 border-b border-blue-300/20">
              <div>
                <h2 className="text-2xl font-bold text-slate-100">Add New Expense</h2>
                <p className="text-slate-300 mt-1">Record a business expense</p>
              </div>
              <motion.button
                whileHover={{ scale: 1.1, rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                onClick={onClose}
                className="p-3 hover:bg-slate-700/60 rounded-2xl transition-colors"
              >
                <X size={24} className="text-slate-300" />
              </motion.button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Description */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-slate-100 mb-3">
                    Description *
                  </label>
                  <input
                    type="text"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-900/70 border border-blue-300/20 rounded-2xl text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    placeholder="Enter expense description"
                    required
                  />
                </div>

                {/* Category Dropdown */}
                <div>
                  <label className="block text-sm font-semibold text-slate-100 mb-3">
                    Category *
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={formData.categoryId}
                      onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                      className="flex-1 px-4 py-3 bg-slate-900/70 border border-blue-300/20 rounded-2xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                      required
                    >
                      <option value="">Select Category</option>
                      {categories.map(category => (
                        <option key={category.id} value={category.id}>{category.name}</option>
                      ))}
                    </select>
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setShowNewCategory(!showNewCategory)}
                      className="px-3 py-3 bg-blue-500/20 hover:bg-blue-500/30 rounded-2xl transition-colors flex items-center justify-center"
                      title="Add New Category"
                    >
                      <Plus size={18} className="text-blue-600 dark:text-blue-400" />
                    </motion.button>
                  </div>

                  {/* Add New Category Form */}
                  {showNewCategory && (
                    <motion.div
                      initial={{ opacity: 0, height: 0, marginTop: 0 }}
                      animate={{ opacity: 1, height: "auto", marginTop: 12 }}
                      exit={{ opacity: 0, height: 0, marginTop: 0 }}
                      className="space-y-3 overflow-hidden"
                    >
                      <input
                        type="text"
                        value={newCategory.name}
                        onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                        placeholder="New category name"
                      className="w-full px-4 py-3 bg-slate-900/70 border border-blue-300/20 rounded-2xl text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                      />
                      <input
                        type="text"
                        value={newCategory.description}
                        onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })}
                        placeholder="Category description (optional)"
                        className="w-full px-4 py-3 bg-slate-900/70 border border-blue-300/20 rounded-2xl text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                      />
                      <div className="flex gap-2">
                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={handleAddNewCategory}
                          disabled={!newCategory.name.trim()}
                          className="flex-1 py-2 px-4 bg-blue-500 hover:bg-blue-600 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-xl font-medium transition-colors"
                        >
                          Add Category
                        </motion.button>
                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            setShowNewCategory(false)
                            setNewCategory({ name: "", description: "" })
                          }}
                          className="px-4 py-2 bg-slate-700/70 hover:bg-slate-700 text-slate-200 rounded-xl font-medium transition-colors"
                        >
                          Cancel
                        </motion.button>
                      </div>
                    </motion.div>
                  )}
                </div>

                {/* Branch Dropdown */}
                <div>
                  <label className="block text-sm font-semibold text-slate-100 mb-3">
                    Branch *
                  </label>
                  <select
                    value={formData.branchId}
                    onChange={(e) => setFormData({ ...formData, branchId: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-900/70 border border-blue-300/20 rounded-2xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    required
                  >
                    <option value="">Select Branch</option>
                    {branches.map(branch => (
                      <option key={branch.id} value={branch.id}>{branch.name}</option>
                    ))}
                  </select>
                </div>

                {/* Amount */}
                <div>
                  <label className="block text-sm font-semibold text-slate-100 mb-3">
                    Amount (ETB) *
                  </label>
                  <input
                    type="number"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
                    className="w-full px-4 py-3 bg-slate-900/70 border border-blue-300/20 rounded-2xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    required
                  />
                </div>

                {/* Expense Date */}
                <div>
                  <label className="block text-sm font-semibold text-slate-100 mb-3">
                    Expense Date *
                  </label>
                  <input
                    type="date"
                    value={formData.expenseDate}
                    onChange={(e) => setFormData({ ...formData, expenseDate: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-900/70 border border-blue-300/20 rounded-2xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    required
                  />
                </div>
              </div>
            </form>

            {/* Footer */}
            <div className="flex items-center justify-end gap-4 p-8 border-t border-blue-300/20 bg-slate-900/45">
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onClose}
                className="px-6 py-3 border border-blue-300/25 text-slate-200 rounded-2xl hover:bg-slate-700/60 transition-colors font-medium"
              >
                Cancel
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleSubmit}
                className="px-8 py-3 bg-blue-500/85 text-white rounded-2xl font-semibold shadow-sm hover:bg-blue-500 transition-all duration-300"
              >
                Add Expense
              </motion.button>
            </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </ModalPortal>
  )
}

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [permissionKeys, setPermissionKeys] = useState<string[]>([])

  const canViewExpenses = permissionKeys.includes("page_expenses")
  const canCreateExpenses = permissionKeys.includes("expenses_create")
  const canEditExpenses = permissionKeys.includes("expenses_edit")
  const canDeleteExpenses = permissionKeys.includes("expenses_delete")

  const fetchMyPermissions = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('http://localhost:5000/api/permissions/me', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })
      if (!response.ok) return
      const result = await response.json()
      setPermissionKeys(result?.data?.permissionKeys || [])
    } catch (err) {
      console.error('Error fetching permissions:', err)
    }
  }

  // Fetch expenses from API
  const fetchExpenses = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('token')
      const response = await fetch('http://localhost:5000/api/expenses', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      if (!response.ok) {
        throw new Error('Failed to fetch expenses')
      }

      const data = await response.json()

      // Transform API data to frontend format
      const transformedExpenses = data.map((expense: any) => ({
        id: expense.expense_id,
        category: expense.category,
        amount: expense.amount,
        date: expense.date,
        note: expense.note,
        employee: expense.employee,
      }))

      setExpenses(transformedExpenses)
      setError("")
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load expenses')
      console.error('Error fetching expenses:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchExpenses()
    fetchMyPermissions()
  }, [])

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("All")
  const [selectedDateRange, setSelectedDateRange] = useState("All")
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid")

  const filteredExpenses = useMemo(() => {
    return expenses.filter(expense => {
      const matchesSearch = (expense.note || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
                           (expense.description || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
                           expense.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           (expense.employee && expense.employee.toLowerCase().includes(searchTerm.toLowerCase()))
      const matchesCategory = selectedCategory === "All" || expense.category === selectedCategory

      let matchesDate = true
      if (selectedDateRange !== "All") {
        const expenseDate = new Date(expense.date)
        const today = new Date()
        const daysDiff = Math.floor((today.getTime() - expenseDate.getTime()) / (1000 * 60 * 60 * 24))

        switch (selectedDateRange) {
          case "Today":
            matchesDate = daysDiff === 0
            break
          case "This Week":
            matchesDate = daysDiff <= 7
            break
          case "This Month":
            matchesDate = daysDiff <= 30
            break
          case "Last 3 Months":
            matchesDate = daysDiff <= 90
            break
        }
      }

      return matchesSearch && matchesCategory && matchesDate
    })
  }, [expenses, searchTerm, selectedCategory, selectedDateRange])

  const expenseStats = useMemo(() => {
    const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0)
    const monthlyExpenses = expenses
      .filter(exp => {
        const expDate = new Date(exp.date)
        const now = new Date()
        return expDate.getMonth() === now.getMonth() && expDate.getFullYear() === now.getFullYear()
      })
      .reduce((sum, exp) => sum + exp.amount, 0)

    const categoryBreakdown = expenses.reduce((acc, exp) => {
      acc[exp.category] = (acc[exp.category] || 0) + exp.amount
      return acc
    }, {} as Record<string, number>)

    const topCategory = Object.entries(categoryBreakdown)
      .sort(([,a], [,b]) => b - a)[0]

    return { totalExpenses, monthlyExpenses, categoryBreakdown, topCategory }
  }, [expenses])

  const categoryData = useMemo(() => {
    return Object.entries(expenseStats.categoryBreakdown).map(([name, value], index) => ({
      name,
      value,
      color: categoryColors[index % categoryColors.length]
    }))
  }, [expenseStats.categoryBreakdown])

  const handleAddExpense = async (newExpense: Omit<Expense, "id">) => {
    if (!canCreateExpenses) {
      setError("You don't have permission to create expenses.")
      return
    }
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('http://localhost:5000/api/expenses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(newExpense),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to save expense')
      }

      // Refresh expenses list
      await fetchExpenses()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save expense')
      console.error('Error saving expense:', err)
    }
  }

  const handleDeleteExpense = async (id: number) => {
    if (!canDeleteExpenses) {
      setError("You don't have permission to delete expenses.")
      return
    }
    if (!confirm('Are you sure you want to delete this expense?')) {
      return
    }

    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`http://localhost:5000/api/expenses/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      if (!response.ok) {
        throw new Error('Failed to delete expense')
      }

      // Refresh expenses list
      await fetchExpenses()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete expense')
      console.error('Error deleting expense:', err)
    }
  }

  return (
    <div className="expenses-page min-h-screen">
      <div className="p-2 md:p-3 space-y-8">
        {!canViewExpenses && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-300">
            You do not have permission to view Expenses.
          </div>
        )}
        {canViewExpenses && (
        <>

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">
              Expense Management
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-lg">
              Track, analyze, and optimize business expenses
            </p>
          </div>
          <motion.button
            whileHover={{ scale: 1.05, boxShadow: "0 20px 40px rgba(0,0,0,0.1)" }}
            whileTap={{ scale: 0.95 }}
            disabled={!canCreateExpenses}
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-3 px-8 py-4 bg-blue-500/85 text-white rounded-2xl font-semibold shadow-sm hover:bg-blue-500 transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Plus size={24} />
            Add Expense
          </motion.button>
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
              title: "Total Expenses",
              value: `ETB ${expenseStats.totalExpenses.toLocaleString()}`,
              icon: DollarSign,
              color: "from-red-500 to-red-600",
              bgColor: "from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20"
            },
            {
              title: "This Month",
              value: `ETB ${expenseStats.monthlyExpenses.toLocaleString()}`,
              icon: Calendar,
              color: "from-orange-500 to-orange-600",
              bgColor: "from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20"
            },
            {
              title: "Top Category",
              value: expenseStats.topCategory ? expenseStats.topCategory[0] : "N/A",
              icon: TrendingUp,
              color: "from-amber-500 to-amber-600",
              bgColor: "from-amber-50 to-amber-100 dark:from-amber-900/20 dark:to-amber-800/20"
            },
            {
              title: "Total Records",
              value: expenses.length,
              icon: Receipt,
              color: "from-slate-500 to-slate-600",
              bgColor: "from-slate-50 to-slate-100 dark:from-slate-900/20 dark:to-slate-800/20"
            }
          ].map((stat, index) => (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.1 }}
              whileHover={{ y: -5, scale: 1.02 }}
              className="bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 backdrop-blur-xl border border-blue-400/20 rounded-3xl p-6 text-slate-100 shadow-[0_18px_40px_rgba(2,6,23,0.35)] hover:shadow-[0_22px_46px_rgba(2,6,23,0.42)] transition-all duration-300"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`w-12 h-12 bg-gradient-to-br ${stat.color} rounded-2xl flex items-center justify-center shadow-lg`}>
                  <stat.icon size={24} className="text-white" />
                </div>
                <div className={`flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r ${stat.color} text-white text-xs font-semibold`}>
                  <Clock size={12} />
                  Live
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
          className="grid grid-cols-1 lg:grid-cols-2 gap-8"
        >
          {/* Category Breakdown */}
          <div className="bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 backdrop-blur-xl border border-blue-400/20 rounded-3xl p-6 text-slate-100 shadow-[0_18px_40px_rgba(2,6,23,0.35)]">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-linear-to-br from-purple-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                <PieChart size={20} className="text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100">Expense Categories</h3>
                <p className="text-sm text-slate-300">Spending breakdown by category</p>
              </div>
            </div>
            <div className="relative">
              <ResponsiveContainer width="100%" height={280}>
                <RechartsPieChart>
                  <defs>
                    {categoryData.map((entry, index) => (
                      <linearGradient key={`gradient-${index}`} id={`pieGradient${index}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={entry.color} stopOpacity={0.8} />
                        <stop offset="100%" stopColor={entry.color} stopOpacity={0.4} />
                      </linearGradient>
                    ))}
                  </defs>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={90}
                    paddingAngle={3}
                    dataKey="value"
                    stroke="rgba(255,255,255,0.2)"
                    strokeWidth={2}
                  >
                    {categoryData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={`url(#pieGradient${index})`}
                        style={{
                          filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.1))',
                          transition: 'all 0.3s ease'
                        }}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number, name: string) => [
                      <span key="value" className="font-bold text-slate-900 dark:text-white">
                        ETB {value.toLocaleString()}
                      </span>,
                      <span key="label" className="text-slate-600 dark:text-slate-400 capitalize">
                        {name}
                      </span>
                    ]}
                    contentStyle={{
                      background: 'linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.9) 100%)',
                      backdropFilter: 'blur(20px)',
                      border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: '20px',
                      boxShadow: '0 25px 50px rgba(0,0,0,0.15), inset 0 1px 0 rgba(255,255,255,0.1)',
                      padding: '16px 20px',
                      fontSize: '14px',
                    }}
                    labelStyle={{
                      color: '#374151',
                      fontWeight: 600,
                      fontSize: '13px',
                      marginBottom: '8px'
                    }}
                  />
                </RechartsPieChart>
              </ResponsiveContainer>

              {/* Center Label */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center">
                  <div className="text-2xl font-bold text-slate-900 dark:text-white">
                    {categoryData.length}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Categories
                  </div>
                </div>
              </div>
            </div>

            {/* Custom Legend */}
            <div className="grid grid-cols-2 gap-3 mt-6">
              {categoryData.slice(0, 6).map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-3">
                  <div className="w-3 h-3 bg-slate-400 dark:bg-slate-500 rounded-full shadow-sm" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {entry.name}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      {((entry.value / categoryData.reduce((sum, item) => sum + item.value, 0)) * 100).toFixed(1)}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Expenses Summary */}
          <div className="bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 backdrop-blur-xl border border-blue-400/20 rounded-3xl p-6 text-slate-100 shadow-[0_18px_40px_rgba(2,6,23,0.35)]">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-2xl flex items-center justify-center">
                <BarChart3 size={20} className="text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100">Recent Activity</h3>
                <p className="text-sm text-slate-300">Latest expense entries</p>
              </div>
            </div>
            <div className="space-y-4">
              {expenses.slice(0, 5).map((expense, index) => {
                const IconComponent = categoryIcons[expense.category as keyof typeof categoryIcons] || PieChart
                return (
                  <div key={expense.id} className="flex items-center gap-4 p-3 bg-slate-800/45 rounded-2xl border border-blue-300/15">
                    <div className="w-10 h-10 bg-slate-700 rounded-xl flex items-center justify-center">
                      <IconComponent size={18} className="text-slate-300" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-slate-100">{expense.category}</span>
                        <span className="font-bold text-slate-100">ETB {expense.amount.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm text-slate-300">
                        <span>{expense.note}</span>
                        <span>{new Date(expense.date).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </motion.div>

        {/* Filters and Controls */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 backdrop-blur-xl border border-blue-400/20 rounded-3xl p-6 text-slate-100 shadow-[0_18px_40px_rgba(2,6,23,0.35)]"
        >
          <div className="flex flex-col lg:flex-row gap-6 items-start lg:items-center justify-between">
            <div className="flex flex-col sm:flex-row gap-4 flex-1">
              {/* Search */}
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-300" size={20} />
                <input
                  type="text"
                  placeholder="Search expenses..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-slate-900/70 border border-blue-300/20 rounded-2xl text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                />
              </div>

              {/* Category Filter */}
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-4 py-3 bg-slate-900/70 border border-blue-300/20 rounded-2xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
              >
                <option value="All">All Categories</option>
                {Object.keys(expenseStats.categoryBreakdown).map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>

              {/* Date Range Filter */}
              <select
                value={selectedDateRange}
                onChange={(e) => setSelectedDateRange(e.target.value)}
                className="px-4 py-3 bg-slate-900/70 border border-blue-300/20 rounded-2xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
              >
                <option value="All">All Time</option>
                <option value="Today">Today</option>
                <option value="This Week">This Week</option>
                <option value="This Month">This Month</option>
                <option value="Last 3 Months">Last 3 Months</option>
              </select>
            </div>

            <div className="flex items-center gap-3">
              {/* View Toggle */}
              <div className="flex bg-slate-800/70 rounded-2xl p-1 border border-blue-300/20">
                <button
                  onClick={() => setViewMode("grid")}
                  className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                    viewMode === "grid"
                      ? "bg-blue-500/85 shadow-lg text-white"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  <CheckCircle size={16} className="inline mr-2" />
                  Cards
                </button>
                <button
                  onClick={() => setViewMode("table")}
                  className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                    viewMode === "table"
                      ? "bg-blue-500/85 shadow-lg text-white"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  <BarChart3 size={16} className="inline mr-2" />
                  Table
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Expenses Display */}
        <AnimatePresence mode="wait">
          {viewMode === "grid" ? (
            <motion.div
              key="grid"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            >
              {filteredExpenses.map((expense, index) => {
                const IconComponent = categoryIcons[expense.category as keyof typeof categoryIcons] || PieChart
                const categoryColor = categoryColors[Object.keys(categoryIcons).indexOf(expense.category) % categoryColors.length]

                return (
                  <motion.div
                    key={expense.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    whileHover={{ y: -8, scale: 1.02 }}
                    className="bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 backdrop-blur-xl border border-blue-400/20 rounded-3xl p-6 shadow-[0_18px_40px_rgba(2,6,23,0.35)] hover:shadow-[0_22px_46px_rgba(2,6,23,0.42)] transition-all duration-300 text-slate-100"
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-12 h-12 bg-slate-700 rounded-2xl flex items-center justify-center shadow-lg">
                        <IconComponent size={24} className="text-slate-300" />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-3 py-1 bg-blue-500/20 text-blue-100 rounded-full text-xs font-semibold">
                          {expense.category}
                        </span>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="space-y-4">
                      <div>
                        <h3 className="font-bold text-xl text-slate-100 line-clamp-2">
                          ETB {expense.amount.toLocaleString()}
                        </h3>
                        <p className="text-slate-300 text-sm mt-1">
                          {expense.note || "No description"}
                        </p>
                      </div>

                      {/* Details */}
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm text-slate-300">
                          <Calendar size={14} />
                          <span>{new Date(expense.date).toLocaleDateString()}</span>
                        </div>
                        {expense.employee && (
                          <div className="flex items-center gap-2 text-sm text-slate-300">
                            <CheckCircle size={14} />
                            <span>{expense.employee}</span>
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex gap-2 pt-2">
                        <motion.button
                          whileHover={{ scale: 1.05, backgroundColor: 'rgb(148 163 184)' }}
                          whileTap={{ scale: 0.95 }}
                          disabled={!canEditExpenses}
                          onClick={() => {/* Edit functionality */}}
                          className="flex-1 py-2 px-4 bg-slate-700/70 hover:bg-slate-700 text-slate-200 rounded-xl font-medium transition-colors flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Edit3 size={16} />
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.05, backgroundColor: 'rgb(148 163 184)' }}
                          whileTap={{ scale: 0.95 }}
                          disabled={!canDeleteExpenses}
                          onClick={() => handleDeleteExpense(expense.id)}
                          className="flex-1 py-2 px-4 bg-slate-700/70 hover:bg-slate-700 text-slate-200 rounded-xl font-medium transition-colors flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Trash2 size={16} />
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </motion.div>
          ) : (
            <motion.div
              key="table"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 backdrop-blur-xl border border-blue-400/20 rounded-3xl overflow-hidden shadow-[0_18px_40px_rgba(2,6,23,0.35)] text-slate-100"
            >
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-800/65">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">Date</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">Category</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">Description</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">Employee</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">Amount</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredExpenses.map((expense, index) => (
                      <motion.tr
                        key={expense.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: index * 0.02 }}
                        className="border-b border-blue-300/15 hover:bg-slate-800/45 transition-colors"
                      >
                        <td className="px-6 py-4 text-sm text-slate-300">
                          {new Date(expense.date).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-100">
                            {expense.category}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-300">
                          {expense.note}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-300">
                          {expense.employee || "N/A"}
                        </td>
                        <td className="px-6 py-4 text-sm font-semibold text-slate-100">
                          ETB {expense.amount.toLocaleString()}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <motion.button
                              whileHover={{ scale: 1.1, backgroundColor: 'rgb(241 245 249)' }}
                              whileTap={{ scale: 0.95 }}
                              disabled={!canEditExpenses}
                              onClick={() => {/* Edit functionality */}}
                              className="p-2 hover:bg-slate-700/60 rounded-xl text-slate-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                              title="Edit Expense"
                            >
                              <Edit3 size={18} />
                            </motion.button>
                            <motion.button
                              whileHover={{ scale: 1.1, backgroundColor: 'rgb(241 245 249)' }}
                              whileTap={{ scale: 0.95 }}
                              disabled={!canDeleteExpenses}
                              onClick={() => handleDeleteExpense(expense.id)}
                              className="p-2 hover:bg-slate-700/60 rounded-xl text-slate-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                              title="Delete Expense"
                            >
                              <Trash2 size={18} />
                            </motion.button>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Empty State */}
        {filteredExpenses.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16"
          >
            <div className="w-24 h-24 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-6">
              <Receipt size={48} className="text-slate-400" />
            </div>
            <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">No expenses found</h3>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              {searchTerm || selectedCategory !== "All" || selectedDateRange !== "All"
                ? "Try adjusting your filters or search terms"
                : "Get started by adding your first expense"}
            </p>
            {!searchTerm && selectedCategory === "All" && selectedDateRange === "All" && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                disabled={!canCreateExpenses}
                onClick={() => setIsModalOpen(true)}
                className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Add Your First Expense
              </motion.button>
            )}
          </motion.div>
        )}

        <AddExpenseModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSave={handleAddExpense}
        />
        </>
        )}
      </div>
    </div>
  )
}
