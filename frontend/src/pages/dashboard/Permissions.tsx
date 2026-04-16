"use client"

import { useState, useEffect } from "react"
import type { ElementType } from "react"
import { motion } from "framer-motion"
import { Check, Eye, Plus, SquarePen, Trash2 } from "lucide-react"

interface Employee {
  users_id: number
  username: string
  email: string
  role: string
  branch_id?: number | null
  permissionIds?: number[]
}

interface PermissionItem {
  permission_id: number
  permission_key: string
  name: string
  module: string
  action: string
  route?: string | null
}

interface PermissionGroup {
  module: string
  pagePermission?: PermissionItem
  actionPermissions: PermissionItem[]
}

const ACTION_META: Record<string, { label: string; icon: ElementType }> = {
  view: { label: "View", icon: Eye },
  create: { label: "Create", icon: Plus },
  edit: { label: "Edit", icon: SquarePen },
  delete: { label: "Delete", icon: Trash2 },
}

const ACTION_ORDER = ["view", "create", "edit", "delete"]

const MODULE_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  reports: "Reports",
  accountant: "Purchase Requests",
  procurement: "Purchase Workflow",
  sales: "Sales",
  products: "Products",
  suppliers: "Suppliers",
  inventory: "Inventory",
  expenses: "Expenses",
  employees: "Employees",
  branches: "Branches",
  permissions: "Permissions",
  notifications: "Notifications",
  ideas: "Ideas & Plans",
  settings: "Settings",
  audit_logs: "Audit Logs",
  login_history: "Login History",
}

export default function PermissionsPage() {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [allEmployees, setAllEmployees] = useState<Employee[]>([])
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null)
  const [selectedPermissions, setSelectedPermissions] = useState(new Set<number>())
  const [selectedBranchName, setSelectedBranchName] = useState("All Branches")
  const [saving, setSaving] = useState(false)
  const [pageMessage, setPageMessage] = useState("")
  const [permissionsCatalog, setPermissionsCatalog] = useState<PermissionItem[]>([])

  const groupedPermissions: PermissionGroup[] = permissionsCatalog.reduce<PermissionGroup[]>((groups, permission) => {
    const existing = groups.find((group) => group.module === permission.module)
    if (!existing) {
      groups.push({
        module: permission.module,
        pagePermission: permission.permission_key.startsWith("page_") ? permission : undefined,
        actionPermissions: permission.permission_key.startsWith("page_") ? [] : [permission],
      })
      return groups
    }

    if (permission.permission_key.startsWith("page_")) {
      existing.pagePermission = permission
    } else {
      existing.actionPermissions.push(permission)
    }
    return groups
  }, [])
    .map((group) => ({
      ...group,
      actionPermissions: [...group.actionPermissions].sort(
        (a, b) => ACTION_ORDER.indexOf(a.action) - ACTION_ORDER.indexOf(b.action),
      ),
    }))
    .sort((a, b) => a.module.localeCompare(b.module))

  const loadPermissionsForUser = async (userId: number) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`http://localhost:5000/api/permissions/user/${userId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        setSelectedPermissions(new Set<number>())
        return
      }

      const result = await response.json()
      const permissionIds = result?.data?.permissionIds || []
      setSelectedPermissions(new Set<number>(permissionIds))
    } catch (error) {
      console.error('Failed to load permissions:', error)
      setSelectedPermissions(new Set<number>())
    }
  }

  const applyBranchFilter = (users: Employee[]) => {
    const selectedBranchIdRaw = localStorage.getItem("bizhub-selected-branch-id")
    const selectedBranchId = selectedBranchIdRaw ? Number(selectedBranchIdRaw) : null
    const selectedBranch = localStorage.getItem("bizhub-selected-branch-name")
    setSelectedBranchName(selectedBranch || "All Branches")

    if (!selectedBranchId) {
      setEmployees(users)
      setSelectedEmployee(users[0] || null)
      if (users[0]) {
        loadPermissionsForUser(users[0].users_id)
      } else {
        setSelectedPermissions(new Set<number>())
      }
      return
    }

    const filtered = users.filter((user) => user.branch_id === selectedBranchId)
    setEmployees(filtered)
    setSelectedEmployee(filtered[0] || null)
    if (filtered[0]) {
      loadPermissionsForUser(filtered[0].users_id)
    } else {
      setSelectedPermissions(new Set<number>())
    }
  }

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const token = localStorage.getItem('token')
        const response = await fetch('http://localhost:5000/api/users', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        })
        if (response.ok) {
          const data = await response.json()
          const employeesWithPermissions = data.map((user: any) => ({
            users_id: user.users_id,
            username: user.username,
            email: user.email,
            role: user.role,
            branch_id: user.branch_id ?? null,
            permissionIds: [], // Default empty, can be loaded from DB later
          }))
          setAllEmployees(employeesWithPermissions)
          applyBranchFilter(employeesWithPermissions)
        }
      } catch (error) {
        console.error('Failed to fetch employees:', error)
      }
    }
    fetchEmployees()
  }, [])

  useEffect(() => {
    const fetchCatalog = async () => {
      try {
        const token = localStorage.getItem('token')
        const response = await fetch('http://localhost:5000/api/permissions/catalog', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        })
        if (!response.ok) return
        const result = await response.json()
        setPermissionsCatalog(result?.data || [])
      } catch (error) {
        console.error('Failed to load permission catalog:', error)
      }
    }
    fetchCatalog()
  }, [])

  useEffect(() => {
    const handleBranchChange = () => {
      applyBranchFilter(allEmployees)
    }
    window.addEventListener("bizhub-branch-changed", handleBranchChange)
    return () => window.removeEventListener("bizhub-branch-changed", handleBranchChange)
  }, [allEmployees])

  const getPermissionById = (permissionId: number) => permissionsCatalog.find((permission) => permission.permission_id === permissionId)

  const handlePermissionToggle = (permissionId: number) => {
    const currentPermission = getPermissionById(permissionId)
    if (!currentPermission) return

    const newPermissions = new Set(selectedPermissions)
    const isSelected = newPermissions.has(permissionId)

    if (isSelected) {
      newPermissions.delete(permissionId)

      // If page access is removed, clear its action permissions too.
      if (currentPermission.permission_key.startsWith("page_")) {
        permissionsCatalog
          .filter((permission) => permission.module === currentPermission.module && !permission.permission_key.startsWith("page_"))
          .forEach((permission) => newPermissions.delete(permission.permission_id))
      }
    } else {
      newPermissions.add(permissionId)

      // Any action permission implies page access for that module.
      if (!currentPermission.permission_key.startsWith("page_")) {
        const pagePermission = permissionsCatalog.find(
          (permission) => permission.module === currentPermission.module && permission.permission_key.startsWith("page_"),
        )
        if (pagePermission) {
          newPermissions.add(pagePermission.permission_id)
        }
      }
    }

    setSelectedPermissions(newPermissions)
  }

  const handleEmployeeSelect = (employee: Employee) => {
    setSelectedEmployee(employee)
    loadPermissionsForUser(employee.users_id)
  }

  const handleSavePermissions = async () => {
    if (!selectedEmployee) return
    try {
      setSaving(true)
      setPageMessage("")
      const token = localStorage.getItem('token')
      const response = await fetch(`http://localhost:5000/api/permissions/user/${selectedEmployee.users_id}`, {
        method: "PUT",
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ permissionIds: Array.from(selectedPermissions) }),
      })

      const result = await response.json()
      if (!response.ok) {
        throw new Error(result?.message || "Failed to save permissions")
      }

      setPageMessage("Permissions saved successfully.")
      window.dispatchEvent(new Event("bizhub-permissions-changed"))
    } catch (error) {
      setPageMessage(error instanceof Error ? error.message : "Failed to save permissions")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="permissions-page min-h-screen bg-linear-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="p-1 md:p-2">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Permission Management</h1>
        <p className="text-muted-foreground">Grant access permissions to your employees in {selectedBranchName}</p>
        {pageMessage && <p className="mt-2 text-sm text-blue-600 dark:text-blue-400">{pageMessage}</p>}
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Employees List */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 backdrop-blur-xl border border-blue-400/20 rounded-3xl p-6 text-slate-100 shadow-[0_18px_40px_rgba(2,6,23,0.35)]"
        >
          <h2 className="text-lg font-semibold mb-4 text-slate-100">Employees</h2>
          <div className="space-y-2">
            {employees.length === 0 && (
              <p className="text-sm text-slate-300">No users found for selected branch.</p>
            )}
            {employees.map((employee) => (
              <motion.button
                key={employee.users_id}
                whileHover={{ x: 4 }}
                onClick={() => handleEmployeeSelect(employee)}
                className={`w-full text-left p-3 rounded-lg transition-colors ${
                  selectedEmployee?.users_id === employee.users_id
                    ? "bg-blue-500/85 text-white"
                    : "text-slate-200 hover:bg-slate-800/70"
                }`}
              >
                <div className="font-medium">{employee.username}</div>
                <div className="text-xs text-slate-300">{employee.role}</div>
              </motion.button>
            ))}
          </div>
        </motion.div>

        {/* Permissions Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="md:col-span-2"
        >
          <div className="bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 backdrop-blur-xl border border-blue-400/20 rounded-3xl p-6 text-slate-100 shadow-[0_18px_40px_rgba(2,6,23,0.35)]">
            <h2 className="text-lg font-semibold mb-4 text-slate-100">Permissions for {selectedEmployee?.username || 'Select Employee'}</h2>
            <div className="space-y-4">
              {groupedPermissions.map((group, index) => {
                const pagePermissionSelected = group.pagePermission
                  ? selectedPermissions.has(group.pagePermission.permission_id)
                  : group.actionPermissions.some((permission) => selectedPermissions.has(permission.permission_id))

                return (
                  <motion.div
                    key={group.module}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 + index * 0.05 }}
                    className={`rounded-xl border p-4 transition-all ${
                      pagePermissionSelected
                        ? "border-blue-300/45 bg-blue-500/10"
                        : "border-blue-300/20 bg-slate-800/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-base font-semibold text-slate-100">
                          {MODULE_LABELS[group.module] || group.module.replace(/_/g, " ")}
                        </div>
                        <div className="text-xs text-slate-300">Page permissions</div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {group.pagePermission && (
                        <button
                          key={group.pagePermission.permission_id}
                          onClick={() => handlePermissionToggle(group.pagePermission!.permission_id)}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                            pagePermissionSelected
                              ? "border-blue-300/80 bg-blue-500/85 text-white"
                              : "border-blue-300/30 text-slate-200 hover:border-blue-300/60 hover:bg-slate-700/60"
                          }`}
                        >
                          <Eye size={12} />
                          View
                        </button>
                      )}
                      {group.actionPermissions.map((permission) => {
                        const isSelected = selectedPermissions.has(permission.permission_id)
                        const actionMeta = ACTION_META[permission.action] || ACTION_META.view
                        const ActionIcon = actionMeta.icon
                        return (
                          <button
                            key={permission.permission_id}
                            onClick={() => handlePermissionToggle(permission.permission_id)}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                              isSelected
                                ? "border-blue-300/80 bg-blue-500/85 text-white"
                                : "border-blue-300/30 text-slate-200 hover:border-blue-300/60 hover:bg-slate-700/60"
                            }`}
                          >
                            <ActionIcon size={12} />
                            {actionMeta.label}
                          </button>
                        )
                      })}
                    </div>
                  </motion.div>
                )
              })}
            </div>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleSavePermissions}
              disabled={!selectedEmployee || saving}
              className="mt-6 w-full px-6 py-3 bg-blue-500/85 text-white rounded-lg font-semibold hover:bg-blue-500 transition-all disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Permissions"}
            </motion.button>
          </div>
        </motion.div>
      </div>
      </div>
    </div>
  )
}
