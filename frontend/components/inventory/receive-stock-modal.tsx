"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  X,
  Package,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Edit2,
  Save,
  ArrowRight,
  Minus,
  Plus,
  Info,
  ShieldAlert,
} from "lucide-react"

interface ReceiptItem {
  stock_receipt_item_id: number
  product_name: string
  variant_name?: string
  expected_quantity: number
  received_quantity: number
  damaged_quantity: number
  missing_quantity: number
  condition_status: "good" | "damaged" | "missing" | "partial"
  unit_cost?: number
  notes?: string
}

interface ReceiptSummary {
  totalExpected: number
  totalReceived: number
  totalDamaged: number
  totalMissing: number
  goodItems: number
  damagedItems: number
  partialItems: number
}

interface ReceiveStockModalProps {
  isOpen: boolean
  onClose: () => void
  receiptId: number
  receiptNumber: string
  supplierName: string
  items: ReceiptItem[]
  onSave: (updatedItems: ReceiptItem[], notes: string) => Promise<void>
  onAccept: (items: ReceiptItem[], notes: string) => Promise<void>
  onReject: (reason: string) => Promise<void>
}

export function ReceiveStockModal({
  isOpen,
  onClose,
  receiptId,
  receiptNumber,
  supplierName,
  items: initialItems,
  onSave,
  onAccept,
  onReject,
}: ReceiveStockModalProps) {
  const [items, setItems] = useState<ReceiptItem[]>(initialItems)
  const [notes, setNotes] = useState("")
  const [editMode, setEditMode] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [rejectReason, setRejectReason] = useState("")
  const [activeTab, setActiveTab] = useState<"inspect" | "summary">("inspect")

  useEffect(() => {
    setItems(initialItems)
  }, [initialItems])

  const summary: ReceiptSummary = {
    totalExpected: items.reduce((sum, item) => sum + item.expected_quantity, 0),
    totalReceived: items.reduce((sum, item) => sum + item.received_quantity, 0),
    totalDamaged: items.reduce((sum, item) => sum + item.damaged_quantity, 0),
    totalMissing: items.reduce((sum, item) => sum + item.missing_quantity, 0),
    goodItems: items.filter((i) => i.condition_status === "good").length,
    damagedItems: items.filter((i) => i.condition_status === "damaged").length,
    partialItems: items.filter((i) => i.condition_status === "partial").length,
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-ET", {
      style: "currency",
      currency: "ETB",
    }).format(amount)
  }

  const updateItem = (itemId: number, updates: Partial<ReceiptItem>) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.stock_receipt_item_id === itemId) {
          const updated = { ...item, ...updates }

          // Auto-calculate condition status
          if (updated.received_quantity !== undefined) {
            const good = updated.received_quantity - (updated.damaged_quantity || 0)
            if ((updated.damaged_quantity || 0) > 0 && (updated.missing_quantity || 0) > 0) {
              updated.condition_status = "partial"
            } else if ((updated.damaged_quantity || 0) > 0) {
              updated.condition_status = "damaged"
            } else if ((updated.missing_quantity || 0) > 0 || updated.received_quantity < updated.expected_quantity) {
              updated.condition_status = "partial"
            } else {
              updated.condition_status = "good"
            }
          }

          return updated
        }
        return item
      })
    )
  }

  const handleAccept = async () => {
    setSaving(true)
    try {
      await onAccept(items, notes)
      onClose()
    } finally {
      setSaving(false)
    }
  }

  const handleReject = async () => {
    if (!rejectReason.trim()) return

    setSaving(true)
    try {
      await onReject(rejectReason)
      onClose()
    } finally {
      setSaving(false)
    }
  }

  const handleSaveProgress = async () => {
    setSaving(true)
    try {
      await onSave(items, notes)
      setEditMode(null)
    } finally {
      setSaving(false)
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-4 md:inset-8 bg-card border border-border rounded-xl z-50 overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center">
                  <Package size={20} className="text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                    Receive Stock - {receiptNumber}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400">Supplier: {supplierName}</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-muted rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-slate-200 dark:border-slate-700">
              <button
                onClick={() => setActiveTab("inspect")}
                className={`flex-1 px-6 py-3 text-sm font-medium transition-colors ${
                  activeTab === "inspect"
                    ? "text-purple-600 dark:text-purple-400 border-b-2 border-purple-600"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <div className="flex items-center justify-center gap-2">
                  <Edit2 size={16} />
                  Inspect Items ({items.length})
                </div>
              </button>
              <button
                onClick={() => setActiveTab("summary")}
                className={`flex-1 px-6 py-3 text-sm font-medium transition-colors ${
                  activeTab === "summary"
                    ? "text-purple-600 dark:text-purple-400 border-b-2 border-purple-600"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <div className="flex items-center justify-center gap-2">
                  <Info size={16} />
                  Summary
                </div>
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {activeTab === "inspect" ? (
                <div className="space-y-4">
                  {items.map((item, idx) => (
                    <motion.div
                      key={item.stock_receipt_item_id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className={`bg-slate-50 dark:bg-slate-800 rounded-xl p-4 border ${
                        item.condition_status === "damaged"
                          ? "border-red-300 dark:border-red-700"
                          : item.condition_status === "partial"
                          ? "border-orange-300 dark:border-orange-700"
                          : "border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <span className="text-lg font-semibold text-slate-900 dark:text-white">
                            {item.product_name}
                            {item.variant_name ? ` • ${item.variant_name}` : ""}
                          </span>
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              item.condition_status === "good"
                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                                : item.condition_status === "damaged"
                                ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                                : "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400"
                            }`}
                          >
                            {item.condition_status === "good"
                              ? "Good"
                              : item.condition_status === "damaged"
                              ? "Damaged"
                              : "Partial"}
                          </span>
                        </div>
                        <button
                          onClick={() =>
                            setEditMode(editMode === item.stock_receipt_item_id ? null : item.stock_receipt_item_id)
                          }
                          className="text-sm text-purple-600 dark:text-purple-400 hover:underline"
                        >
                          {editMode === item.stock_receipt_item_id ? "Cancel" : "Edit"}
                        </button>
                      </div>

                      {/* Summary Row */}
                      <div className="grid grid-cols-4 gap-4 mb-4">
                        <div className="text-center">
                          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Expected</p>
                          <p className="text-lg font-semibold text-slate-900 dark:text-white">
                            {item.expected_quantity}
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Received</p>
                          <p className="text-lg font-semibold text-slate-900 dark:text-white">
                            {item.received_quantity}
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Damaged</p>
                          <p className={`text-lg font-semibold ${
                            item.damaged_quantity > 0 ? "text-red-600 dark:text-red-400" : "text-slate-900 dark:text-white"
                          }`}>
                            {item.damaged_quantity}
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Missing</p>
                          <p className={`text-lg font-semibold ${
                            item.missing_quantity > 0 ? "text-orange-600 dark:text-orange-400" : "text-slate-900 dark:text-white"
                          }`}>
                            {item.missing_quantity}
                          </p>
                        </div>
                      </div>

                      {/* Edit Form */}
                      <AnimatePresence>
                        {editMode === item.stock_receipt_item_id && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="border-t border-slate-200 dark:border-slate-700 pt-4 mt-4"
                          >
                            <div className="grid grid-cols-3 gap-4 mb-4">
                              <div>
                                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                                  Received Quantity
                                </label>
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() =>
                                      updateItem(item.stock_receipt_item_id, {
                                        received_quantity: Math.max(0, item.received_quantity - 1),
                                      })
                                    }
                                    className="p-2 bg-slate-200 dark:bg-slate-700 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-600"
                                  >
                                    <Minus size={16} />
                                  </button>
                                  <input
                                    type="number"
                                    value={item.received_quantity}
                                    onChange={(e) =>
                                      updateItem(item.stock_receipt_item_id, {
                                        received_quantity: parseInt(e.target.value) || 0,
                                      })
                                    }
                                    className="w-20 px-3 py-2 text-center border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800"
                                  />
                                  <button
                                    onClick={() =>
                                      updateItem(item.stock_receipt_item_id, {
                                        received_quantity: item.received_quantity + 1,
                                      })
                                    }
                                    className="p-2 bg-slate-200 dark:bg-slate-700 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-600"
                                  >
                                    <Plus size={16} />
                                  </button>
                                </div>
                              </div>
                              <div>
                                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                                  Damaged Quantity
                                </label>
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() =>
                                      updateItem(item.stock_receipt_item_id, {
                                        damaged_quantity: Math.max(0, item.damaged_quantity - 1),
                                      })
                                    }
                                    className="p-2 bg-slate-200 dark:bg-slate-700 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-600"
                                  >
                                    <Minus size={16} />
                                  </button>
                                  <input
                                    type="number"
                                    value={item.damaged_quantity}
                                    onChange={(e) =>
                                      updateItem(item.stock_receipt_item_id, {
                                        damaged_quantity: parseInt(e.target.value) || 0,
                                      })
                                    }
                                    className="w-20 px-3 py-2 text-center border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800"
                                  />
                                  <button
                                    onClick={() =>
                                      updateItem(item.stock_receipt_item_id, {
                                        damaged_quantity: item.damaged_quantity + 1,
                                      })
                                    }
                                    className="p-2 bg-slate-200 dark:bg-slate-700 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-600"
                                  >
                                    <Plus size={16} />
                                  </button>
                                </div>
                              </div>
                              <div>
                                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                                  Missing Quantity
                                </label>
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() =>
                                      updateItem(item.stock_receipt_item_id, {
                                        missing_quantity: Math.max(0, item.missing_quantity - 1),
                                      })
                                    }
                                    className="p-2 bg-slate-200 dark:bg-slate-700 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-600"
                                  >
                                    <Minus size={16} />
                                  </button>
                                  <input
                                    type="number"
                                    value={item.missing_quantity}
                                    onChange={(e) =>
                                      updateItem(item.stock_receipt_item_id, {
                                        missing_quantity: parseInt(e.target.value) || 0,
                                      })
                                    }
                                    className="w-20 px-3 py-2 text-center border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800"
                                  />
                                  <button
                                    onClick={() =>
                                      updateItem(item.stock_receipt_item_id, {
                                        missing_quantity: item.missing_quantity + 1,
                                      })
                                    }
                                    className="p-2 bg-slate-200 dark:bg-slate-700 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-600"
                                  >
                                    <Plus size={16} />
                                  </button>
                                </div>
                              </div>
                            </div>
                            <div>
                              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                                Notes for this item
                              </label>
                              <textarea
                                value={item.notes || ""}
                                onChange={(e) =>
                                  updateItem(item.stock_receipt_item_id, { notes: e.target.value })
                                }
                                placeholder="Add notes about condition, damage details, etc."
                                rows={2}
                                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-sm"
                              />
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Summary Stats */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-4 text-center">
                      <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                        {summary.totalReceived - summary.totalDamaged}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">Good Items</p>
                    </div>
                    <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-4 text-center">
                      <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                        {summary.totalDamaged}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">Damaged</p>
                    </div>
                    <div className="bg-orange-50 dark:bg-orange-900/20 rounded-xl p-4 text-center">
                      <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                        {summary.totalMissing}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">Missing</p>
                    </div>
                    <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 text-center">
                      <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                        {summary.totalExpected}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">Expected</p>
                    </div>
                  </div>

                  {/* Variance */}
                  <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Variance Summary</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-slate-600 dark:text-slate-400">Expected Total</span>
                        <span className="font-medium text-slate-900 dark:text-white">
                          {summary.totalExpected} items
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600 dark:text-slate-400">Actually Received</span>
                        <span className="font-medium text-slate-900 dark:text-white">
                          {summary.totalReceived} items
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600 dark:text-slate-400">Damaged</span>
                        <span className="font-medium text-red-600 dark:text-red-400">
                          -{summary.totalDamaged} items
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600 dark:text-slate-400">Missing</span>
                        <span className="font-medium text-orange-600 dark:text-orange-400">
                          -{summary.totalMissing} items
                        </span>
                      </div>
                      <div className="border-t border-slate-200 dark:border-slate-700 pt-3">
                        <div className="flex justify-between">
                          <span className="font-medium text-slate-900 dark:text-white">Net Variance</span>
                          <span
                            className={`font-bold ${
                              summary.totalReceived - summary.totalDamaged === summary.totalExpected
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-orange-600 dark:text-orange-400"
                            }`}
                          >
                            {summary.totalReceived - summary.totalDamaged} / {summary.totalExpected}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Notes */}
                  <div>
                    <label className="block text-sm font-medium mb-2 text-slate-900 dark:text-white">
                      Overall Notes
                    </label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Add any overall notes about this receipt..."
                      rows={3}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between p-6 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleSaveProgress}
                disabled={saving}
                className="flex items-center gap-2 px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-medium hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors disabled:opacity-50"
              >
                <Save size={18} />
                Save Progress
              </motion.button>

              <div className="flex items-center gap-3">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowRejectModal(true)}
                  disabled={saving}
                  className="flex items-center gap-2 px-4 py-2 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-xl font-medium hover:bg-red-200 dark:hover:bg-red-900/50 transition-colors disabled:opacity-50"
                >
                  <XCircle size={18} />
                  Deny
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleAccept}
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-xl font-medium hover:from-purple-600 hover:to-purple-700 transition-all duration-200 disabled:opacity-50"
                >
                  <CheckCircle size={18} />
                  Accept Stock
                </motion.button>
              </div>
            </div>
          </motion.div>

          {/* Reject Confirmation Modal */}
          <AnimatePresence>
            {showRejectModal && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 bg-black/50 z-50"
                  onClick={() => setShowRejectModal(false)}
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="fixed inset-4 md:inset-8 lg:inset-1/4 bg-card border border-border rounded-xl z-50 overflow-hidden flex flex-col max-w-xl mx-auto"
                >
                  <div className="flex items-center justify-between p-6 border-b border-border">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-xl flex items-center justify-center">
                        <XCircle size={20} className="text-red-600 dark:text-red-400" />
                      </div>
                      <div>
                        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Deny Stock Receipt</h2>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                          Receipt: {receiptNumber}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setShowRejectModal(false)}
                      className="p-2 hover:bg-muted rounded-lg transition-colors"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-6">
                    <div className="space-y-4">
                      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
                        <div className="flex items-start gap-3">
                          <ShieldAlert size={20} className="text-red-600 dark:text-red-400 mt-0.5" />
                          <div>
                            <p className="text-sm text-red-700 dark:text-red-300 font-medium">
                              This will reject the entire shipment
                            </p>
                            <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                              The request will be returned to the accountant for review. All inventory levels will remain unchanged.
                            </p>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium mb-2 text-slate-900 dark:text-white">
                          Denial Reason <span className="text-red-500">*</span>
                        </label>
                        <textarea
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Please provide a detailed reason for rejecting this shipment..."
                          rows={4}
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-4 p-6 border-t border-slate-200 dark:border-slate-700">
                    <button
                      onClick={() => setShowRejectModal(false)}
                      className="px-6 py-2 border border-slate-200 dark:border-slate-600 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-slate-700 dark:text-slate-300"
                    >
                      Cancel
                    </button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleReject}
                      disabled={!rejectReason.trim() || saving}
                      className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl font-medium hover:from-red-600 hover:to-red-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <XCircle size={18} />
                      Confirm Denial
                    </motion.button>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </>
      )}
    </AnimatePresence>
  )
}
