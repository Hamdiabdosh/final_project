"use client"

import { useState, useMemo } from "react"
import { motion, AnimatePresence } from "framer-motion"
import ModalPortal from "@/components/modal-portal"
import {
  ShoppingCart,
  CheckCircle,
  Clock,
  Send,
  Plus,
  X,
  ChevronDown,
  Search,
  FileText,
  DollarSign,
  Package,
  Building2,
  Tag,
  ArrowRight,
  TrendingUp,
  Users,
  Calendar,
  XCircle,
  Eye,
  MoreHorizontal,
  RefreshCw,
  Check,
  TrendingDown,
  Calculator,
  History,
  Edit2,
} from "lucide-react"

// ============== Types Matching Database Schema ==============

// Messages table - for purchase requests
export interface Message {
  message_id: number
  sender_id: number
  receiver_id: number
  subject: string
  message: string
  file_path?: string
  file_name?: string
  file_type?: string
  status: "unread" | "read"
  approved: boolean | null
  deleted_by?: number
  created_at: string
  updated_at: string
}

// Message items for purchase requests
export interface MessageItem {
  id: number
  message_id: number
  product_id: number
  product_name?: string
  category_id?: number
  category_name?: string
  description?: string
  quantity: number
  estimated_cost: number
  supplier_name?: string
  supplier_id?: number
  retail_price?: number
  wholesale_price?: number
  low_threshold?: number
  cost_price?: number
}

// Inventory Transactions table
export interface InventoryTransaction {
  transaction_id: number
  product_id: number
  branch_id: number
  type: "Purchase" | "Sale" | "Adjustment"
  quantity: number
  transaction_date: string
  performed_by: number
}

// Products table
export interface Product {
  product_id: number
  name: string
  supplier_id: number
  supplier_name?: string
  category_id: number
  category_name?: string
  cost_price: number
  retail_price: number
  wholesale_price: number
  low_threshold?: number
  image?: string
  created_by?: number
  updated_by?: number
  created_at?: string
  updated_at?: string
}

// Product Stock table
export interface ProductStock {
  stock_id: number
  product_id: number
  product_name?: string
  branch_id: number
  branch_name?: string
  stock_quantity: number
  low_threshold: number
  updated_at: string
}

// Branches table
export interface Branch {
  branch_id: number
  name: string
  location: string
  phone: string
  status: "active" | "inactive"
}

// Suppliers table
export interface Supplier {
  supplier_id: number
  name: string
  phone: string
  email: string
  address: string
}

// Categories table
export interface Category {
  category_id: number
  name: string
  description: string
}

// ============== Request Card Component ==============
interface RequestCardProps {
  message: Message
  items: MessageItem[]
  products: Product[]
  branches: Branch[]
  stock?: ProductStock[]
  onSendToManager: (id: number) => void
  onApprove: (id: number) => void
  onReject: (id: number) => void
  onRecordPurchase: (id: number) => void
  onView: (message: Message) => void
}

export function RequestCard({ message, items, products, branches, stock, onSendToManager, onApprove, onReject, onRecordPurchase, onView }: RequestCardProps) {
  const totalItems = items.length
  const totalCost = items.reduce((sum, item) => sum + (item.estimated_cost * item.quantity), 0)

  const getStatusBadge = () => {
    if (message.approved === null) {
      return { class: "bg-amber-500/20 text-amber-400 border-amber-500/30", label: "Pending", gradient: "from-amber-500 to-amber-600" }
    }
    if (message.approved) {
      return { class: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30", label: "Approved", gradient: "from-emerald-500 to-emerald-600" }
    }
    return { class: "bg-red-500/20 text-red-400 border-red-500/30", label: "Rejected", gradient: "from-red-500 to-red-600" }
  }

  const getStatusIcon = () => {
    if (message.approved === null) return Clock
    if (message.approved) return CheckCircle
    return XCircle
  }

  const getProductImage = (productId: number) => {
    const product = products.find(p => p.product_id === productId)
    return product?.image
  }

  const getProductDetails = (productId: number) => {
    return products.find(p => p.product_id === productId)
  }

  const statusBadge = getStatusBadge()
  const StatusIcon = getStatusIcon()

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5, scale: 1.02 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-3xl p-6 shadow-[0_18px_40px_rgba(2,6,23,0.35)] hover:shadow-[0_22px_46px_rgba(2,6,23,0.42)] transition-all duration-300 text-slate-100 backdrop-blur-xl cursor-pointer"
      onClick={() => onView(message)}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 bg-gradient-to-br ${statusBadge.gradient} rounded-2xl flex items-center justify-center shadow-lg`}>
            <StatusIcon size={24} className="text-white" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-100">{message.subject}</h3>
            <p className="text-sm text-slate-400">
              From User #{message.sender_id} • {new Date(message.created_at).toLocaleDateString()}
            </p>
          </div>
        </div>
        
        <span className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${statusBadge.class}`}>
          {statusBadge.label}
        </span>
      </div>

      {/* Content */}
      <div className="space-y-4 mb-4">
        <p className="text-sm text-slate-300 line-clamp-2">
          {message.message}
        </p>

        {/* Product Cards */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-400">Requested Items:</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
            {items.slice(0, 6).map((item, idx) => {
              const product = getProductDetails(item.product_id)
              const productImage = getProductImage(item.product_id)
              
              return (
                <div 
                  key={idx} 
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-800/40 border border-slate-700/30"
                >
                  {/* Product Image */}
                  <div className="w-12 h-12 rounded-xl bg-slate-700/50 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {productImage ? (
                      <img 
                        src={productImage} 
                        alt={item.product_name || "Product"}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Package size={20} className="text-slate-400" />
                    )}
                  </div>
                  
                  {/* Product Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-200 truncate">
                      {item.product_name || `Product #${item.product_id}`}
                    </p>
                    <p className="text-xs text-slate-400">
                      Qty: {item.quantity}
                    </p>
                  </div>
                </div>
              )
            })}
            {items.length > 6 && (
              <div className="col-span-full text-center py-2">
                <p className="text-xs text-slate-400">
                  +{items.length - 6} more items
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="pt-4 border-t border-slate-700/50 flex gap-2">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={(e) => { e.stopPropagation(); onView(message); }}
          className="flex-1 py-2.5 px-4 rounded-xl bg-slate-700/50 text-slate-200 text-sm font-medium border border-slate-600/30 hover:bg-slate-600/50 transition-colors"
        >
          View Details
        </motion.button>
        
        {message.approved === null && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => { e.stopPropagation(); onSendToManager(message.message_id); }}
            className="flex-1 py-2.5 px-4 rounded-xl bg-blue-500/80 hover:bg-blue-500 text-white text-sm font-semibold shadow-lg"
          >
            Send to Manager
          </motion.button>
        )}
          
          {message.approved && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.95 }}
              onClick={(e) => { e.stopPropagation(); onRecordPurchase(message.message_id); }}
              className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-500/80 hover:bg-emerald-500 text-white text-sm font-semibold shadow-lg"
            >
              Record Purchase
            </motion.button>
          )}
        </div>
    </motion.div>
  )
}

// ============== Inventory Transaction Form ==============
interface InventoryTransactionFormProps {
  isOpen: boolean
  onClose: () => void
  message: Message | null
  items: MessageItem[]
  products: Product[]
  branches: Branch[]
  suppliers: Supplier[]
  categories: Category[]
  onSubmit: (transaction: InventoryTransaction, items: MessageItem[]) => void
  transactionType?: "Purchase" | "Sale" | "Adjustment"
}

// Extended item type for editable form
interface FormItem extends MessageItem {
  productOptions: Product[]
}

export function InventoryTransactionForm({ 
  isOpen, 
  onClose, 
  message, 
  items, 
  products, 
  branches, 
  suppliers,
  categories,
  onSubmit, 
  transactionType = "Purchase" 
}: InventoryTransactionFormProps) {
  const [formItems, setFormItems] = useState<FormItem[]>([])
  const [transactionData, setTransactionData] = useState<Partial<InventoryTransaction>>({
    type: transactionType,
    transaction_date: new Date().toISOString().split("T")[0],
    performed_by: 1,
  })
  const [selectedBranch, setSelectedBranch] = useState<number | null>(null)
  const [showAddItem, setShowAddItem] = useState(false)

  // Initialize form items from message items when modal opens
  useState(() => {
    if (items.length > 0 && formItems.length === 0) {
      const initialized = items.map(item => ({
        ...item,
        productOptions: products.filter(p => p.product_id === item.product_id)
      }))
      setFormItems(initialized)
    }
  })

  const getProductOptions = (categoryId?: number) => {
    if (categoryId) {
      return products.filter(p => p.category_id === categoryId)
    }
    return products
  }

  const handleAddItem = (item: MessageItem) => {
    const newItem: FormItem = {
      ...item,
      productOptions: products.filter(p => p.product_id === item.product_id)
    }
    setFormItems(prev => [...prev, newItem])
    setShowAddItem(false)
  }

  const handleRemoveItem = (itemId: number) => {
    setFormItems(prev => prev.filter(item => item.id !== itemId))
  }

  const handleUpdateItem = (itemId: number, updates: Partial<FormItem>) => {
    setFormItems(prev => prev.map(item => 
      item.id === itemId ? { ...item, ...updates } : item
    ))
  }

  const handleProductChange = (itemId: number, productId: number) => {
    const product = products.find(p => p.product_id === productId)
    if (product) {
      handleUpdateItem(itemId, {
        product_id: productId,
        product_name: product.name,
        cost_price: product.cost_price,
        retail_price: product.retail_price,
        wholesale_price: product.wholesale_price,
        low_threshold: product.low_threshold,
        supplier_id: product.supplier_id,
        supplier_name: product.supplier_name,
        category_id: product.category_id,
        category_name: product.category_name,
      })
    }
  }

  const handleSupplierChange = (itemId: number, supplierId: number) => {
    const supplier = suppliers.find(s => s.supplier_id === supplierId)
    if (supplier) {
      handleUpdateItem(itemId, {
        supplier_id: supplierId,
        supplier_name: supplier.name,
      })
    }
  }

  const calculateSubtotal = (item: FormItem) => {
    return (item.cost_price || item.estimated_cost || 0) * item.quantity
  }

  const calculateTotal = () => {
    return formItems.reduce((sum, item) => sum + calculateSubtotal(item), 0)
  }

  const handleSubmit = () => {
    if (!message || formItems.length === 0 || !selectedBranch) return

    // Create transactions for each item
    const newTransactions: InventoryTransaction[] = formItems.map((item, index) => ({
      transaction_id: Date.now() + index,
      product_id: item.product_id,
      branch_id: selectedBranch,
      type: transactionType,
      quantity: item.quantity,
      transaction_date: transactionData.transaction_date || new Date().toISOString().split("T")[0],
      performed_by: transactionData.performed_by || 1,
    }))

    // Use first transaction as main transaction
    const mainTransaction: InventoryTransaction = {
      ...newTransactions[0],
      transaction_id: Date.now(),
    }

    onSubmit(mainTransaction, formItems)
    onClose()
    setFormItems([])
  }

  if (!isOpen || !message) return null

  return (
    <ModalPortal>
      <AnimatePresence>
        {isOpen && (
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
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="relative z-[1000000] w-full max-w-6xl max-h-[90vh] overflow-hidden rounded-xl bg-white dark:bg-slate-800 shadow-2xl"
            >
            {/* Header */}
            <div className="p-6 bg-slate-100 dark:bg-slate-700 border-b border-slate-200 dark:border-slate-600">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                    transactionType === "Purchase" 
                      ? "bg-emerald-500"
                      : transactionType === "Sale"
                        ? "bg-blue-500"
                        : "bg-amber-500"
                  }`}>
                    {transactionType === "Purchase" ? (
                      <ShoppingCart className="w-6 h-6 text-white" />
                    ) : transactionType === "Sale" ? (
                      <TrendingDown className="w-6 h-6 text-white" />
                    ) : (
                      <RefreshCw className="w-6 h-6 text-white" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                      {transactionType === "Purchase" ? "Record Purchase" : transactionType === "Sale" ? "Record Sale" : "Adjust Stock"}
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{message.subject} • {formItems.length} items</p>
                  </div>
                </div>
                
                <button
                  onClick={onClose}
                  className="w-10 h-10 rounded-lg bg-slate-200 dark:bg-slate-600 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-500"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Quick Stats */}
              <div className="mt-4 grid grid-cols-4 gap-4">
                <div className="p-3 rounded-lg bg-slate-200 dark:bg-slate-600">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Items</p>
                  <p className="text-lg font-bold text-slate-900 dark:text-white">{formItems.length}</p>
                </div>
                <div className="p-3 rounded-lg bg-emerald-100 dark:bg-emerald-900/30">
                  <p className="text-xs text-emerald-600 dark:text-emerald-400">Total Cost</p>
                  <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">${calculateTotal().toFixed(2)}</p>
                </div>
                <div className="p-3 rounded-lg bg-blue-100 dark:bg-blue-900/30">
                  <p className="text-xs text-blue-600 dark:text-blue-400">Transaction Type</p>
                  <p className="text-lg font-bold text-blue-600 dark:text-blue-400">{transactionType}</p>
                </div>
                <div className="p-3 rounded-lg bg-amber-100 dark:bg-amber-900/30">
                  <p className="text-xs text-amber-600 dark:text-amber-400">Date</p>
                  <p className="text-lg font-bold text-amber-600 dark:text-amber-400">{transactionData.transaction_date}</p>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 max-h-[50vh] overflow-y-auto space-y-4">
              {/* Branch Selection */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Branch
                  </label>
                  <select
                    value={selectedBranch || ""}
                    onChange={(e) => setSelectedBranch(parseInt(e.target.value) || null)}
                    className="w-full px-4 py-3 rounded-lg bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-900 dark:text-white"
                  >
                    <option value="">Select Branch</option>
                    {branches.filter(b => b.status === "active").map(branch => (
                      <option key={branch.branch_id} value={branch.branch_id}>
                        {branch.name} - {branch.location}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Transaction Date
                  </label>
                  <input
                    type="date"
                    value={transactionData.transaction_date || ""}
                    onChange={(e) => setTransactionData(prev => ({ ...prev, transaction_date: e.target.value }))}
                    className="w-full px-4 py-3 rounded-lg bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Items from Purchase Request */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Items from Purchase Request
                  </h3>
                </div>

                {formItems.length === 0 ? (
                  <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                    No items added yet. Add items from the purchase request below.
                  </div>
                ) : (
                  formItems.map((item, idx) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                          Item #{idx + 1}
                        </h4>
                        <button
                          onClick={() => handleRemoveItem(item.id)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <X size={18} />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                        {/* Product */}
                        <div>
                          <label className="text-xs text-slate-500 dark:text-slate-400">Product</label>
                          <select
                            value={item.product_id}
                            onChange={(e) => handleProductChange(item.id, parseInt(e.target.value))}
                            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-600 border border-slate-200 dark:border-slate-500 text-sm"
                          >
                            {getProductOptions().map(p => (
                              <option key={p.product_id} value={p.product_id}>{p.name}</option>
                            ))}
                          </select>
                        </div>

                        {/* Category */}
                        <div>
                          <label className="text-xs text-slate-500 dark:text-slate-400">Category</label>
                          <select
                            value={item.category_id || ""}
                            onChange={(e) => handleUpdateItem(item.id, { category_id: parseInt(e.target.value) })}
                            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-600 border border-slate-200 dark:border-slate-500 text-sm"
                          >
                            <option value="">Select Category</option>
                            {categories.map(cat => (
                              <option key={cat.category_id} value={cat.category_id}>{cat.name}</option>
                            ))}
                          </select>
                        </div>

                        {/* Supplier */}
                        <div>
                          <label className="text-xs text-slate-500 dark:text-slate-400">Supplier</label>
                          <select
                            value={item.supplier_id || ""}
                            onChange={(e) => handleSupplierChange(item.id, parseInt(e.target.value))}
                            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-600 border border-slate-200 dark:border-slate-500 text-sm"
                          >
                            <option value="">Select Supplier</option>
                            {suppliers.map(sup => (
                              <option key={sup.supplier_id} value={sup.supplier_id}>{sup.name}</option>
                            ))}
                          </select>
                        </div>

                        {/* Quantity */}
                        <div>
                          <label className="text-xs text-slate-500 dark:text-slate-400">Quantity</label>
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => handleUpdateItem(item.id, { quantity: parseInt(e.target.value) || 1 })}
                            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-600 border border-slate-200 dark:border-slate-500 text-sm"
                          />
                        </div>

                        {/* Cost Price */}
                        <div>
                          <label className="text-xs text-slate-500 dark:text-slate-400">Cost Price</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.cost_price || item.estimated_cost || 0}
                            onChange={(e) => handleUpdateItem(item.id, { cost_price: parseFloat(e.target.value) || 0 })}
                            className="w-full px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-700 text-sm"
                          />
                        </div>
                      </div>

                      {/* Additional Info */}
                      <div className="grid grid-cols-4 gap-3 mt-3 pt-3 border-t border-slate-200 dark:border-slate-600">
                        <div>
                          <label className="text-xs text-slate-500 dark:text-slate-400">Retail Price</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.retail_price || 0}
                            onChange={(e) => handleUpdateItem(item.id, { retail_price: parseFloat(e.target.value) || 0 })}
                            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-600 border border-slate-200 dark:border-slate-500 text-sm"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-slate-500 dark:text-slate-400">Wholesale Price</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.wholesale_price || 0}
                            onChange={(e) => handleUpdateItem(item.id, { wholesale_price: parseFloat(e.target.value) || 0 })}
                            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-600 border border-slate-200 dark:border-slate-500 text-sm"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-slate-500 dark:text-slate-400">Low Threshold</label>
                          <input
                            type="number"
                            min="0"
                            value={item.low_threshold || 0}
                            onChange={(e) => handleUpdateItem(item.id, { low_threshold: parseInt(e.target.value) || 0 })}
                            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-600 border border-slate-200 dark:border-slate-500 text-sm"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-slate-500 dark:text-slate-400">Subtotal</label>
                          <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 pt-2">
                            ${calculateSubtotal(item).toFixed(2)}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>

              {/* Add Items from Message */}
              {!showAddItem && items.filter(i => !formItems.find(f => f.id === i.id)).length > 0 && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    const remainingItems = items.filter(i => !formItems.find(f => f.id === i.id))
                    remainingItems.forEach(item => handleAddItem(item))
                  }}
                  className="w-full py-3 rounded-lg bg-blue-600 text-white font-semibold"
                >
                  Add All Items from Request
                </motion.button>
              )}

              {showAddItem && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600">
                  <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                    Add Item from Purchase Request
                  </h4>
                  <div className="space-y-2">
                    {items.filter(i => !formItems.find(f => f.id === i.id)).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-3 rounded-lg bg-white dark:bg-slate-600 border border-slate-200 dark:border-slate-500"
                      >
                        <div>
                          <p className="text-sm font-medium text-slate-900 dark:text-white">{item.product_name}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">Qty: {item.quantity} • ${item.estimated_cost.toFixed(2)}</p>
                        </div>
                        <button
                          onClick={() => handleAddItem(item)}
                          className="px-3 py-1 rounded-lg bg-blue-600 text-white text-sm"
                        >
                          Add
                        </button>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={() => setShowAddItem(false)}
                    className="mt-3 text-sm text-slate-500 hover:text-slate-700"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-6 bg-slate-50 dark:bg-slate-700 border-t border-slate-200 dark:border-slate-600 flex items-center justify-between">
              <div className="text-slate-600 dark:text-slate-400">
                {formItems.length} products • Total: <span className="font-bold text-emerald-600 dark:text-emerald-400">${calculateTotal().toFixed(2)}</span>
              </div>
              <div className="flex gap-3">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-slate-200 dark:bg-slate-600 text-slate-700 dark:text-slate-200 font-medium"
                >
                  Cancel
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleSubmit}
                  disabled={formItems.length === 0 || !selectedBranch}
                  className={`px-6 py-2 rounded-lg text-white font-bold ${
                    transactionType === "Purchase"
                      ? "bg-emerald-600"
                      : transactionType === "Sale"
                        ? "bg-blue-600"
                        : "bg-amber-600"
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  Submit {transactionType}
                </motion.button>
              </div>
            </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </ModalPortal>
  )
}

// ============== Request Details Modal ==============
interface RequestDetailsModalProps {
  isOpen: boolean
  onClose: () => void
  message: Message | null
  items: MessageItem[]
  products: Product[]
  branches: Branch[]
  onApprove?: (id: number) => void
  onReject?: (id: number) => void
  showActions?: boolean
}

export function RequestDetailsModal({ 
  isOpen, 
  onClose, 
  message, 
  items, 
  products, 
  branches,
  onApprove, 
  onReject,
  showActions = false 
}: RequestDetailsModalProps) {
  const totalCost = items.reduce((sum, item) => sum + (item.estimated_cost * item.quantity), 0)

  const getProductDetails = (productId: number) => {
    return products.find(p => p.product_id === productId)
  }

  const getBranchName = (branchId: number) => {
    return branches.find(b => b.branch_id === branchId)?.name || "Not specified"
  }

  if (!isOpen || !message) return null

  return (
    <ModalPortal>
      <AnimatePresence>
        {isOpen && (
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
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="relative z-[1000000] w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-xl bg-white dark:bg-slate-800 shadow-2xl"
            >
            {/* Header */}
            <div className="p-6 bg-slate-100 dark:bg-slate-700 border-b border-slate-200 dark:border-slate-600">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">{message.subject}</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    From User #{message.sender_id} • {new Date(message.created_at).toLocaleDateString()}
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="w-10 h-10 rounded-lg bg-slate-200 dark:bg-slate-600 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-500"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 max-h-[60vh] overflow-y-auto space-y-6">
              {/* Message */}
              <div>
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Description</h3>
                <p className="text-slate-600 dark:text-slate-400">{message.message}</p>
              </div>

              {/* Status */}
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Status:</span>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  message.approved === null 
                    ? "bg-amber-100 text-amber-700"
                    : message.approved 
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-red-100 text-red-700"
                }`}>
                  {message.approved === null ? "Pending" : message.approved ? "Approved" : "Rejected"}
                </span>
              </div>

              {/* Items Table */}
              <div>
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                  Requested Items ({items.length})
                </h3>
                <div className="rounded-xl border border-slate-200 dark:border-slate-600 overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-slate-50 dark:bg-slate-700">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300">Product</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300">Category</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300">Supplier</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300">Qty</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300">Unit Cost</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-600">
                      {items.map((item, idx) => {
                        const product = getProductDetails(item.product_id)
                        return (
                          <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg bg-slate-200 dark:bg-slate-600 flex items-center justify-center overflow-hidden">
                                  {product?.image ? (
                                    <img src={product.image} alt="" className="w-full h-full object-cover" />
                                  ) : (
                                    <Package size={18} className="text-slate-400" />
                                  )}
                                </div>
                                <span className="text-sm font-medium text-slate-900 dark:text-white">
                                  {item.product_name || `Product #${item.product_id}`}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                              {item.category_name || "-"}
                            </td>
                            <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                              {item.supplier_name || "-"}
                            </td>
                            <td className="px-4 py-3 text-sm font-medium text-slate-900 dark:text-white">
                              {item.quantity}
                            </td>
                            <td className="px-4 py-3 text-sm text-emerald-600 dark:text-emerald-400">
                              ${(item.estimated_cost || 0).toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                              ${(item.estimated_cost * item.quantity).toFixed(2)}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                    <tfoot className="bg-slate-50 dark:bg-slate-700">
                      <tr>
                        <td colSpan={5} className="px-4 py-3 text-right text-sm font-semibold text-slate-700 dark:text-slate-300">
                          Total Cost:
                        </td>
                        <td className="px-4 py-3 text-lg font-bold text-emerald-600 dark:text-emerald-400">
                          ${totalCost.toFixed(2)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-6 bg-slate-50 dark:bg-slate-700 border-t border-slate-200 dark:border-slate-600 flex items-center justify-between">
              <div className="text-sm text-slate-500 dark:text-slate-400">
                Created: {new Date(message.created_at).toLocaleString()}
              </div>
              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-slate-200 dark:bg-slate-600 text-slate-700 dark:text-slate-200 font-medium"
                >
                  Close
                </button>
                {showActions && message.approved === null && (
                  <>
                    {onReject && (
                      <button
                        onClick={() => {
                          onReject(message.message_id)
                          onClose()
                        }}
                        className="px-4 py-2 rounded-lg bg-red-600 text-white font-medium"
                      >
                        Reject
                      </button>
                    )}
                    {onApprove && (
                      <button
                        onClick={() => {
                          onApprove(message.message_id)
                          onClose()
                        }}
                        className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-medium"
                      >
                        Approve
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </ModalPortal>
  )
}

// ============== Stats Cards Component ==============
interface StatsCardsProps {
  pending: number
  approved: number
  transactions: number
  total: number
  transactionType?: "Purchase" | "Sale" | "Adjustment"
}

export function StatsCards({ pending, approved, transactions, total, transactionType = "Purchase" }: StatsCardsProps) {
  const stats = [
    { label: "Total Requests", value: total, icon: FileText, gradient: "from-blue-500 to-blue-600" },
    { label: "Pending Approval", value: pending, icon: Clock, gradient: "from-amber-500 to-amber-600" },
    { label: "Approved", value: approved, icon: CheckCircle, gradient: "from-emerald-500 to-emerald-600" },
    { label: `Total ${transactionType}s`, value: transactions, icon: ShoppingCart, gradient: "from-purple-500 to-purple-600" },
  ]

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
    >
      {stats.map((stat, index) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          whileHover={{ y: -5, scale: 1.02 }}
          className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-3xl p-6 shadow-[0_18px_40px_rgba(2,6,23,0.35)] hover:shadow-[0_22px_46px_rgba(2,6,23,0.42)] transition-all duration-300 text-slate-100 backdrop-blur-xl"
        >
          <div className="flex items-center justify-between mb-4">
            <div className={`w-12 h-12 bg-gradient-to-br ${stat.gradient} rounded-2xl flex items-center justify-center shadow-lg`}>
              <stat.icon size={24} className="text-white" />
            </div>
            <div className={`flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r ${stat.gradient} text-white text-xs font-semibold`}>
              <TrendingUp size={12} />
              {stat.value}
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-slate-300 text-sm font-medium">{stat.label}</p>
            <p className="text-3xl font-bold text-slate-100">{stat.value}</p>
          </div>
        </motion.div>
      ))}
    </motion.div>
  )
}

// ============== Transaction History Component ==============
interface TransactionHistoryProps {
  transactions: InventoryTransaction[]
  products: Product[]
  branches: Branch[]
}

export function TransactionHistory({ transactions, products, branches }: TransactionHistoryProps) {
  const getProductName = (productId: number) => {
    return products.find(p => p.product_id === productId)?.name || `Product #${productId}`
  }

  const getBranchName = (branchId: number) => {
    return branches.find(b => b.branch_id === branchId)?.name || `Branch #${branchId}`
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-12"
    >
      <h2 className="text-2xl font-bold text-slate-100 mb-6 flex items-center gap-3">
        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
          <History size={20} className="text-white" />
        </div>
        Recent Transactions
      </h2>
      
      <div className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-3xl overflow-hidden shadow-[0_18px_40px_rgba(2,6,23,0.35)] backdrop-blur-xl">
        <table className="w-full">
          <thead className="bg-slate-800/50">
            <tr>
              <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Transaction ID</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Type</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Product</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Branch</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Quantity</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50">
            {transactions.slice(-10).reverse().map((transaction) => (
              <tr key={transaction.transaction_id} className="hover:bg-slate-800/30">
                <td className="px-6 py-4 text-slate-300">#{transaction.transaction_id}</td>
                <td className="px-6 py-4">
                  <span className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                    transaction.type === "Purchase" 
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" 
                      : transaction.type === "Sale"
                        ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                        : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                  }`}>
                    {transaction.type}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{getProductName(transaction.product_id)}</td>
                <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{getBranchName(transaction.branch_id)}</td>
                <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{transaction.quantity}</td>
                <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{new Date(transaction.transaction_date).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        
        {transactions.length === 0 && (
          <div className="text-center py-12">
            <History className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-slate-500 dark:text-slate-400">No transactions yet</p>
          </div>
        )}
      </div>
    </motion.div>
  )
}
