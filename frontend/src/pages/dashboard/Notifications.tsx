"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Send, Trash2, FileText, AlertTriangle, CheckCircle, DollarSign, Package, ArrowRight, MessageCircle } from "lucide-react"
import { useRouter } from "@/src/lib/next-navigation"

interface Notification {
  id: number
  from: string
  to: string
  message: string
  timestamp: string
  read: boolean
  type: 'pending_approval' | 'ready_to_receive' | 'received' | 'damaged' | 'expired' | 'return_decision' | 'expense' | 'general' | 'purchase_request_discussion'
  href?: string
}

interface Employee {
  users_id: number
  username: string
  email: string
  role: string
  branch_id?: number | null
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [sentNotifications, setSentNotifications] = useState<Notification[]>([])
  const [message, setMessage] = useState("")
  const [employees, setEmployees] = useState<Employee[]>([])
  const [allEmployees, setAllEmployees] = useState<Employee[]>([])
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null)
  const [selectedBranchName, setSelectedBranchName] = useState("All Branches")
  const [activeTab, setActiveTab] = useState<'inbox' | 'sent'>('inbox')
  const router = useRouter()

  const applyBranchFilter = (users: Employee[]) => {
    const selectedBranchIdRaw = localStorage.getItem("bizhub-selected-branch-id")
    const selectedBranchId = selectedBranchIdRaw ? Number(selectedBranchIdRaw) : null
    const selectedBranch = localStorage.getItem("bizhub-selected-branch-name")
    setSelectedBranchName(selectedBranch || "All Branches")

    if (!selectedBranchId) {
      setEmployees(users)
      setSelectedEmployee(users[0] || null)
      return
    }

    const filtered = users.filter((user) => user.branch_id === selectedBranchId)
    setEmployees(filtered)
    setSelectedEmployee(filtered[0] || null)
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
          const usersList = data.map((user: any) => ({
            users_id: user.users_id,
            username: user.username,
            email: user.email,
            role: user.role,
            branch_id: user.branch_id ?? null,
          }))
          setAllEmployees(usersList)
          applyBranchFilter(usersList)
        }
      } catch (error) {
        console.error('Failed to fetch employees:', error)
      }
    }
    fetchEmployees()
  }, [])

  useEffect(() => {
    const handleBranchChange = () => {
      applyBranchFilter(allEmployees)
    }
    window.addEventListener("bizhub-branch-changed", handleBranchChange)
    return () => window.removeEventListener("bizhub-branch-changed", handleBranchChange)
  }, [allEmployees])

  const handleSendMessage = () => {
    if (message.trim() && selectedEmployee) {
      const newNotification: Notification = {
        id: Date.now(),
        from: "Admin",
        to: selectedEmployee.username,
        message,
        timestamp: new Date().toLocaleString(),
        read: true,
        type: 'general',
        href: undefined
      }
      // Add to sent notifications
      setSentNotifications([newNotification, ...sentNotifications])
      // Also add to received notifications (simulating the other user receiving it)
      setNotifications([newNotification, ...notifications])
      setMessage("")
    }
  }

  const handleDelete = (id: number) => {
    setNotifications(notifications.filter((n) => n.id !== id))
  }

  useEffect(() => {
    const fetchNotifications = async () => {
      const token = localStorage.getItem('token')
      if (!token) return

      try {
        const response = await fetch('/api/notifications', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        })
        if (response.ok) {
          const result = await response.json()
          const apiNotifications: Notification[] = (result.data || []).map((n: any) => ({
            id: n.notification_id,
            from: n.title || 'System',
            to: 'You',
            message: n.message || n.title,
            timestamp: n.created_at ? new Date(n.created_at).toLocaleString() : new Date().toLocaleString(),
            read: n.is_read || false,
            type: mapNotificationType(n.type),
            href: getNotificationHref(n.type, n.entity_id, n.entity_type),
          }))
          setNotifications(apiNotifications)
        }
      } catch (error) {
        console.error('Failed to fetch notifications:', error)
      }
    }

    fetchNotifications()
  }, [])

  const mapNotificationType = (type: string): Notification['type'] => {
    switch (type) {
      case 'approval_needed':
      case 'pending_approval':
        return 'pending_approval'
      case 'ready_to_receive':
      case 'ready_to_receive_stock':
        return 'ready_to_receive'
      case 'delivery_overdue':
      case 'advance_payment_pending':
      case 'final_payment_pending':
        return 'purchase_request_discussion'
      case 'received':
        return 'received'
      case 'damaged':
        return 'damaged'
      case 'expired':
        return 'expired'
      case 'return_decision':
        return 'return_decision'
      case 'expense':
        return 'expense'
      case 'damage_resolution_pending':
        return 'damaged'
      case 'selling_price_pending':
      case 'price_review_accountant':
      case 'price_review_manager':
        return 'pending_approval'
      case 'negotiation_in_progress':
        return 'general'
      default:
        return 'general'
    }
  }

  const getNotificationHref = (type: string, entityId?: number, entityType?: string): string | undefined => {
    if (entityType === 'purchase_request' && entityId) {
      return `/dashboard/procurement-orders?id=${entityId}`
    }
    if (entityType === 'price_review' && entityId) {
      return `/dashboard/accountant-payments?id=${entityId}`
    }
    if (entityType === 'product_stock' && entityId) {
      return `/dashboard/inventory?id=${entityId}`
    }
    return undefined
  }

  const handleNotificationClick = (notification: Notification) => {
    if (notification.href) {
      router.push(notification.href)
    }
  }

  const unreadCount = notifications.filter((n) => !n.read).length

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'pending_approval':
        return <FileText className="w-5 h-5 text-blue-500" />
      case 'ready_to_receive':
        return <Package className="w-5 h-5 text-amber-500" />
      case 'received':
        return <CheckCircle className="w-5 h-5 text-emerald-500" />
      case 'damaged':
        return <AlertTriangle className="w-5 h-5 text-red-500" />
      case 'expired':
        return <AlertTriangle className="w-5 h-5 text-orange-500" />
      case 'return_decision':
        return <ArrowRight className="w-5 h-5 text-purple-500" />
      case 'expense':
        return <DollarSign className="w-5 h-5 text-green-500" />
      case 'purchase_request_discussion':
        return <MessageCircle className="w-5 h-5 text-violet-500" />
      default:
        return <FileText className="w-5 h-5 text-slate-500" />
    }
  }

  const getNotificationAction = (type: string) => {
    switch (type) {
      case 'pending_approval':
        return 'Review Request'
      case 'ready_to_receive':
        return 'Receive Stock'
      case 'received':
        return 'View Details'
      case 'damaged':
        return 'Report Damage'
      case 'expired':
        return 'Dispose Items'
      case 'return_decision':
        return 'Make Decision'
      case 'purchase_request_discussion':
        return 'View Discussion'
      default:
        return 'View'
    }
  }

  return (
    <div className="notifications-page min-h-screen bg-linear-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="p-1 md:p-2">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="text-4xl font-bold mb-2 text-slate-900 dark:text-white">Notifications & Messaging</h1>
        <p className="text-slate-600 dark:text-slate-400">Send targeted messages to employees in {selectedBranchName}</p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Send Message Form */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="md:col-span-1">
          <div className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-3xl p-6 text-slate-100 shadow-[0_18px_40px_rgba(2,6,23,0.35)] backdrop-blur-xl">
            <h2 className="text-lg font-semibold mb-4">Send Message</h2>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium block mb-2 text-slate-100">Select Employee</label>
                <select
                  value={selectedEmployee?.users_id || ""}
                  onChange={(e) => {
                    const emp = employees.find(emp => emp.users_id === Number(e.target.value))
                    setSelectedEmployee(emp || null)
                  }}
                  className="sales-input w-full px-4 py-2 rounded-lg border border-blue-300/20 bg-slate-900/70 text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-400/50"
                >
                  {employees.length === 0 && (
                    <option value="">No users in selected branch</option>
                  )}
                  {employees.map((emp) => (
                    <option key={emp.users_id} value={emp.users_id}>
                      {emp.username} ({emp.role})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium block mb-2 text-slate-100">Message</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Type your message..."
                  className="sales-input w-full px-4 py-2 rounded-lg border border-blue-300/20 bg-slate-900/70 text-slate-100 placeholder:text-slate-400 resize-none focus:outline-none focus:ring-2 focus:ring-blue-400/50"
                  rows={4}
                />
              </div>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleSendMessage}
                disabled={!message.trim() || !selectedEmployee}
                className="sales-cta w-full px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Send size={16} />
                Send Message
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* Messages List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="md:col-span-2"
        >
          <div className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-3xl p-6 text-slate-100 shadow-[0_18px_40px_rgba(2,6,23,0.35)] backdrop-blur-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Message History</h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab('inbox')}
                  className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === 'inbox' 
                      ? 'bg-blue-500/85 text-white' 
                      : 'bg-muted text-muted-foreground dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-700/70'
                  }`}
                >
                  Inbox
                </button>
                <button
                  onClick={() => setActiveTab('sent')}
                  className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === 'sent' 
                      ? 'bg-blue-500/85 text-white' 
                      : 'bg-muted text-muted-foreground dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-700/70'
                  }`}
                >
                  Sent
                </button>
              </div>
            </div>
            <div className="space-y-3">
              {activeTab === 'inbox' ? (
                notifications.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground dark:text-slate-300">
                    <Package className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No messages yet</p>
                  </div>
                ) : (
                  notifications.map((notif, index) => (
                    <motion.div
                      key={notif.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.1 + index * 0.05 }}
                      onClick={() => handleNotificationClick(notif)}
                      className={`p-4 rounded-lg border cursor-pointer transition-all hover:shadow-md ${
                        notif.read 
                          ? "bg-muted/30 border-border dark:bg-slate-800/45 dark:border-blue-300/15" 
                          : "bg-primary/5 border-primary/30 dark:bg-blue-500/10 dark:border-blue-300/35"
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        <div className={`p-2 rounded-lg ${notif.read ? 'bg-slate-100 dark:bg-slate-700/70' : 'bg-blue-100 dark:bg-blue-900/45'}`}>
                          {getNotificationIcon(notif.type)}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium flex items-center gap-2 text-slate-900 dark:text-slate-100">
                              {notif.from}
                              <ArrowRight className="w-3 h-3 text-muted-foreground" />
                              <span className="text-muted-foreground dark:text-slate-300 font-normal">{notif.to}</span>
                            </span>
                            {!notif.read && <span className="w-2 h-2 bg-primary rounded-full" />}
                          </div>
                          <p className="text-sm text-foreground dark:text-slate-100 mb-2">{notif.message}</p>
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground dark:text-slate-300">{notif.timestamp}</span>
                            <span className="text-xs font-medium text-blue-100 bg-blue-500/20 px-2 py-1 rounded-full">
                              {getNotificationAction(notif.type)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))
                )
              ) : (
                sentNotifications.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground dark:text-slate-300">
                    <Send className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No sent notifications yet</p>
                  </div>
                ) : (
                  sentNotifications.map((notif, index) => (
                    <motion.div
                      key={notif.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.1 + index * 0.05 }}
                      className="p-4 rounded-lg border bg-muted/30 border-border dark:bg-slate-800/45 dark:border-blue-300/15"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-2">
                          <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-900/30">
                            <Send className="w-4 h-4 text-emerald-500" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-medium text-emerald-600 dark:text-emerald-400">
                                You
                              </span>
                              <ArrowRight className="w-3 h-3 text-muted-foreground" />
                              <span className="text-muted-foreground dark:text-slate-300">{notif.to}</span>
                            </div>
                            <p className="text-sm text-foreground dark:text-slate-100 mb-1">{notif.message}</p>
                            <div className="text-xs text-muted-foreground dark:text-slate-300">{notif.timestamp}</div>
                          </div>
                        </div>
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => {
                            setSentNotifications(sentNotifications.filter((n) => n.id !== notif.id))
                          }}
                          className="p-2 hover:bg-destructive/10 rounded-lg text-destructive transition-colors"
                        >
                          <Trash2 size={16} />
                        </motion.button>
                      </div>
                    </motion.div>
                  ))
                )
              )}
            </div>
          </div>
        </motion.div>
      </div>
      </div>
    </div>
  )
}
