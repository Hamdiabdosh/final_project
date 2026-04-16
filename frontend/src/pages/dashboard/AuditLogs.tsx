"use client"

import { useEffect, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Filter, RefreshCw, Calendar, User, Activity, Clock, TrendingUp, Shield, AlertTriangle, CheckCircle, Laptop, Globe, Eye, EyeOff, Search } from "lucide-react"

interface AuditLog {
  audit_log_id: number
  entity_type: string
  entity_id: number
  action: string
  performed_by: number
  performed_by_name: string
  details: string
  ip_address: string
  created_at: string
}

const API_BASE_URL = "http://localhost:5000/api"

const getAuthHeaders = () => {
  const token = localStorage.getItem("token")
  return {
    Authorization: token ? `Bearer ${token}` : "",
    "Content-Type": "application/json",
  }
}

const entityTypes = [
  { value: "", label: "All Entities" },
  { value: "purchase_request", label: "Purchase Request" },
  { value: "user", label: "User" },
  { value: "product", label: "Product" },
  { value: "sale", label: "Sale" },
  { value: "inventory_transfer", label: "Transfer" },
  { value: "supplier", label: "Supplier" },
  { value: "branch", label: "Branch" },
]

const actionTypes = [
  { value: "", label: "All Actions" },
  { value: "created", label: "Created" },
  { value: "updated", label: "Updated" },
  { value: "deleted", label: "Deleted" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "verified", label: "Verified" },
  { value: "sent", label: "Sent" },
  { value: "received", label: "Received" },
]

const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  return date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

const getActionColor = (action: string) => {
  const colors: Record<string, string> = {
    created: "bg-blue-500/20 text-blue-600 border-blue-400/30",
    updated: "bg-amber-500/20 text-amber-600 border-amber-400/30",
    deleted: "bg-red-500/20 text-red-600 border-red-400/30",
    approved: "bg-emerald-500/20 text-emerald-600 border-emerald-400/30",
    rejected: "bg-orange-500/20 text-orange-600 border-orange-400/30",
    verified: "bg-violet-500/20 text-violet-600 border-violet-400/30",
    sent: "bg-cyan-500/20 text-cyan-600 border-cyan-400/30",
    received: "bg-teal-500/20 text-teal-600 border-teal-400/30",
  }
  return colors[action] || "bg-slate-500/20 text-slate-600 border-slate-400/30"
}

const getActionIcon = (action: string) => {
  const icons: Record<string, any> = {
    created: CheckCircle,
    updated: Activity,
    deleted: AlertTriangle,
    approved: Shield,
    rejected: EyeOff,
    verified: CheckCircle,
    sent: Globe,
    received: Laptop,
  }
  const Icon = icons[action] || Activity
  return <Icon className="w-3 h-3" />
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)
  const [showFilters, setShowFilters] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 })
  const [filters, setFilters] = useState({
    entity_type: "",
    action: "",
    date_from: "",
    date_to: "",
  })

  const fetchLogs = async (page = 1) => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        page: page.toString(),
        limit: pagination.limit.toString(),
      })
      if (filters.entity_type) params.append("entity_type", filters.entity_type)
      if (filters.action) params.append("action", filters.action)
      if (filters.date_from) params.append("date_from", filters.date_from)
      if (filters.date_to) params.append("date_to", filters.date_to)

      const response = await fetch(`${API_BASE_URL}/audit?${params}`, {
        headers: getAuthHeaders(),
      })

      if (response.ok) {
        const result = await response.json()
        setLogs(result.data || [])
        setPagination(prev => ({ ...prev, ...result.pagination }))
      }
    } catch (error) {
      console.error("Failed to fetch audit logs:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLogs(1)
  }, [filters.entity_type, filters.action, filters.date_from, filters.date_to])

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const handlePageChange = (newPage: number) => {
    fetchLogs(newPage)
  }

  const clearFilters = () => {
    setFilters({ entity_type: "", action: "", date_from: "", date_to: "" })
  }

  const hasActiveFilters = filters.entity_type || filters.action || filters.date_from || filters.date_to

  const filteredLogs = searchQuery
    ? logs.filter(log => 
        log.performed_by_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.entity_type?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.action?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : logs

  return (
    <div className="notifications-page min-h-screen bg-linear-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 p-1 md:p-2">
      <motion.div 
        initial={{ opacity: 0, y: -20 }} 
        animate={{ opacity: 1, y: 0 }} 
        className="mb-6"
      >
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-2xl blur-md opacity-30"></div>
              <div className="relative p-3 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-2xl">
                <Activity className="w-6 h-6 text-white" />
              </div>
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Audit Logs</h1>
              <p className="text-slate-600 dark:text-slate-400">Track all system activities & changes</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500 dark:text-slate-400">
              {pagination.total} total records
            </span>
          </div>
        </div>
      </motion.div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }} 
        animate={{ opacity: 1, y: 0 }}
        className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-3xl p-5 text-slate-100 shadow-[0_18px_40px_rgba(2,6,23,0.35)] backdrop-blur-xl mb-6"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <span className="text-sm font-semibold text-slate-300">Filters</span>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="text-xs text-blue-400 hover:text-blue-300"
              >
                Clear all
              </button>
            )}
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="text-sm text-slate-400 hover:text-slate-300"
          >
            {showFilters ? 'Hide' : 'Show'}
          </button>
        </div>
        
        <AnimatePresence>
          {showFilters && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="flex flex-wrap gap-3"
            >
              <select
                value={filters.entity_type}
                onChange={(e) => handleFilterChange("entity_type", e.target.value)}
                className="px-4 py-2.5 rounded-xl border border-blue-300/20 bg-slate-900/70 text-slate-100 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-400/50"
              >
                {entityTypes.map(type => (
                  <option key={type.value} value={type.value} className="bg-slate-900">{type.label}</option>
                ))}
              </select>

              <select
                value={filters.action}
                onChange={(e) => handleFilterChange("action", e.target.value)}
                className="px-4 py-2.5 rounded-xl border border-blue-300/20 bg-slate-900/70 text-slate-100 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-400/50"
              >
                {actionTypes.map(action => (
                  <option key={action.value} value={action.value} className="bg-slate-900">{action.label}</option>
                ))}
              </select>

              <div className="flex items-center gap-2 bg-slate-900/50 rounded-xl px-3 py-2">
                <Calendar className="w-4 h-4 text-slate-400" />
                <input
                  type="date"
                  value={filters.date_from}
                  onChange={(e) => handleFilterChange("date_from", e.target.value)}
                  className="bg-transparent text-sm text-slate-300 focus:outline-none"
                />
                <span className="text-slate-500">-</span>
                <input
                  type="date"
                  value={filters.date_to}
                  onChange={(e) => handleFilterChange("date_to", e.target.value)}
                  className="bg-transparent text-sm text-slate-300 focus:outline-none"
                />
              </div>

              <button
                onClick={() => fetchLogs(pagination.page)}
                className="p-2.5 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl hover:from-blue-600 hover:to-indigo-700 transition-all shadow-lg shadow-blue-500/25"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }} 
        animate={{ opacity: 1, y: 0 }}
        className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-3xl overflow-hidden shadow-[0_18px_40px_rgba(2,6,23,0.35)] backdrop-blur-xl"
      >
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="relative">
              <div className="w-12 h-12 border-4 border-slate-700 rounded-full"></div>
              <div className="absolute top-0 left-0 w-12 h-12 border-4 border-blue-500 rounded-full border-t-transparent animate-spin"></div>
            </div>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center px-6">
            <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center mb-4">
              <Activity className="w-8 h-8 text-slate-500" />
            </div>
            <h3 className="text-lg font-semibold text-slate-300 mb-2">No activity found</h3>
            <p className="text-slate-500 text-sm max-w-md">
              {hasActiveFilters 
                ? "No records match your filters. Try adjusting your search criteria." 
                : "No system activities have been recorded yet."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-slate-900/90 to-blue-950/80">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Time</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">User</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Entity</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Action</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {filteredLogs.map((log, index) => (
                  <motion.tr 
                    key={log.audit_log_id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                    className="hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-slate-400">
                        <Clock className="w-4 h-4 text-slate-500" />
                        <span className="text-sm font-medium text-slate-300">{formatDate(log.created_at)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white text-xs font-bold shadow-lg">
                          {(log.performed_by_name || 'U')[0].toUpperCase()}
                        </div>
                        <span className="text-sm font-semibold text-slate-200">
                          {log.performed_by_name || `User #${log.performed_by}`}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <span className="text-sm font-semibold text-slate-200 capitalize">
                          {log.entity_type.replace('_', ' ')}
                        </span>
                        <span className="text-xs text-slate-500 ml-2">#{log.entity_id}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border ${getActionColor(log.action)}`}>
                        {getActionIcon(log.action)}
                        {log.action}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm text-slate-500 max-w-xs truncate">
                        {log.details ? (() => {
                          try { return JSON.parse(log.details).message || log.details } catch { return log.details }
                        })() : '-'}
                      </p>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {!loading && filteredLogs.length > 0 && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center justify-between mt-6 px-2"
        >
          <span className="text-sm text-slate-500">
            Showing {filteredLogs.length} of <span className="font-semibold text-slate-700 dark:text-slate-300">{pagination.total}</span> records
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handlePageChange(pagination.page - 1)}
              disabled={pagination.page <= 1}
              className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm font-medium text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-700 transition-colors"
            >
              Previous
            </button>
            <span className="text-sm text-slate-400">Page {pagination.page} of {pagination.pages}</span>
            <button
              onClick={() => handlePageChange(pagination.page + 1)}
              disabled={pagination.page >= pagination.pages}
              className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm font-medium text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-700 transition-colors"
            >
              Next
            </button>
          </div>
        </motion.div>
      )}
    </div>
  )
}