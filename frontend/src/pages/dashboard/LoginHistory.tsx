"use client"

import { useEffect, useState, Fragment } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Filter, RefreshCw, Calendar, User, Clock, TrendingUp, Shield, AlertTriangle, CheckCircle, Laptop, Globe, LogIn, LogOut, XCircle, Users, Activity, ChevronDown } from "lucide-react"

interface LoginRecord {
  login_id: number
  user_id: number
  username: string
  email: string
  role: string
  action: string
  ip_address: string
  user_agent: string
  status: string
  failure_reason: string
  created_at: string
  logout_time?: string
}

interface UserAction {
  audit_log_id: number
  entity_type: string
  entity_id?: number
  action: string
  details: string
  created_at: string
}

interface Stats {
  total_logins: number
  today_logins: number
  failed_logins: number
  active_sessions: number
  top_users: { username: string; role: string; login_count: number }[]
  recent_failed: LoginRecord[]
}

const API_BASE_URL = "http://localhost:5000/api"

const getAuthHeaders = () => {
  const token = localStorage.getItem("token")
  return {
    Authorization: token ? `Bearer ${token}` : "",
    "Content-Type": "application/json",
  }
}

const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  return date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

const formatFullDate = (dateStr: string) => {
  const date = new Date(dateStr)
  return date.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

const formatLogoutTime = (logoutTime: string | undefined) => {
  if (!logoutTime) return 'Still active'
  const date = new Date(logoutTime)
  return date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

const getStatusConfig = (status: string, action: string) => {
  if (action === 'failed') return { bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/30', icon: XCircle, label: 'Failed' }
  if (action === 'logout') return { bg: 'bg-slate-500/20', text: 'text-slate-400', border: 'border-slate-500/30', icon: LogOut, label: 'Logout' }
  return { bg: 'bg-emerald-500/20', text: 'text-emerald-400', border: 'border-emerald-500/30', icon: LogIn, label: 'Login' }
}

const getActionColor = (action: string) => {
  const colors: Record<string, string> = {
    created: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    updated: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    deleted: "bg-red-500/20 text-red-400 border-red-500/30",
    approved: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    rejected: "bg-orange-500/20 text-orange-400 border-orange-500/30",
    verified: "bg-violet-500/20 text-violet-400 border-violet-500/30",
    sent: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
    received: "bg-teal-500/20 text-teal-400 border-teal-500/30",
    cancelled: "bg-slate-500/20 text-slate-400 border-slate-500/30",
    closed: "bg-slate-500/20 text-slate-400 border-slate-500/30",
    login: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    logout: "bg-slate-500/20 text-slate-400 border-slate-500/30",
  }
  return colors[action] || "bg-slate-500/20 text-slate-400 border-slate-500/30"
}

const getEntityLabel = (entityType: string) => {
  const labels: Record<string, string> = {
    login: 'Login',
    logout: 'Logout',
    user: 'User',
    branch: 'Branch',
    product: 'Product',
    supplier: 'Supplier',
    purchase_request: 'Purchase Request',
    sale: 'Sale',
    inventory: 'Inventory',
    inventory_transfer: 'Transfer',
    expense: 'Expense',
    stock_receipt: 'Stock Receipt',
    notification: 'Notification',
    permission: 'Permission',
    customer: 'Customer',
    idea: 'Idea',
    issue_report: 'Issue Report',
  }
  return labels[entityType] || entityType.replace('_', ' ')
}

export default function LoginHistoryPage() {
  const [logs, setLogs] = useState<LoginRecord[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [showFilters, setShowFilters] = useState(true)
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 })
  const [filters, setFilters] = useState({
    action: "",
    date_from: "",
    date_to: "",
  })
  const [expandedLogin, setExpandedLogin] = useState<number | null>(null)
  const [userActions, setUserActions] = useState<{ [key: number]: UserAction[] }>({})
  const [loadingActions, setLoadingActions] = useState<{ [key: number]: boolean }>({})

  const fetchData = async (page = 1) => {
    try {
      setLoading(true)
      
      const params = new URLSearchParams({
        page: page.toString(),
        limit: pagination.limit.toString(),
      })
      if (filters.action) params.append("action", filters.action)
      if (filters.date_from) params.append("date_from", filters.date_from)
      if (filters.date_to) params.append("date_to", filters.date_to)

      const [logsRes, statsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/auth/login-history?${params}`, { headers: getAuthHeaders() }),
        fetch(`${API_BASE_URL}/auth/login-stats`, { headers: getAuthHeaders() })
      ])

      if (logsRes.ok) {
        const result = await logsRes.json()
        setLogs(result.data || [])
        setPagination(prev => ({ ...prev, ...result.pagination }))
      }

      if (statsRes.ok) {
        const result = await statsRes.json()
        setStats(result.data)
      }
    } catch (error) {
      console.error("Failed to fetch data:", error)
    } finally {
      setLoading(false)
    }
  }

  const fetchUserActions = async (userId: number, loginTime: string) => {
    setLoadingActions(prev => ({ ...prev, [userId]: true }))
    try {
      const params = new URLSearchParams({
        user_id: userId.toString(),
        login_time: loginTime,
      })

      const response = await fetch(`${API_BASE_URL}/audit/user-actions?${params}`, {
        headers: getAuthHeaders(),
      })

      if (response.ok) {
        const result = await response.json()
        setUserActions(prev => ({ ...prev, [userId]: result.data || [] }))
      }
    } catch (error) {
      console.error("Failed to fetch user actions:", error)
    } finally {
      setLoadingActions(prev => ({ ...prev, [userId]: false }))
    }
  }

  const toggleExpandLogin = (log: LoginRecord) => {
    if (expandedLogin === log.login_id) {
      setExpandedLogin(null)
    } else {
      setExpandedLogin(log.login_id)
      if (!userActions[log.login_id] && log.action !== 'failed') {
        fetchUserActions(log.user_id, log.created_at)
      }
    }
  }

  useEffect(() => {
    fetchData(1)
  }, [filters.action, filters.date_from, filters.date_to])

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const handlePageChange = (newPage: number) => {
    fetchData(newPage)
  }

  const clearFilters = () => {
    setFilters({ action: "", date_from: "", date_to: "" })
  }

  const hasActiveFilters = filters.action || filters.date_from || filters.date_to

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
                <Shield className="w-6 h-6 text-white" />
              </div>
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Login History</h1>
              <p className="text-slate-600 dark:text-slate-400">Track user access, failed attempts & activities</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500 dark:text-slate-400">
              {pagination.total} total records
            </span>
          </div>
        </div>
      </motion.div>

      {stats && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6"
        >
          <div className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-2xl p-5 shadow-[0_18px_40px_rgba(2,6,23,0.35)] backdrop-blur-xl">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-blue-500/20 rounded-xl">
                <Users className="w-5 h-5 text-blue-400" />
              </div>
              <span className="text-xs font-medium text-blue-400 bg-blue-500/20 px-2 py-1 rounded-full">Total</span>
            </div>
            <p className="text-3xl font-bold text-white">{stats.total_logins}</p>
            <p className="text-sm text-slate-400">All time logins</p>
          </div>
          
          <div className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-2xl p-5 shadow-[0_18px_40px_rgba(2,6,23,0.35)] backdrop-blur-xl">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-emerald-500/20 rounded-xl">
                <LogIn className="w-5 h-5 text-emerald-400" />
              </div>
              <span className="text-xs font-medium text-emerald-400 bg-emerald-500/20 px-2 py-1 rounded-full">Today</span>
            </div>
            <p className="text-3xl font-bold text-white">{stats.today_logins}</p>
            <p className="text-sm text-slate-400">Today's logins</p>
          </div>

          <div className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-2xl p-5 shadow-[0_18px_40px_rgba(2,6,23,0.35)] backdrop-blur-xl">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-amber-500/20 rounded-xl">
                <Clock className="w-5 h-5 text-amber-400" />
              </div>
              <span className="text-xs font-medium text-amber-400 bg-amber-500/20 px-2 py-1 rounded-full">Active</span>
            </div>
            <p className="text-3xl font-bold text-white">{stats.active_sessions}</p>
            <p className="text-sm text-slate-400">Active sessions</p>
          </div>

          <div className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-2xl p-5 shadow-[0_18px_40px_rgba(2,6,23,0.35)] backdrop-blur-xl">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-red-500/20 rounded-xl">
                <AlertTriangle className="w-5 h-5 text-red-400" />
              </div>
              <span className="text-xs font-medium text-red-400 bg-red-500/20 px-2 py-1 rounded-full">Failed</span>
            </div>
            <p className="text-3xl font-bold text-white">{stats.failed_logins}</p>
            <p className="text-sm text-slate-400">Failed attempts</p>
          </div>

          <div className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-2xl p-5 shadow-[0_18px_40px_rgba(2,6,23,0.35)] backdrop-blur-xl">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-violet-500/20 rounded-xl">
                <User className="w-5 h-5 text-violet-400" />
              </div>
              <span className="text-xs font-medium text-violet-400 bg-violet-500/20 px-2 py-1 rounded-full">Top</span>
            </div>
            <p className="text-2xl font-bold text-white truncate">
              {stats.top_users[0]?.username || 'N/A'}
            </p>
            <p className="text-sm text-slate-400">Most active user</p>
          </div>
        </motion.div>
      )}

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
                value={filters.action}
                onChange={(e) => handleFilterChange("action", e.target.value)}
                className="px-4 py-2.5 rounded-xl border border-blue-300/20 bg-slate-900/70 text-slate-100 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-400/50"
              >
                <option value="" className="bg-slate-900">All Actions</option>
                <option value="login" className="bg-slate-900">Login</option>
                <option value="logout" className="bg-slate-900">Logout</option>
                <option value="failed" className="bg-slate-900">Failed</option>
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
                onClick={() => fetchData(pagination.page)}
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
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center px-6">
            <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center mb-4">
              <Shield className="w-8 h-8 text-slate-500" />
            </div>
            <h3 className="text-lg font-semibold text-slate-300 mb-2">No login records</h3>
            <p className="text-slate-500 text-sm max-w-md">
              {hasActiveFilters 
                ? "No records match your filters." 
                : "No user login activity has been recorded yet."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-slate-900/90 to-blue-950/80">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Login Time</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Logout Time</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">User</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Role</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">IP Address</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Device</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {logs.map((log, index) => {
                  const config = getStatusConfig(log.status, log.action)
                  const Icon = config.icon
                  const isExpanded = expandedLogin === log.login_id
                  const actions = userActions[log.login_id] || []
                  
                  return (
                    <Fragment key={log.login_id}>
                      <motion.tr 
                        key={log.login_id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.03 }}
                        className="hover:bg-slate-800/30 transition-colors cursor-pointer"
                        onClick={() => log.action !== 'failed' && toggleExpandLogin(log)}
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 text-slate-400">
                            <Clock className="w-4 h-4 text-slate-500" />
                            <span className="text-sm font-medium text-slate-300">{formatDate(log.created_at)}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 text-slate-400">
                            <Clock className="w-4 h-4 text-slate-500" />
                            <span className={`text-sm font-medium ${log.logout_time ? 'text-slate-300' : 'text-amber-400'}`}>
                              {formatLogoutTime(log.logout_time)}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white text-xs font-bold shadow-lg">
                              {(log.username || 'U')[0].toUpperCase()}
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-slate-200">
                                {log.username || `User #${log.user_id}`}
                              </p>
                              {log.email && (
                                <p className="text-xs text-slate-500">{log.email}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="px-3 py-1.5 rounded-lg bg-slate-700/50 text-xs font-semibold text-slate-300 capitalize">
                            {log.role || '-'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border ${config.bg} ${config.text} ${config.border}`}>
                            <Icon className="w-3 h-3" />
                            {config.label}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <code className="text-sm text-slate-300 font-mono bg-slate-800/50 px-2 py-1 rounded">
                            {log.ip_address || '-'}
                          </code>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm text-slate-400 max-w-xs truncate" title={log.user_agent || ''}>
                            {log.user_agent ? log.user_agent.slice(0, 35) + (log.user_agent.length > 35 ? '...' : '') : '-'}
                          </p>
                        </td>
                        <td className="px-6 py-4">
                          {log.action !== 'failed' ? (
                            <button className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-700/50 text-slate-300 text-xs font-medium hover:bg-slate-600/50 transition-colors">
                              <Activity className="w-3 h-3" />
                              {isExpanded ? 'Hide' : 'View'}
                              <ChevronDown className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                            </button>
                          ) : (
                            <span className="text-xs text-red-400">{log.failure_reason || 'Invalid credentials'}</span>
                          )}
                        </td>
                      </motion.tr>
                      {isExpanded && (
                        <tr key={`${log.login_id}-expanded`}>
                          <td colSpan={8} className="px-6 py-4 bg-slate-800/30">
                            <div className="ml-12">
                              <div className="flex items-center gap-2 mb-3">
                                <Activity className="w-4 h-4 text-blue-400" />
                                <span className="text-sm font-semibold text-slate-300">Actions after login</span>
                                <span className="text-xs text-slate-500">({formatFullDate(log.created_at)})</span>
                              </div>
                              {loadingActions[log.login_id] ? (
                                <div className="flex items-center justify-center py-4">
                                  <div className="w-8 h-8 border-2 border-slate-700 rounded-full"></div>
                                  <div className="absolute top-0 left-0 w-8 h-8 border-2 border-blue-500 rounded-full border-t-transparent animate-spin"></div>
                                </div>
                              ) : actions.length === 0 ? (
                                <p className="text-sm text-slate-500 italic">No actions recorded after this login</p>
                              ) : (
                                <div className="space-y-2">
                                  {actions.slice(0, 10).map((action) => (
                                    <div key={action.audit_log_id} className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
                                      <div className="flex items-center gap-3">
                                        <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium border ${getActionColor(action.action)}`}>
                                          {action.action}
                                        </span>
                                        <span className="text-sm text-slate-300">{getEntityLabel(action.entity_type)}</span>
                                        <span className="text-xs text-slate-500">#{action.entity_id}</span>
                                      </div>
                                      <span className="text-xs text-slate-500">{formatDate(action.created_at)}</span>
                                    </div>
                                  ))}
                                  {actions.length > 10 && (
                                    <p className="text-xs text-slate-500 ml-3">+{actions.length - 10} more actions</p>
                                  )}
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {!loading && logs.length > 0 && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center justify-between mt-6 px-2"
        >
          <span className="text-sm text-slate-500">
            Showing {logs.length} of <span className="font-semibold text-slate-700 dark:text-slate-300">{pagination.total}</span> records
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