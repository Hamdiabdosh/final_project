"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import ModalPortal from "@/components/modal-portal"
import Link from "@/src/lib/next-link"
import {
  Package,
  AlertTriangle,
  Calendar,
  Eye,
  Send,
  Check,
  Clock,
  X,
  Search,
  ArrowLeft,
  FileText,
  User,
} from "lucide-react"

// ============== Types ==============
interface IssueItem {
  id: string
  productName: string
  category: string
  supplier: string
  damagedQuantity: number
  expiredQuantity: number
  totalQuantity: number
  damageType: "supplier" | "warehouse" | null
  returnable: boolean
  unitCost: number
  totalValue: number
  reason?: string
  receivedAt: string
  receivedBy: string
  status: "pending" | "resolved"
}

interface IssueReport {
  id: string
  shipmentId: string
  purchaseOrderId: string
  supplier: string
  receivedAt: string
  receivedBy: string
  items: IssueItem[]
  totalDamaged: number
  totalExpired: number
  totalValue: number
  sentToAccountant: boolean
  sentAt?: string
  resolvedAt?: string
}

// ============== Mock Data ==============
const mockReports: IssueReport[] = [
  {
    id: "RPT-001",
    shipmentId: "SHP-2024-001",
    purchaseOrderId: "PO-2024-001",
    supplier: "Tech Supplies Inc.",
    receivedAt: "2024-12-15T10:30:00Z",
    receivedBy: "John Smith",
    totalDamaged: 2,
    totalExpired: 0,
    totalValue: 90,
    sentToAccountant: false,
    items: [
      {
        id: "ITM-001",
        productName: "Wireless Keyboard",
        category: "Electronics",
        supplier: "Tech Supplies Inc.",
        damagedQuantity: 2,
        expiredQuantity: 0,
        totalQuantity: 2,
        damageType: "supplier",
        returnable: true,
        unitCost: 25.0,
        totalValue: 50,
        reason: "Box damaged during transport",
        receivedAt: "2024-12-15T10:30:00Z",
        receivedBy: "John Smith",
        status: "pending",
      },
      {
        id: "ITM-002",
        productName: "Webcam HD",
        category: "Electronics",
        supplier: "Tech Supplies Inc.",
        damagedQuantity: 0,
        expiredQuantity: 0,
        totalQuantity: 0,
        damageType: "warehouse",
        returnable: false,
        unitCost: 40.0,
        totalValue: 40,
        reason: "Lens scratched on inspection",
        receivedAt: "2024-12-15T10:30:00Z",
        receivedBy: "John Smith",
        status: "pending",
      },
    ],
  },
  {
    id: "RPT-002",
    shipmentId: "SHP-2024-003",
    purchaseOrderId: "PO-2024-003",
    supplier: "Industrial Parts Co.",
    receivedAt: "2024-12-14T14:20:00Z",
    receivedBy: "Jane Doe",
    totalDamaged: 0,
    totalExpired: 5,
    totalValue: 150,
    sentToAccountant: true,
    sentAt: "2024-12-14T15:00:00Z",
    resolvedAt: "2024-12-15T09:00:00Z",
    items: [
      {
        id: "ITM-003",
        productName: "Laptop Stand",
        category: "Furniture",
        supplier: "Industrial Parts Co.",
        damagedQuantity: 0,
        expiredQuantity: 3,
        totalQuantity: 3,
        damageType: "supplier",
        returnable: true,
        unitCost: 30.0,
        totalValue: 90,
        reason: "Expired before delivery - expiry date: 2024-12-01",
        receivedAt: "2024-12-14T14:20:00Z",
        receivedBy: "Jane Doe",
        status: "resolved",
      },
      {
        id: "ITM-004",
        productName: "Monitor Stand",
        category: "Furniture",
        supplier: "Industrial Parts Co.",
        damagedQuantity: 0,
        expiredQuantity: 2,
        totalQuantity: 2,
        damageType: "supplier",
        returnable: true,
        unitCost: 45.0,
        totalValue: 90,
        reason: "Expired before delivery - expiry date: 2024-12-01",
        receivedAt: "2024-12-14T14:20:00Z",
        receivedBy: "Jane Doe",
        status: "resolved",
      },
    ],
  },
]

// ============== Issue Card Component ==============
interface IssueCardProps {
  report: IssueReport
  onViewDetails: (report: IssueReport) => void
  onSendToAccountant: (report: IssueReport) => void
}

function IssueCard({ report, onViewDetails, onSendToAccountant }: IssueCardProps) {
  const hasDamaged = report.totalDamaged > 0
  const hasExpired = report.totalExpired > 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4, scale: 1.01 }}
      className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-3xl overflow-hidden shadow-[0_18px_40px_rgba(2,6,23,0.35)] hover:shadow-[0_22px_46px_rgba(2,6,23,0.42)] transition-all duration-300 text-slate-100 backdrop-blur-xl"
    >
      <div className={`h-2 ${hasDamaged && hasExpired ? "bg-gradient-to-r from-amber-500 to-red-500" : hasDamaged ? "bg-amber-500" : "bg-red-500"}`} />

      <div className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-2xl ${hasDamaged && hasExpired ? "bg-gradient-to-br from-amber-500 to-red-500" : hasDamaged ? "bg-gradient-to-br from-amber-500 to-orange-500" : "bg-gradient-to-br from-red-500 to-pink-500"} flex items-center justify-center shadow-lg`}>
              {hasDamaged && hasExpired ? (
                <AlertTriangle className="w-7 h-7 text-white" />
              ) : hasDamaged ? (
                <AlertTriangle className="w-7 h-7 text-white" />
              ) : (
                <Calendar className="w-7 h-7 text-white" />
              )}
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{report.supplier}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {report.purchaseOrderId} • {report.id}
              </p>
            </div>
          </div>

          <div className={`px-3 py-1 rounded-full text-xs font-semibold ${
            report.sentToAccountant 
              ? "bg-emerald-100 text-emerald-700" 
              : "bg-amber-100 text-amber-700"
          }`}>
            {report.sentToAccountant ? "Sent to Accountant" : "Pending"}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-6">
          <motion.div whileHover={{ scale: 1.05 }} className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-3xl p-6 shadow-[0_18px_40px_rgba(2,6,23,0.35)] text-slate-100 backdrop-blur-xl">
            <p className="text-slate-300 text-sm font-medium">Damaged</p>
            <p className="text-3xl font-bold text-amber-400 mt-1">{report.totalDamaged}</p>
          </motion.div>
          <motion.div whileHover={{ scale: 1.05 }} className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-3xl p-6 shadow-[0_18px_40px_rgba(2,6,23,0.35)] text-slate-100 backdrop-blur-xl">
            <p className="text-slate-300 text-sm font-medium">Expired</p>
            <p className="text-3xl font-bold text-red-400 mt-1">{report.totalExpired}</p>
          </motion.div>
          <motion.div whileHover={{ scale: 1.05 }} className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-3xl p-6 shadow-[0_18px_40px_rgba(2,6,23,0.35)] text-slate-100 backdrop-blur-xl">
            <p className="text-slate-300 text-sm font-medium">Items</p>
            <p className="text-3xl font-bold text-slate-100 mt-1">{report.items.length}</p>
          </motion.div>
          <motion.div whileHover={{ scale: 1.05 }} className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-3xl p-6 shadow-[0_18px_40px_rgba(2,6,23,0.35)] text-slate-100 backdrop-blur-xl">
            <p className="text-slate-300 text-sm font-medium">Value</p>
            <p className="text-3xl font-bold text-emerald-400 mt-1">${report.totalValue}</p>
          </motion.div>
        </div>

        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 mb-4">
          <User size={14} />
          <span>{report.receivedBy}</span>
          <span>•</span>
          <span>{new Date(report.receivedAt).toLocaleDateString()}</span>
        </div>

        <div className="flex gap-2">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onViewDetails(report)}
            className="flex-1 py-2 px-4 rounded-xl bg-white/10 dark:bg-slate-700/50 text-blue-200 dark:text-blue-300 font-medium flex items-center justify-center gap-2 backdrop-blur-sm border border-white/20 dark:border-slate-600/30"
          >
            <Eye size={18} />
            View Details
          </motion.button>
          {!report.sentToAccountant && (
            <motion.button
              whileHover={{ scale: 1.02, boxShadow: "0 0 20px rgba(59, 130, 246, 0.5)" }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onSendToAccountant(report)}
              className="flex-1 py-2 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold flex items-center justify-center gap-2"
            >
              <Send size={18} />
              Send to Accountant
            </motion.button>
          )}
          {report.sentToAccountant && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex-1 py-2 px-4 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 font-medium flex items-center justify-center gap-2"
            >
              <Check size={18} />
              Sent
            </motion.button>
          )}
        </div>
      </div>
    </motion.div>
  )
}

// ============== Details Modal Component ==============
interface DetailsModalProps {
  isOpen: boolean
  onClose: () => void
  report: IssueReport | null
  onSendToAccountant: (report: IssueReport) => void
}

function DetailsModal({ isOpen, onClose, report, onSendToAccountant }: DetailsModalProps) {
  if (!isOpen || !report) return null

  return (
    <ModalPortal>
      <AnimatePresence>
        <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative z-[1000000] w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl bg-white dark:bg-slate-800 shadow-2xl"
          >
          <div className="p-6 bg-gradient-to-r from-slate-900 to-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center">
                  <FileText className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Issue Report Details</h2>
                  <p className="text-sm text-blue-200">
                    {report.supplier} • {report.purchaseOrderId}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-white/80 hover:bg-white/20"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-4 gap-4">
              {[
                { label: "Damaged", value: report.totalDamaged, color: "text-amber-400" },
                { label: "Expired", value: report.totalExpired, color: "text-red-400" },
                { label: "Total Value", value: `$${report.totalValue}`, color: "text-emerald-400" },
                { label: "Status", value: report.sentToAccountant ? "Sent" : "Pending", color: report.sentToAccountant ? "text-emerald-400" : "text-amber-400" },
              ].map((stat) => (
                <div key={stat.label} className="p-3 rounded-xl bg-white/10 backdrop-blur">
                  <p className="text-xs text-blue-200">{stat.label}</p>
                  <p className={`text-lg font-bold ${stat.color}`}>{stat.value}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 max-h-[50vh] overflow-y-auto space-y-4">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Affected Items</h3>
            {report.items.map((item) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-4 rounded-xl border-2 ${
                  item.damagedQuantity > 0 && item.expiredQuantity > 0
                    ? "border-red-300 bg-red-50 dark:bg-red-900/20"
                    : item.damagedQuantity > 0
                    ? "border-amber-300 bg-amber-50 dark:bg-amber-900/20"
                    : "border-red-300 bg-red-50 dark:bg-red-900/20"
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="w-16 h-16 rounded-xl bg-slate-200 dark:bg-slate-600 flex items-center justify-center flex-shrink-0">
                    <Package size={32} className="text-slate-400" />
                  </div>

                  <div className="flex-1">
                    <h4 className="font-semibold text-slate-900 dark:text-white">{item.productName}</h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {item.category} • {item.supplier}
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
                      Unit Cost: <span className="font-medium">${item.unitCost.toFixed(2)}</span>
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      Total Value: <span className="font-medium text-emerald-600">${item.totalValue.toFixed(2)}</span>
                    </p>
                  </div>

                  <div className="text-right">
                    {item.damagedQuantity > 0 && (
                      <div className="mb-2">
                        <p className="text-xs text-amber-600 dark:text-amber-400">Damaged</p>
                        <p className="text-lg font-bold text-amber-600 dark:text-amber-400">{item.damagedQuantity}</p>
                      </div>
                    )}
                    {item.expiredQuantity > 0 && (
                      <div>
                        <p className="text-xs text-red-600 dark:text-red-400">Expired</p>
                        <p className="text-lg font-bold text-red-600 dark:text-red-400">{item.expiredQuantity}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Damage Type and Returnable Info */}
                {(item.damageType || item.returnable !== undefined) && (
                  <div className="mt-3 p-3 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600">
                    <div className="flex items-center gap-4">
                      {item.damageType && (
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Damage Type</p>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                            item.damageType === 'supplier' 
                              ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300'
                              : 'bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-300'
                          }`}>
                            {item.damageType === 'supplier' ? 'Supplier Damage' : 'Warehouse Damage'}
                          </span>
                        </div>
                      )}
                      {item.returnable !== undefined && (
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Returnable</p>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                            item.returnable 
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-700 dark:bg-slate-600 dark:text-slate-300'
                          }`}>
                            {item.returnable ? '✓ Can be Returned' : '✗ Not Returnable'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {item.reason && (
                  <div className="mt-3 p-3 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600">
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Reason</p>
                    <p className="text-sm text-slate-700 dark:text-slate-300">{item.reason}</p>
                  </div>
                )}

                <div className="mt-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <User size={12} />
                  <span>{item.receivedBy}</span>
                  <span>•</span>
                  <span>{new Date(item.receivedAt).toLocaleDateString()}</span>
                  <span>•</span>
                  <span className={`px-2 py-0.5 rounded-full ${item.status === "resolved" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                    {item.status}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="p-6 bg-slate-50 dark:bg-slate-700 border-t border-slate-200 dark:border-slate-600 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="text-sm text-slate-500 dark:text-slate-400">
                {report.supplier} • {report.purchaseOrderId}
              </div>
              {report.sentAt && (
                <div className="text-sm text-emerald-600 dark:text-emerald-400">
                  Sent: {new Date(report.sentAt).toLocaleString()}
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="px-6 py-2 rounded-xl bg-slate-200 dark:bg-slate-600 text-slate-700 dark:text-slate-200 font-medium"
              >
                Close
              </button>
              {!report.sentToAccountant && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onSendToAccountant(report)}
                  className="px-6 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold flex items-center gap-2"
                >
                  <Send size={18} />
                  Send to Accountant
                </motion.button>
              )}
            </div>
          </div>
          </motion.div>
        </div>
      </AnimatePresence>
    </ModalPortal>
  )
}

// ============== Stats Cards Component ==============
function StatsCards({ reports }: { reports: IssueReport[] }) {
  const pendingReports = reports.filter(r => !r.sentToAccountant).length
  const sentReports = reports.filter(r => r.sentToAccountant).length
  const totalDamaged = reports.reduce((sum, r) => sum + r.totalDamaged, 0)
  const totalExpired = reports.reduce((sum, r) => sum + r.totalExpired, 0)
  const totalValue = reports.reduce((sum, r) => sum + r.totalValue, 0)

  const stats = [
    { label: "Pending Reports", value: pendingReports, icon: Clock, color: "from-amber-500 to-orange-500", bgColor: "from-amber-50 to-amber-100" },
    { label: "Sent to Accountant", value: sentReports, icon: Send, color: "from-blue-500 to-indigo-500", bgColor: "from-blue-50 to-blue-100" },
    { label: "Total Issues", value: totalDamaged + totalExpired, icon: AlertTriangle, color: "from-amber-500 to-red-500", bgColor: "from-amber-50 to-amber-100" },
    { label: "Total Loss Value", value: `$${totalValue}`, icon: FileText, color: "from-emerald-500 to-teal-500", bgColor: "from-emerald-50 to-emerald-100" },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {stats.map((stat, index) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          whileHover={{ y: -5, scale: 1.02 }}
          className={`relative p-6 rounded-2xl bg-gradient-to-br ${stat.bgColor} border border-white/50 dark:border-white/10 shadow-lg`}
        >
          <div className="flex items-center justify-between mb-4">
            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-lg`}>
              <stat.icon size={24} className="text-white" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{stat.label}</p>
            <p className="text-3xl font-bold text-slate-900 dark:text-white">{stat.value}</p>
          </div>
        </motion.div>
      ))}
    </div>
  )
}

// ============== Main Page Component ==============
export default function IssuesReportPage() {
  const [reports, setReports] = useState<IssueReport[]>(mockReports)
  const [selectedReport, setSelectedReport] = useState<IssueReport | null>(null)
  const [showDetailsModal, setShowDetailsModal] = useState(false)
  const [filter, setFilter] = useState<"all" | "pending" | "sent">("all")
  const [searchQuery, setSearchQuery] = useState("")

  const filteredReports = reports.filter((report) => {
    const matchesSearch = 
      report.supplier.toLowerCase().includes(searchQuery.toLowerCase()) ||
      report.purchaseOrderId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      report.id.toLowerCase().includes(searchQuery.toLowerCase())
    
    let matchesFilter = true
    if (filter === "pending") matchesFilter = !report.sentToAccountant
    else if (filter === "sent") matchesFilter = report.sentToAccountant
    
    return matchesSearch && matchesFilter
  })

  const handleViewDetails = (report: IssueReport) => {
    setSelectedReport(report)
    setShowDetailsModal(true)
  }

  const handleSendToAccountant = (report: IssueReport) => {
    setReports(prev => prev.map(r => {
      if (r.id === report.id) {
        return {
          ...r,
          sentToAccountant: true,
          sentAt: new Date().toISOString(),
        }
      }
      return r
    }))
    
    // Update selected report if it's the same one
    if (selectedReport?.id === report.id) {
      setSelectedReport(prev => prev ? {
        ...prev,
        sentToAccountant: true,
        sentAt: new Date().toISOString(),
      } : null)
    }
  }

  return (
    <div className="min-h-screen sales-page">
      <div className="p-8 md:p-12 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Link
                href="/dashboard/inventory/receive"
                className="flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                <ArrowLeft size={20} />
                Back to Receive
              </Link>
            </div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-600 bg-clip-text text-transparent dark:from-white dark:to-slate-300">
              Issues Report
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-lg mt-1">
              Track damaged and expired items from received stock
            </p>
          </div>
        </div>

        <StatsCards reports={reports} />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row gap-4"
        >
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search reports, suppliers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
            />
          </div>
          
          <div className="flex gap-2">
            {[
              { id: "all", label: "All" },
              { id: "pending", label: "Pending", icon: Clock },
              { id: "sent", label: "Sent", icon: Send },
            ].map((tab) => (
              <motion.button
                key={tab.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setFilter(tab.id as typeof filter)}
                className={`px-4 py-3 rounded-xl font-medium text-sm flex items-center gap-2 transition-all ${
                  filter === tab.id
                    ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-lg"
                    : "bg-white/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 border border-slate-200/60 dark:border-slate-600/60"
                }`}
              >
                {tab.icon && <tab.icon size={18} />}
                {tab.label}
              </motion.button>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6"
        >
          <AnimatePresence>
            {filteredReports.map((report, index) => (
              <motion.div
                key={report.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <IssueCard
                  report={report}
                  onViewDetails={handleViewDetails}
                  onSendToAccountant={handleSendToAccountant}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>

        {filteredReports.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20"
          >
            <FileText className="w-20 h-20 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-600 dark:text-slate-400 mb-2">No reports found</h3>
            <p className="text-slate-500 dark:text-slate-500">
              {searchQuery ? "Try adjusting your search" : "No issues reports match this filter"}
            </p>
          </motion.div>
        )}

        <DetailsModal
          isOpen={showDetailsModal}
          onClose={() => {
            setShowDetailsModal(false)
            setSelectedReport(null)
          }}
          report={selectedReport}
          onSendToAccountant={handleSendToAccountant}
        />
      </div>
    </div>
  )
}
