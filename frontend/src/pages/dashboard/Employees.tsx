"use client"

import { useState, useMemo, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import ModalPortal from "@/components/modal-portal"
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  Users,
  UserCheck,
  UserX,
  TrendingUp,
  Mail,
  Phone,
  Calendar,
  Award,
  Activity,
  ToggleLeft,
  ToggleRight,
  Filter,
  Eye,
  EyeOff
} from "lucide-react"

interface Employee {
  id: number
  username: string
  email: string
  role: string
  status: string
  branch_id?: number
  created_by?: number
  updated_by?: number
  created_at: string
  updated_at?: string
}

interface Branch {
  branch_id: number
  name: string
}

interface AddEmployeeModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (employee: Employee) => void
  branches: Branch[]
  isEdit?: boolean
  employeeData?: Employee | null
}

function AddEmployeeModal({ isOpen, onClose, onSave, branches, isEdit = false, employeeData = null }: AddEmployeeModalProps) {
  const handleSave = (employeeData: Omit<Employee, "id">) => {
    // Since we now get the id from the API response, we need to create a full Employee object
    // But for now, let's assume the onSave expects the full Employee
    // This is a temporary fix - ideally we'd update the component to handle the response properly
  }
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    role: "cashier",
    status: "active",
    branch_id: "",
    password: "",
  })

  // Pre-fill form data when editing
  useEffect(() => {
    if (isEdit && employeeData) {
      setFormData({
        username: employeeData.username || "",
        email: employeeData.email,
        role: employeeData.role,
        status: employeeData.status,
        branch_id: employeeData.branch_id?.toString() || "",
        password: "", // Don't pre-fill password
      })
    } else if (!isEdit) {
      setFormData({
        username: "",
        email: "",
        role: "cashier",
        status: "active",
        branch_id: "",
        password: "",
      })
    }
  }, [isEdit, employeeData])


  const [roles, setRoles] = useState([
    "admin", "manager", "cashier", "inventory_staff", "accountant", "procurement"
  ])
  const [newRole, setNewRole] = useState("")
  const [showNewRole, setShowNewRole] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      // Transform form data to match backend API
      const apiData = {
        username: formData.username,
        email: formData.email,
        password_hash: formData.password,
        role: formData.role,
        status: formData.status,
        branch_id: formData.branch_id ? parseInt(formData.branch_id) : null,
      }

      // Make API call to backend
      const token = localStorage.getItem('token')
      const url = isEdit && employeeData ? `http://localhost:5000/api/users/${employeeData.id}` : 'http://localhost:5000/api/users'
      const method = isEdit ? 'PUT' : 'POST'
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(apiData),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to create employee')
      }

      const result = await response.json()

      if (isEdit && employeeData) {
        // For edit, update the existing employee in the list
        const updatedEmployee = {
          ...employeeData,
          username: formData.username,
          email: formData.email,
          role: formData.role,
          status: formData.status,
          branch_id: formData.branch_id ? parseInt(formData.branch_id) : undefined,
        }
        onSave(updatedEmployee)
      } else {
        // For create, use the response data
        const frontendEmployee = {
          id: result.user.users_id,
          username: result.user.username,
          email: result.user.email,
          role: result.user.role,
          status: result.user.status,
          branch_id: result.user.branch_id,
          created_at: result.user.created_at,
          updated_at: result.user.updated_at,
        }
        onSave(frontendEmployee)
      }

      // Reset form
      setFormData({
        username: "",
        email: "",
        role: "cashier",
        status: "active",
        branch_id: "",
        password: "",
      })
      setNewRole("")
      setShowNewRole(false)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }



  const handleAddNewRole = () => {
    if (newRole.trim() && !roles.includes(newRole.trim())) {
      setRoles([...roles, newRole.trim()])
      setFormData({ ...formData, role: newRole.trim() })
      setNewRole("")
      setShowNewRole(false)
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
              className="fixed inset-4 md:inset-8 lg:inset-16 z-[1000000] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden flex flex-col max-w-lg mx-auto shadow-xl"
            >
            {/* Header */}
            <div className="flex items-center justify-between p-8 border-b border-slate-200/50 dark:border-slate-700/50">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{isEdit ? 'Edit Employee' : 'Add New Employee'}</h2>
                <p className="text-slate-600 dark:text-slate-400 mt-1">{isEdit ? 'Update employee information' : 'Create a new team member profile'}</p>
              </div>
              <motion.button
                whileHover={{ scale: 1.1, rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                onClick={onClose}
                className="p-3 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-2xl transition-colors"
              >
                <X size={24} className="text-slate-500" />
              </motion.button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-6">
              {/* Error Message */}
              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl p-4">
                  <p className="text-red-800 dark:text-red-400 text-sm">{error}</p>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                    Username *
                  </label>
                  <input
                    type="text"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    placeholder="Enter username"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    placeholder="employee@company.com"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                    Password *
                  </label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    placeholder={isEdit ? "Leave empty to keep current password" : "Enter password"}
                    required={!isEdit}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                    Role *
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      className="flex-1 px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                      required
                    >
                      <option value="">Select Role</option>
                      {roles.map(role => (
                        <option key={role} value={role}>{role.replace('_', ' ').toUpperCase()}</option>
                      ))}
                    </select>
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setShowNewRole(!showNewRole)}
                      className="px-3 py-3 bg-slate-200 dark:bg-slate-600 hover:bg-slate-300 dark:hover:bg-slate-500 rounded-2xl transition-colors flex items-center justify-center"
                    >
                      <Plus size={16} className="text-slate-600 dark:text-slate-400" />
                    </motion.button>
                  </div>

                  {showNewRole && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="flex gap-2 mt-3"
                    >
                      <input
                        type="text"
                        value={newRole}
                        onChange={(e) => setNewRole(e.target.value)}
                        placeholder="New role name"
                        className="flex-1 px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                      />
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleAddNewRole}
                        disabled={!newRole.trim()}
                        className="px-6 py-3 bg-blue-500 hover:bg-blue-600 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-2xl font-medium transition-colors"
                      >
                        Add
                      </motion.button>
                    </motion.div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                    Branch
                  </label>
                  <select
                    value={formData.branch_id}
                    onChange={(e) => setFormData({ ...formData, branch_id: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                  >
                    <option value="">Unassigned</option>
                    {branches.map((branch) => (
                      <option key={branch.branch_id} value={branch.branch_id.toString()}>
                        {branch.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Status Toggle */}
              <div className="md:col-span-2 pt-4 border-t border-slate-200/50 dark:border-slate-700/50">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Account Status
                    </label>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {formData.status === 'active' ? "User can access the dashboard" : "User access is disabled"}
                    </p>
                  </div>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setFormData({ ...formData, status: formData.status === 'active' ? 'inactive' : 'active' })}
                    className={`relative inline-flex h-8 w-16 items-center rounded-full transition-colors duration-200 ${
                      formData.status === 'active' ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-lg transition-transform duration-200 ${
                        formData.status === 'active' ? 'translate-x-9' : 'translate-x-1'
                      }`}
                    />
                  </motion.button>
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-4 pt-8 border-t border-slate-200 dark:border-slate-700">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onClose}
                  className="px-6 py-3 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors font-medium"
                >
                  Cancel
                </motion.button>
                <motion.button
                  whileHover={{ scale: loading ? 1 : 1.02 }}
                  whileTap={{ scale: loading ? 1 : 0.98 }}
                  type="submit"
                  disabled={loading}
                  className="px-8 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl font-semibold shadow-sm hover:shadow-md transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (isEdit ? "Updating Employee..." : "Creating Employee...") : (isEdit ? "Update Employee" : "Add Employee")}
                </motion.button>
              </div>
            </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </ModalPortal>
  )
}

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedRole, setSelectedRole] = useState("All")
  const [selectedStatus, setSelectedStatus] = useState("All")
  const [selectedBranch, setSelectedBranch] = useState("All")
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid")

  // Fetch users from API
  const fetchEmployees = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('token')
      const response = await fetch('http://localhost:5000/api/users', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      if (!response.ok) {
        throw new Error('Failed to fetch users')
      }

      const data = await response.json()

      // Transform API data to frontend format
      const transformedEmployees = data.map((user: any) => ({
        id: user.users_id,
        username: user.username,
        email: user.email,
        role: user.role,
        status: user.status,
        branch_id: user.branch_id,
        created_at: user.created_at,
        updated_at: user.updated_at,
      }))

      setEmployees(transformedEmployees)
      setError("")
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users')
      console.error('Error fetching users:', err)
    } finally {
      setLoading(false)
    }
  }

  const fetchBranches = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('http://localhost:5000/api/branches', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      if (!response.ok) {
        throw new Error('Failed to fetch branches')
      }

      const result = await response.json()
      const branchList = result?.data || []
      setBranches(branchList)
    } catch (err) {
      console.error('Error fetching branches:', err)
    }
  }

  useEffect(() => {
    fetchEmployees()
    fetchBranches()
  }, [])

  const branchMap = useMemo(() => {
    return branches.reduce((acc, branch) => {
      acc[branch.branch_id] = branch.name
      return acc
    }, {} as Record<number, string>)
  }, [branches])

  const filteredEmployees = useMemo(() => {
    return employees.filter(employee => {
      const matchesSearch = (employee.username || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                           (employee.email || '').toLowerCase().includes(searchTerm.toLowerCase())
      const matchesRole = selectedRole === "All" || employee.role === selectedRole
      const matchesStatus = selectedStatus === "All" ||
                           (selectedStatus === "Active" && employee.status === 'active') ||
                           (selectedStatus === "Inactive" && employee.status === 'inactive')
      const matchesBranch =
        selectedBranch === "All" ||
        (employee.branch_id !== undefined &&
          employee.branch_id !== null &&
          employee.branch_id === Number(selectedBranch))
      return matchesSearch && matchesRole && matchesStatus && matchesBranch
    })
  }, [employees, searchTerm, selectedRole, selectedStatus, selectedBranch])

  const employeeStats = useMemo(() => {
    const totalEmployees = employees.length
    const activeEmployees = employees.filter(e => e.status === 'active').length
    const inactiveEmployees = employees.filter(e => e.status === 'inactive').length

    return { totalEmployees, activeEmployees, inactiveEmployees }
  }, [employees])

  const handleAddEmployee = (newEmployee: Employee) => {
    if (editingEmployee) {
      // Update existing employee
      setEmployees(employees.map(emp => emp.id === newEmployee.id ? newEmployee : emp))
      setEditingEmployee(null)
    } else {
      // Add new employee
      setEmployees([...employees, newEmployee])
    }
  }

  const handleToggleStatus = async (id: number) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`http://localhost:5000/api/users/${id}/toggle-status`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      if (!response.ok) {
        throw new Error('Failed to update user status')
      }

      // Update local state
      setEmployees(employees.map(emp =>
        emp.id === id ? { ...emp, status: emp.status === 'active' ? 'inactive' : 'active' } : emp
      ))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status')
      console.error('Error toggling status:', err)
    }
  }

  const handleDeleteEmployee = async (id: number) => {
    if (!confirm('Are you sure you want to delete this user?')) {
      return
    }

    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`http://localhost:5000/api/users/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      if (!response.ok) {
        throw new Error('Failed to delete user')
      }

      // Update local state
      setEmployees(employees.filter(emp => emp.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete user')
      console.error('Error deleting user:', err)
    }
  }

  const getRoleColor = (role: string) => {
    const colors = {
      "admin": "bg-purple-600",
      "manager": "bg-indigo-600",
      "cashier": "bg-blue-600",
      "inventory_staff": "bg-amber-600",
      "accountant": "bg-emerald-600",
      "procurement": "bg-cyan-600"
    }
    return colors[role as keyof typeof colors] || "bg-slate-500"
  }

  return (
    <div className="employees-page min-h-screen">
      <div className="p-2 md:p-3 space-y-8">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">
              Team Management
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-lg">
              Manage your employees and their access permissions
            </p>
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setIsModalOpen(true)}
            className="sales-cta px-8 py-4 bg-blue-600 text-white rounded-2xl font-semibold shadow-lg hover:shadow-xl hover:bg-blue-700 transition-all duration-300 flex items-center gap-3"
          >
            <Plus size={24} />
            Add Employee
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
              title: "Total Employees",
              value: employeeStats.totalEmployees,
              icon: Users,
              color: "from-blue-500 to-blue-600",
              bgColor: "from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20"
            },
            {
              title: "Active Employees",
              value: employeeStats.activeEmployees,
              icon: UserCheck,
              color: "from-emerald-500 to-emerald-600",
              bgColor: "from-emerald-50 to-emerald-100 dark:from-emerald-900/20 dark:to-emerald-800/20"
            },
            {
              title: "Inactive Employees",
              value: employeeStats.inactiveEmployees,
              icon: UserX,
              color: "from-red-500 to-red-600",
              bgColor: "from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20"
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
                  <Activity size={12} />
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

        {/* Filters and Controls */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-2xl p-6 text-slate-100 shadow-[0_18px_40px_rgba(2,6,23,0.35)] backdrop-blur-xl"
        >
          <div className="flex flex-col lg:flex-row gap-6 items-start lg:items-center justify-between">
            <div className="flex flex-col sm:flex-row gap-4 flex-1">
              {/* Search */}
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-300" size={20} />
                <input
                  type="text"
                  placeholder="Search employees..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-slate-900/70 border border-blue-300/20 rounded-2xl text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                />
              </div>

              {/* Role Filter */}
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="px-4 py-3 bg-slate-900/70 border border-blue-300/20 rounded-2xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
              >
                <option value="All">All Roles</option>
                <option value="admin">Admin</option>
                <option value="manager">Manager</option>
                <option value="cashier">Cashier</option>
                <option value="inventory_staff">Inventory Staff</option>
                <option value="accountant">Accountant</option>
                <option value="procurement">Procurement</option>
              </select>

              {/* Status Filter */}
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="px-4 py-3 bg-slate-900/70 border border-blue-300/20 rounded-2xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
              >
                <option value="All">All Status</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>

              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="px-4 py-3 bg-slate-900/70 border border-blue-300/20 rounded-2xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
              >
                <option value="All">All Branches</option>
                {branches.map((branch) => (
                  <option key={branch.branch_id} value={branch.branch_id}>
                    {branch.name}
                  </option>
                ))}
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
                  <Eye size={16} className="inline mr-2" />
                  Grid
                </button>
                <button
                  onClick={() => setViewMode("table")}
                  className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                    viewMode === "table"
                      ? "bg-blue-500/85 shadow-lg text-white"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  <EyeOff size={16} className="inline mr-2" />
                  Table
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Employees Display */}
        <AnimatePresence mode="wait">
          {viewMode === "grid" ? (
            <motion.div
              key="grid"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            >
              {filteredEmployees.map((employee, index) => (
                <motion.div
                  key={employee.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  whileHover={{ y: -8, scale: 1.02 }}
                  className="bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-2xl p-6 shadow-[0_18px_40px_rgba(2,6,23,0.35)] hover:shadow-[0_22px_46px_rgba(2,6,23,0.42)] transition-all duration-300 text-slate-100"
                >
                  {/* Header with Avatar and Status */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-16 h-16 bg-slate-700 rounded-2xl flex items-center justify-center">
                      <span className="text-white font-bold text-xl">
                        {employee.username ? employee.username.split(' ').map((n: string) => n[0]).join('').toUpperCase() : 'U'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full ${employee.status === 'active' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                      <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                        employee.status === 'active'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
                          : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                      }`}>
                        {employee.status === 'active' ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>

                  {/* Employee Info */}
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-bold text-xl text-slate-100 line-clamp-1">{employee.username}</h3>
                      <p className="text-slate-300 text-sm flex items-center gap-2">
                        <Mail size={14} />
                        {employee.email}
                      </p>
                    </div>

                    {/* Role Badge */}
                    <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${getRoleColor(employee.role)} text-white`}>
                      <Award size={12} className="mr-1" />
                      {employee.role.replace('_', ' ').toUpperCase()}
                    </div>

                    {/* Branch ID */}
                    {employee.branch_id && (
                      <p className="text-xs text-slate-300">
                        Branch: {branchMap[employee.branch_id] || `Branch ${employee.branch_id}`}
                      </p>
                    )}

                    {/* Created Date */}
                    <p className="text-xs text-slate-300 flex items-center gap-2">
                      <Calendar size={12} />
                      Created {new Date(employee.created_at).toLocaleDateString()}
                    </p>

                    {/* Active/Inactive Toggle */}
                    <div className="flex items-center justify-between pt-4 border-t border-blue-300/20">
                      <span className="text-sm font-medium text-slate-200">Dashboard Access</span>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleToggleStatus(employee.id)}
                        className={`relative inline-flex h-8 w-16 items-center rounded-full transition-colors duration-300 ${
                          employee.status === 'active' ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-lg transition-transform duration-300 ${
                            employee.status === 'active' ? 'translate-x-9' : 'translate-x-1'
                          }`}
                        />
                        <span className="absolute inset-0 flex items-center justify-center">
                          {employee.status === 'active' ? (
                            <ToggleRight size={14} className="text-emerald-600" />
                          ) : (
                            <ToggleLeft size={14} className="text-slate-400" />
                          )}
                        </span>
                      </motion.button>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 pt-2">
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => {
                          setEditingEmployee(employee)
                          setIsEditModalOpen(true)
                        }}
                        className="flex-1 py-2 px-4 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-medium transition-colors flex items-center justify-center"
                      >
                        <Edit2 size={16} />
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleDeleteEmployee(employee.id)}
                        className="flex-1 py-2 px-4 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium transition-colors flex items-center justify-center"
                      >
                        <Trash2 size={16} />
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          ) : (
            <motion.div
              key="table"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-2xl overflow-hidden shadow-[0_18px_40px_rgba(2,6,23,0.35)] text-slate-100"
            >
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-800/65">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">User</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">Email</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">Role</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">Branch</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">Status</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">Access</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-100">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEmployees.map((employee, index) => (
                      <motion.tr
                        key={employee.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: index * 0.02 }}
                        className="border-b border-blue-300/15 hover:bg-slate-800/45 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-slate-700 rounded-xl flex items-center justify-center">
                              <span className="text-white font-bold text-sm">
                                {employee.username ? employee.username.split(' ').map((n: string) => n[0]).join('').toUpperCase() : 'U'}
                              </span>
                            </div>
                            <div>
                              <div className="font-medium text-slate-100">{employee.username}</div>
                              <div className="text-sm text-slate-300">ID: {employee.id}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-slate-300">
                            {employee.email}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${getRoleColor(employee.role)} text-white`}>
                            {employee.role.replace('_', ' ').toUpperCase()}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-300">
                          {employee.branch_id ? (branchMap[employee.branch_id] || `Branch ${employee.branch_id}`) : '-'}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold ${
                            employee.status === 'active'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
                              : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                          }`}>
                            <div className={`w-2 h-2 rounded-full ${employee.status === 'active' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                            {employee.status === 'active' ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleToggleStatus(employee.id)}
                            className={`relative inline-flex h-8 w-16 items-center rounded-full transition-colors duration-300 ${
                              employee.status === 'active' ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
                            }`}
                          >
                            <span
                              className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-lg transition-transform duration-300 ${
                                employee.status === 'active' ? 'translate-x-9' : 'translate-x-1'
                              }`}
                            />
                          </motion.button>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => {
                                setEditingEmployee(employee)
                                setIsEditModalOpen(true)
                              }}
                              className="p-2 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400 transition-colors"
                              title="Edit Employee"
                            >
                              <Edit2 size={18} />
                            </motion.button>
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => handleDeleteEmployee(employee.id)}
                              className="p-2 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-xl text-red-600 dark:text-red-400 transition-colors"
                              title="Delete Employee"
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
        {filteredEmployees.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16"
          >
            <div className="w-24 h-24 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-6">
              <Users size={48} className="text-slate-400" />
            </div>
            <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">No employees found</h3>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              {searchTerm || selectedRole !== "All" || selectedStatus !== "All"
                || selectedBranch !== "All"
                ? "Try adjusting your filters or search terms"
                : "Get started by adding your first employee"}
            </p>
            {!searchTerm && selectedRole === "All" && selectedStatus === "All" && selectedBranch === "All" && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsModalOpen(true)}
                className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-semibold transition-colors"
              >
                Add Your First Employee
              </motion.button>
            )}
          </motion.div>
        )}

        <AddEmployeeModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSave={handleAddEmployee}
          branches={branches}
        />

        <AddEmployeeModal
          isOpen={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false)
            setEditingEmployee(null)
          }}
          onSave={handleAddEmployee}
          branches={branches}
          isEdit={true}
          employeeData={editingEmployee}
        />
      </div>
    </div>
  )
}
