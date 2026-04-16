"use client"

import { useState, useMemo, useEffect, useRef } from "react"
import { createPortal } from "react-dom"
import { motion, AnimatePresence } from "framer-motion"
import {
  Search,
  Filter,
  Plus,
  AlertTriangle,
  Package,
  ChevronDown,
  X,
  Eye,
  ShoppingCart,
  Building2,
  Tag,
  ArrowUpRight,
  ArrowDownRight,
  Image as ImageIcon,
} from "lucide-react"

// ============== Types ==============
export interface InventoryProduct {
  product_id: number
  name: string
  supplier_id: number
  supplier_name?: string
  category_id: number
  category_name?: string
  branch_id?: number
  cost_price: number
  retail_price: number
  wholesale_price: number
  stock_quantity?: number
  low_threshold?: number
  total_stock?: number
  variant_count?: number
  variant_low_stock?: boolean
  has_variants?: boolean
  image?: string
  card_image?: string
  image_url?: string
  variants?: InventoryVariant[]
}

export interface InventoryVariant {
  variant_id: number
  name?: string
  sku?: string
  cost_price?: number
  stock_quantity?: number
  low_threshold?: number
  retail_price?: number
  wholesale_price?: number
  retail_max_quantity?: number
  wholesale_max_quantity?: number
  branch_id?: number
  barcode?: string
  expiry_date?: string
  description?: string
  image?: string
  attributes?: Array<{
    attribute_name?: string
    attribute_value?: string
    custom_value?: string
  }>
}

export interface StockItem {
  stock_id: number
  product_id: number
  branch_id: number
  branch_name?: string
  stock_quantity: number
  low_threshold: number
  category_id: number
  category_name?: string
  name: string
  description?: string
  image_url?: string
}

export interface PurchaseRequestItem {
  id: string
  product_id: number
  variant_id?: number
  variant_name?: string
  variant_options?: InventoryVariant[]
  product_name: string
  category_name?: string
  branch_id?: number
  current_quantity: number
  low_threshold: number
  requested_quantity: number
  supplier_id?: number
  supplier_name?: string
  description?: string
  image_url?: string
}

export interface NewProductForm {
  name: string
  category_id: number | null
  category_name?: string
  supplier_id: number | null
  cost_price: number
  retail_price: number
  wholesale_price: number
  description: string
}

interface CategoryDropdownProps {
  categories: string[]
  selectedCategory: string | null
  onSelect: (category: string | null) => void
}

// ============== New Category Modal ==============
interface NewCategoryModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (categoryName: string) => void
}

function NewCategoryModal({ isOpen, onClose, onSubmit }: NewCategoryModalProps) {
  const [categoryName, setCategoryName] = useState("")

  const handleSubmit = () => {
    if (categoryName.trim()) {
      onSubmit(categoryName.trim())
      setCategoryName("")
      onClose()
    }
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/40 backdrop-blur-sm"
          onClick={onClose}
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-md p-6 rounded-2xl bg-white dark:bg-gray-800 shadow-2xl"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">Add New Category</h3>
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={onClose}
              className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              <X className="w-5 h-5 text-gray-600 dark:text-gray-300" />
            </motion.button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Category Name
              </label>
              <input
                type="text"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                placeholder="Enter category name"
                className="w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-200 dark:focus:ring-gray-600"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onClose}
                className="flex-1 py-3 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                Cancel
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleSubmit}
                disabled={!categoryName.trim()}
                className="flex-1 py-3 rounded-xl bg-gray-900 dark:bg-gray-700 text-white font-medium hover:bg-gray-800 dark:hover:bg-gray-600 disabled:opacity-50 transition-colors"
              >
                Add Category
              </motion.button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}

// ============== New Product Modal ==============
interface NewProductModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (product: NewProductForm) => void
  categories: { id: number; name: string }[]
  suppliers: { id: number; name: string }[]
}

function NewProductModal({ isOpen, onClose, onSubmit, categories, suppliers }: NewProductModalProps) {
  const [form, setForm] = useState<NewProductForm>({
    name: "",
    category_id: null,
    category_name: "",
    supplier_id: null,
    cost_price: 0,
    retail_price: 0,
    wholesale_price: 0,
    description: "",
  })

  const handleSubmit = () => {
    if (form.name.trim() && form.category_id && form.supplier_id) {
      onSubmit(form)
      setForm({
        name: "",
        category_id: null,
        category_name: "",
        supplier_id: null,
        cost_price: 0,
        retail_price: 0,
        wholesale_price: 0,
        description: "",
      })
      onClose()
    }
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/40 backdrop-blur-sm"
          onClick={onClose}
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 rounded-2xl bg-white dark:bg-gray-800 shadow-2xl"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">Add New Product</h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Request a new product to be added based on customer demand</p>
            </div>
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={onClose}
              className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              <X className="w-5 h-5 text-gray-600 dark:text-gray-300" />
            </motion.button>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Product Name *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Enter product name"
                  className="w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-200 dark:focus:ring-gray-600"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Category *
                </label>
                <select
                  value={form.category_id || ""}
                  onChange={(e) => setForm({ ...form, category_id: parseInt(e.target.value) || null })}
                  className="w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-200 dark:focus:ring-gray-600"
                >
                  <option value="">Select category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Supplier *
                </label>
                <select
                  value={form.supplier_id || ""}
                  onChange={(e) => setForm({ ...form, supplier_id: parseInt(e.target.value) || null })}
                  className="w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-200 dark:focus:ring-gray-600"
                >
                  <option value="">Select supplier</option>
                  {suppliers.map((sup) => (
                    <option key={sup.id} value={sup.id}>{sup.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Cost Price
                </label>
                <input
                  type="number"
                  value={form.cost_price || ""}
                  onChange={(e) => setForm({ ...form, cost_price: parseFloat(e.target.value) || 0 })}
                  placeholder="0.00"
                  className="w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-200 dark:focus:ring-gray-600"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Retail Price
                </label>
                <input
                  type="number"
                  value={form.retail_price || ""}
                  onChange={(e) => setForm({ ...form, retail_price: parseFloat(e.target.value) || 0 })}
                  placeholder="0.00"
                  className="w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-200 dark:focus:ring-gray-600"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Wholesale Price
                </label>
                <input
                  type="number"
                  value={form.wholesale_price || ""}
                  onChange={(e) => setForm({ ...form, wholesale_price: parseFloat(e.target.value) || 0 })}
                  placeholder="0.00"
                  className="w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-200 dark:focus:ring-gray-600"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Description / Reason for Request
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Explain why this product should be added (e.g., customer demand, market trend, etc.)"
                  rows={3}
                  className="w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-200 dark:focus:ring-gray-600 resize-none"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onClose}
                className="flex-1 py-3 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                Cancel
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleSubmit}
                disabled={!form.name.trim() || !form.category_id || !form.supplier_id}
                className="flex-1 py-3 rounded-xl bg-gray-900 dark:bg-gray-700 text-white font-medium hover:bg-gray-800 dark:hover:bg-gray-600 disabled:opacity-50 transition-colors"
              >
                Submit Product Request
              </motion.button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}

// ============== Category Dropdown ==============
function CategoryDropdown({ categories, selectedCategory, onSelect }: CategoryDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="relative">
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => setIsOpen(!isOpen)}
        className="px-4 py-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 font-medium text-sm flex items-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all shadow-sm"
      >
        <Filter className="w-4 h-4" />
        {selectedCategory || "All Categories"}
        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute top-full left-0 mt-2 w-56 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-lg z-20 overflow-hidden"
            >
              <button
                onClick={() => {
                  onSelect(null)
                  setIsOpen(false)
                }}
                className={`w-full px-4 py-3 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                  !selectedCategory ? "text-gray-900 dark:text-white font-medium bg-gray-50 dark:bg-gray-700" : "text-gray-600 dark:text-gray-300"
                }`}
              >
                All Categories
              </button>
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => {
                    onSelect(category)
                    setIsOpen(false)
                  }}
                  className={`w-full px-4 py-3 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                    selectedCategory === category ? "text-gray-900 dark:text-white font-medium bg-gray-50 dark:bg-gray-700" : "text-gray-600 dark:text-gray-300"
                  }`}
                >
                  {category}
                </button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

// ============== Product Image Component ==============
interface ProductImageProps {
  image_url?: string
  name: string
  size?: "sm" | "md" | "lg"
  showBadge?: boolean
  isLowStock?: boolean
}

function ProductImage({ image_url, name, size = "md", showBadge = false, isLowStock = false }: ProductImageProps) {
  const sizes = {
    sm: "w-12 h-12",
    md: "w-16 h-16",
    lg: "w-20 h-20",
  }

  const iconSizes = {
    sm: "w-5 h-5",
    md: "w-7 h-7",
    lg: "w-9 h-9",
  }

  return (
    <div className={`relative ${sizes[size]} rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-700 flex-shrink-0 group`}>
      {image_url ? (
        <img src={image_url} alt={name} className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center">
          <ImageIcon className={`${iconSizes[size]} text-gray-300 dark:text-gray-500`} />
        </div>
      )}

      {showBadge && isLowStock && (
        <motion.div
          animate={{
            scale: [1, 1.1, 1],
            opacity: [0.8, 1, 0.8],
          }}
          transition={{ duration: 2, repeat: Infinity }}
          className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-red-500 shadow-sm"
        />
      )}

      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
    </div>
  )
}

// ============== Low Stock Alert Banner ==============
interface LowStockBannerProps {
  items: Array<{
    product_id: number
    name: string
    current_quantity: number
    low_threshold: number
    category_name?: string
  }>
  onItemClick?: (item: any) => void
}

export function LowStockBanner({ items, onItemClick }: LowStockBannerProps) {
  const criticalItems = items.filter((item) => item.current_quantity <= item.low_threshold * 0.5)
  const warningItems = items.filter(
    (item) => item.current_quantity > item.low_threshold * 0.5 && item.current_quantity <= item.low_threshold
  )

  if (items.length === 0) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-xl border p-4 mb-6 ${
        criticalItems.length > 0
          ? "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800"
          : "bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800"
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`p-2 rounded-lg ${
            criticalItems.length > 0 ? "bg-red-100 dark:bg-red-900/30" : "bg-amber-100 dark:bg-amber-900/30"
          }`}
        >
          <AlertTriangle
            className={`w-5 h-5 ${
              criticalItems.length > 0 ? "text-red-600 dark:text-red-400" : "text-amber-600 dark:text-amber-400"
            }`}
          />
        </div>

        <div className="flex-1">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-900 dark:text-white">
              {criticalItems.length > 0 ? "Critical Stock Alert!" : "Low Stock Warning"}
            </h3>
            <span
              className={`text-xs px-3 py-1 rounded-full font-medium ${
                criticalItems.length > 0
                  ? "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300"
                  : "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300"
              }`}
            >
              {items.length} items need attention
            </span>
          </div>

          {/* Scrollable Items List */}
          <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
            {items.map((item, index) => (
              <motion.button
                key={item.product_id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.03 }}
                onClick={() => onItemClick?.(item)}
                className="w-full text-left p-3 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 transition-all flex items-center gap-3"
              >
                <div className="flex items-center gap-2">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      item.current_quantity <= item.low_threshold * 0.5 ? "bg-red-500" : "bg-amber-500"
                    }`}
                  />
                  <span className="text-xs text-gray-500 dark:text-gray-400 w-20 truncate">{item.category_name}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{item.name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {item.current_quantity} / {item.low_threshold}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-20 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        item.current_quantity <= item.low_threshold * 0.5
                          ? "bg-red-500"
                          : "bg-amber-500"
                      }`}
                      style={{
                        width: `${Math.min(100, (item.current_quantity / item.low_threshold) * 100)}%`,
                      }}
                    />
                  </div>
                  <ChevronDown className="w-4 h-4 text-gray-400 rotate-[-90deg]" />
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  )
}

// ============== Compact Product Card ==============
interface CompactProductCardProps {
  product: InventoryProduct
  onClick?: () => void
  onAddToRequest?: () => void
}

function CompactProductCard({ product, onClick, onAddToRequest }: CompactProductCardProps) {
  const getImageUrl = (imagePath: string | null | undefined): string | undefined => {
    if (!imagePath) return undefined
    let cleaned = String(imagePath).trim()
    cleaned = cleaned.replace(/^['"]+|['"]+$/g, "")
    cleaned = cleaned.replace(/\\/g, "/")
    cleaned = cleaned.replace(/\/{2,}/g, "/")
    if (!cleaned) return undefined
    if (cleaned.startsWith("http://") || cleaned.startsWith("https://")) {
      try {
        const parsed = new URL(cleaned)
        cleaned = `${parsed.pathname}${parsed.search || ""}${parsed.hash || ""}`
      } catch {
        return cleaned
      }
    }
    const uploadsIndex = cleaned.toLowerCase().indexOf("/uploads/")
    if (uploadsIndex >= 0) {
      cleaned = cleaned.slice(uploadsIndex)
    } else if (cleaned.toLowerCase().startsWith("uploads/")) {
      cleaned = `/${cleaned}`
    } else if (!cleaned.startsWith("/")) {
      cleaned = `/uploads/${cleaned}`
    }
    const encodedPath = cleaned
      .split("/")
      .map((segment, idx) => {
        if (idx === 0 || !segment) return segment
        return encodeURIComponent(segment)
      })
      .join("/")
    return encodedPath
  }

  const imageUrl = getImageUrl(product.card_image || product.image || product.image_url)
  const stockQuantity = product.total_stock ?? product.stock_quantity ?? 0
  const lowThreshold = product.low_threshold ?? 0

  return (
    <motion.div
      whileHover={{ y: -4 }}
      onClick={onClick}
      className="group relative cursor-pointer rounded-[22px] bg-white/85 p-2 shadow-[0_16px_32px_rgba(15,23,42,0.10)] ring-1 ring-slate-200/70 transition dark:bg-slate-950/25 dark:ring-slate-700/70"
    >
      <div className="relative overflow-hidden rounded-[18px] bg-slate-100 dark:bg-slate-800">
        <div className="aspect-[4/3] w-full">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={product.name}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              onError={(e) => {
                e.currentTarget.style.display = "none"
                e.currentTarget.nextElementSibling?.classList.remove("hidden")
              }}
            />
          ) : null}
          <div className={`flex h-full w-full items-center justify-center ${imageUrl ? "hidden" : ""}`}>
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-300 dark:bg-slate-700">
              <span className="text-2xl font-bold text-slate-500 dark:text-slate-400">
                {String(product.name || "?").charAt(0).toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        <div className="absolute right-2 top-2 flex gap-2">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => {
              e.stopPropagation()
              onAddToRequest?.()
            }}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-slate-700 shadow ring-1 ring-slate-200/70 hover:bg-white dark:bg-slate-900/70 dark:text-slate-100 dark:ring-slate-700/70"
            title="Add to Request"
          >
            <Plus size={14} className="text-emerald-600 dark:text-emerald-400" />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => {
              e.stopPropagation()
              onClick?.()
            }}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-slate-700 shadow ring-1 ring-slate-200/70 hover:bg-white dark:bg-slate-900/70 dark:text-slate-100 dark:ring-slate-700/70"
            title="View Details"
          >
            <Eye size={14} className="text-blue-600 dark:text-blue-400" />
          </motion.button>
        </div>

        <div className="absolute left-2 top-2">
          <span
            className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase shadow ring-1 ${
              stockQuantity <= lowThreshold
                ? "bg-rose-500/95 text-white ring-rose-300/30"
                : "bg-emerald-500/95 text-white ring-emerald-300/30"
            }`}
          >
            {stockQuantity <= lowThreshold ? "Low Stock" : "In Stock"}
          </span>
        </div>
      </div>

      <div className="mt-2">
        <h3 className="line-clamp-2 text-[13px] font-semibold leading-4 text-slate-900 dark:text-white">
          {product.name}
        </h3>

        {product.category_name && (
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {product.category_name}
          </p>
        )}

        {(product.variant_count || 0) > 0 && (
          <p className="mt-1 text-[11px] font-medium text-blue-600 dark:text-blue-400">
            Variants: {product.variant_count}
          </p>
        )}

        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>Stock</span>
          <span>{stockQuantity}</span>
        </div>

        <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
          &nbsp;
        </div>
      </div>
    </motion.div>
  )
}

// ============== Modern Stock Detail Modal ==============
interface StockDetailModalProps {
  isOpen: boolean
  onClose: () => void
  stockItem: StockItem | null
  variants?: InventoryVariant[]
  movements?: InventoryMovement[]
  branchNameById?: Record<number, string>
  onRequestRestock?: (item: StockItem) => void
}

interface InventoryMovement {
  movement_id?: number
  movement_type: string
  quantity: number
  created_at?: string
  user_name?: string
  variant_id?: number
  variant_name?: string
}

export function StockDetailModal({
  isOpen,
  onClose,
  stockItem,
  variants,
  movements,
  branchNameById,
  onRequestRestock,
}: StockDetailModalProps) {
  const [activeTab, setActiveTab] = useState<"details" | "history" | "actions">("details")
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null)
  const [selectedVariantDetail, setSelectedVariantDetail] = useState<InventoryVariant | null>(null)

  const getImageUrl = (imagePath: string | null | undefined): string | undefined => {
    if (!imagePath) return undefined
    let cleaned = String(imagePath).trim()
    cleaned = cleaned.replace(/^['"]+|['"]+$/g, "")
    cleaned = cleaned.replace(/\\/g, "/")
    cleaned = cleaned.replace(/\/{2,}/g, "/")
    if (!cleaned) return undefined
    if (cleaned.startsWith("http://") || cleaned.startsWith("https://")) {
      try {
        const parsed = new URL(cleaned)
        cleaned = `${parsed.pathname}${parsed.search || ""}${parsed.hash || ""}`
      } catch {
        return cleaned
      }
    }
    const uploadsIndex = cleaned.toLowerCase().indexOf("/uploads/")
    if (uploadsIndex >= 0) {
      cleaned = cleaned.slice(uploadsIndex)
    } else if (cleaned.toLowerCase().startsWith("uploads/")) {
      cleaned = `/${cleaned}`
    } else if (!cleaned.startsWith("/")) {
      cleaned = `/uploads/${cleaned}`
    }
    const encodedPath = cleaned
      .split("/")
      .map((segment, idx) => {
        if (idx === 0 || !segment) return segment
        return encodeURIComponent(segment)
      })
      .join("/")
    return encodedPath
  }

  useEffect(() => {
    if (!isOpen) {
      setSelectedVariantId(null)
      setSelectedVariantDetail(null)
    } else {
      setSelectedVariantId(null)
      setSelectedVariantDetail(null)
    }
  }, [stockItem?.product_id, isOpen])

  if (!isOpen || !stockItem) return null

  const safeStockQty = Number(stockItem.stock_quantity ?? 0)
  const safeLowThreshold = Number(stockItem.low_threshold ?? 0)

  const stockLevel =
    safeStockQty <= safeLowThreshold * 0.5
      ? "critical"
      : safeStockQty <= safeLowThreshold
        ? "low"
        : "good"

  const stockPercentage = Math.min(
    100,
    safeLowThreshold > 0 ? (safeStockQty / (safeLowThreshold * 3)) * 100 : 0
  )

  const filteredMovements = (movements || []).filter((m) =>
    selectedVariantId ? m.variant_id === selectedVariantId : true
  )

  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[999999] bg-black/40 backdrop-blur-sm dark:bg-black/60"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed inset-4 md:inset-8 lg:inset-16 z-[1000000] flex items-center justify-center"
          >
            <div
              className="w-full max-w-5xl max-h-full overflow-hidden rounded-2xl bg-white dark:bg-gray-800 shadow-2xl flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <motion.div
                className={`p-6 border-b dark:border-gray-700 ${
                  stockLevel === "critical"
                    ? "bg-red-50 dark:bg-red-900/20"
                    : stockLevel === "low"
                      ? "bg-amber-50 dark:bg-amber-900/20"
                      : "bg-gray-50 dark:bg-gray-700/50"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-5">
                    <ProductImage
                      image_url={stockItem.image_url}
                      name={stockItem.name}
                      size="lg"
                      showBadge
                      isLowStock={stockLevel !== "good"}
                    />

                    <div>
                      <motion.h2
                        initial={{ x: -20, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        className="text-2xl font-bold text-gray-900 dark:text-white"
                      >
                        {stockItem.name}
                      </motion.h2>
                      <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">
                        Stock ID: #{stockItem.stock_id} • Product ID: #{stockItem.product_id}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            stockLevel === "critical"
                              ? "bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300"
                              : stockLevel === "low"
                                ? "bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300"
                                : "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300"
                          }`}
                        >
                          {stockLevel === "critical" && "🔴 Critical"}
                          {stockLevel === "low" && "🟡 Low Stock"}
                          {stockLevel === "good" && "🟢 In Stock"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={onClose}
                    className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                  >
                    <X className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                  </motion.button>
                </div>

                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="mt-5"
                >
                  {(variants?.length || 0) === 0 ? (
                    <>
                      <div className="flex items-end justify-between mb-2">
                        <span className="text-gray-600 dark:text-gray-300 text-sm font-medium">Stock Level</span>
                        <span className="text-2xl font-bold text-gray-900 dark:text-white">
                          {safeStockQty.toLocaleString()}
                        </span>
                      </div>
                      <div className="relative h-3 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${stockPercentage}%` }}
                          transition={{ duration: 0.8, ease: "easeOut" }}
                          className={`absolute inset-y-0 left-0 rounded-full ${
                            stockLevel === "critical"
                              ? "bg-red-500"
                              : stockLevel === "low"
                                ? "bg-amber-500"
                                : "bg-emerald-500"
                          }`}
                        />
                        <div
                          className="absolute top-0 bottom-0 w-0.5 bg-gray-400"
                          style={{
                            left: `${Math.min(100, safeLowThreshold > 0 ? (safeLowThreshold / (safeLowThreshold * 3)) * 100 : 0)}%`,
                          }}
                        />
                      </div>
                      <div className="flex justify-between mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                        <span>0</span>
                        <span className="text-amber-600 dark:text-amber-400 font-medium">Low: {stockItem.low_threshold}</span>
                        <span>Max</span>
                      </div>
                    </>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-end justify-between">
                        <span className="text-gray-600 dark:text-gray-300 text-sm font-medium">Variant Stock Levels</span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">{variants?.length} variants</span>
                      </div>
                      {variants?.map((variant) => {
                        const vQty = Number(variant.stock_quantity ?? 0)
                        const vLow = Number(variant.low_threshold ?? 0)
                        const vPct = Math.min(100, vLow > 0 ? (vQty / (vLow * 3)) * 100 : 0)
                        const vLevel = vQty <= vLow * 0.5 ? "critical" : vQty <= vLow ? "low" : "good"
                        return (
                          <div key={variant.variant_id} className="rounded-lg bg-white/70 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-600 p-3">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-sm font-medium text-gray-900 dark:text-white">
                                {variant.attributes?.map((attr) =>
                                  attr.attribute_name
                                    ? `${attr.attribute_name}: ${attr.attribute_value || attr.custom_value}`
                                    : (attr.attribute_value || attr.custom_value)
                                ).join(" / ") || variant.name || variant.sku || `Variant ${variant.variant_id}`}
                              </span>
                              <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">{vQty}</span>
                            </div>
                            <div className="relative h-2 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
                              <div
                                className={`absolute inset-y-0 left-0 rounded-full ${
                                  vLevel === "critical" ? "bg-red-500" : vLevel === "low" ? "bg-amber-500" : "bg-emerald-500"
                                }`}
                                style={{ width: `${vPct}%` }}
                              />
                            </div>
                            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                              Low: {vLow}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </motion.div>
              </motion.div>

              <div className="flex gap-1 p-2 border-b border-gray-100 dark:border-gray-700">
                {["details", "history", "actions"].map((tab) => (
                  <motion.button
                    key={tab}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setActiveTab(tab as any)}
                    className={`flex-1 px-5 py-2.5 rounded-lg font-medium text-sm transition-all ${
                      activeTab === tab
                        ? "bg-gray-900 dark:bg-gray-700 text-white shadow-md"
                        : "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700/50"
                    }`}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </motion.button>
                ))}
              </div>

              <div className="p-6 overflow-y-auto flex-1 min-h-0">
                <AnimatePresence mode="wait">
                  {activeTab === "details" && (
                    <motion.div
                      key="details"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
                    >
                      {[
                        { icon: Building2, label: "Branch", value: stockItem.branch_name || "Not set" },
                        { icon: Tag, label: "Category ID", value: stockItem.category_id },
                        { icon: AlertTriangle, label: "Low Threshold", value: stockItem.low_threshold },
                        { icon: Tag, label: "Category", value: stockItem.category_name || "General" },
                        { icon: Package, label: "Product Name", value: stockItem.name },
                      ].map((item, index) => (
                        <motion.div
                          key={item.label}
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: index * 0.08 }}
                          className="p-4 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600"
                        >
                          <div className="flex items-center gap-2.5 mb-2">
                            <div className="p-1.5 rounded-lg bg-gray-200 dark:bg-gray-600">
                              <item.icon className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                            </div>
                            <span className="text-gray-500 dark:text-gray-400 text-xs font-medium">{item.label}</span>
                          </div>
                          <p className="text-gray-900 dark:text-white font-semibold">{item.value}</p>
                        </motion.div>
                      ))}

                      {stockItem.description && (
                        <motion.div
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.6 }}
                          className="md:col-span-2 lg:col-span-3 p-4 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600"
                        >
                          <h4 className="text-gray-500 dark:text-gray-400 text-xs font-medium mb-2">Description</h4>
                          <p className="text-gray-800 dark:text-gray-200 leading-relaxed">{stockItem.description}</p>
                        </motion.div>
                      )}

                      {(variants?.length || 0) > 0 && (
                        <motion.div
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.7 }}
                          className="md:col-span-2 lg:col-span-3 p-4 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600"
                        >
                          <h4 className="text-gray-500 dark:text-gray-400 text-xs font-medium mb-2">Variants</h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {variants?.map((variant) => (
                              <button
                                type="button"
                                key={variant.variant_id}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setSelectedVariantDetail({ ...variant })
                                }}
                                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:bg-slate-800"
                              >
                                <div className="h-14 w-14 overflow-hidden rounded-lg bg-slate-200 dark:bg-slate-700 flex-shrink-0">
                                  {variant.image ? (
                                    <img
                                      src={getImageUrl(variant.image)}
                                      alt="Variant"
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <div className="h-full w-full flex items-center justify-center text-xs font-semibold text-slate-500">N/A</div>
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate font-semibold text-slate-900 dark:text-white">
                                    {variant.attributes?.map((attr) =>
                                      attr.attribute_name
                                        ? `${attr.attribute_name}: ${attr.attribute_value || attr.custom_value}`
                                        : (attr.attribute_value || attr.custom_value)
                                    ).join(" / ") || variant.name || variant.sku || `Variant #${variant.variant_id}`}
                                  </p>
                                  <p className="text-xs text-slate-500">Stock: {variant.stock_quantity || 0}</p>
                                </div>
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </motion.div>
                  )}

                  {activeTab === "history" && (
                    <motion.div
                      key="history"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      className="space-y-3"
                    >
                      {(variants?.length || 0) > 0 && (
                        <div className="flex items-center gap-3">
                          <label className="text-xs text-gray-500 dark:text-gray-400">Filter variant</label>
                          <select
                            value={selectedVariantId ?? ""}
                            onChange={(e) => {
                              const value = e.target.value ? Number(e.target.value) : null
                              setSelectedVariantId(value)
                            }}
                            className="px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white text-sm"
                          >
                            <option value="">All variants</option>
                            {variants?.map((variant) => (
                              <option key={variant.variant_id} value={variant.variant_id}>
                                {variant.name || variant.sku || `Variant ${variant.variant_id}`}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {filteredMovements.length === 0 ? (
                        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                          No movement history found.
                        </div>
                      ) : (
                        filteredMovements.map((entry, index) => (
                          <motion.div
                            key={entry.movement_id || index}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.05 }}
                            className="flex items-center justify-between p-4 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600"
                          >
                            <div className="flex items-center gap-4">
                              <div
                                className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                  entry.quantity > 0
                                    ? "bg-emerald-100 dark:bg-emerald-900/30"
                                    : "bg-red-100 dark:bg-red-900/30"
                                }`}
                              >
                                {entry.quantity > 0 ? (
                                  <ArrowDownRight className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <ArrowUpRight className="w-5 h-5 text-red-600 dark:text-red-400" />
                                )}
                              </div>
                              <div>
                                <p className="text-gray-900 dark:text-white font-medium">
                                  {entry.movement_type}
                                </p>
                                <p className="text-gray-500 dark:text-gray-400 text-sm">
                                  {entry.variant_name ? `Variant: ${entry.variant_name} • ` : ""}
                                  {entry.user_name ? `by ${entry.user_name}` : "System"}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p
                                className={`text-lg font-bold ${
                                  entry.quantity > 0
                                    ? "text-emerald-600 dark:text-emerald-400"
                                    : "text-red-600 dark:text-red-400"
                                }`}
                              >
                                {entry.quantity > 0 ? "+" : ""}
                                {entry.quantity}
                              </p>
                              <p className="text-gray-500 dark:text-gray-400 text-sm">
                                {entry.created_at ? new Date(entry.created_at).toLocaleDateString() : ""}
                              </p>
                            </div>
                          </motion.div>
                        ))
                      )}
                    </motion.div>
                  )}

                  {activeTab === "actions" && (
                    <motion.div
                      key="actions"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      className="grid grid-cols-1 md:grid-cols-2 gap-4"
                    >
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => onRequestRestock?.(stockItem)}
                        className="p-5 rounded-xl bg-gray-900 dark:bg-gray-700 text-white hover:bg-gray-800 dark:hover:bg-gray-600 transition-all flex flex-col items-center gap-3"
                      >
                        <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center">
                          <ShoppingCart className="w-6 h-6" />
                        </div>
                        <span className="font-semibold">Request Restock</span>
                        <span className="text-gray-400 dark:text-gray-500 text-sm">Create purchase request</span>
                      </motion.button>

                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="p-5 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white hover:bg-gray-200 dark:hover:bg-gray-600 transition-all flex flex-col items-center gap-3 border border-gray-200 dark:border-gray-600"
                      >
                        <div className="w-12 h-12 rounded-xl bg-gray-200 dark:bg-gray-600 flex items-center justify-center">
                          <Filter className="w-6 h-6" />
                        </div>
                        <span className="font-semibold">Adjust Stock</span>
                        <span className="text-gray-500 dark:text-gray-400 text-sm">Manual adjustment</span>
                      </motion.button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
          {selectedVariantDetail && (
            <div className="fixed inset-0 z-[1000001] flex items-center justify-center p-4">
              <div
                className="absolute inset-0 bg-black/40"
                onClick={() => setSelectedVariantDetail(null)}
              />
              <div className="relative z-[1000002] w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
                <div className="flex items-start gap-4">
                  <div className="w-28 h-28 flex-shrink-0 rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-700">
                    {selectedVariantDetail.image ? (
                      <img
                        src={getImageUrl(selectedVariantDetail.image)}
                        alt="Variant"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-slate-400">V</div>
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <h5 className="text-lg font-semibold text-slate-900 dark:text-white">
                        {selectedVariantDetail.attributes?.map((attr) =>
                          attr.attribute_name
                            ? `${attr.attribute_name}: ${attr.attribute_value || attr.custom_value}`
                            : (attr.attribute_value || attr.custom_value || `Variant #${selectedVariantDetail.variant_id}`)
                        ).join(" / ") || selectedVariantDetail.name || selectedVariantDetail.sku || `Variant #${selectedVariantDetail.variant_id}`}
                      </h5>
                      <button
                        onClick={() => setSelectedVariantDetail(null)}
                        className="p-1 text-slate-500 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        <X size={18} />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg">
                        <span className="text-xs text-slate-500">Branch</span>
                        <p className="font-semibold">
                          {branchNameById?.[selectedVariantDetail.branch_id || 0] || "Not set"}
                        </p>
                      </div>
                      <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg">
                        <span className="text-xs text-slate-500">Stock</span>
                        <p className="font-semibold">{selectedVariantDetail.stock_quantity || 0}</p>
                      </div>
                      <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg">
                        <span className="text-xs text-slate-500">Low Threshold</span>
                        <p className="font-semibold">{selectedVariantDetail.low_threshold || 0}</p>
                      </div>
                      <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg">
                        <span className="text-xs text-slate-500">Cost</span>
                        <p className="font-semibold">ETB {selectedVariantDetail.cost_price || 0}</p>
                      </div>
                      <div className="p-2 bg-green-50 dark:bg-green-900/20 rounded-lg">
                        <span className="text-xs text-slate-500">Retail</span>
                        <p className="font-semibold text-green-600 dark:text-green-400">ETB {selectedVariantDetail.retail_price || 0}</p>
                      </div>
                      <div className="p-2 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                        <span className="text-xs text-slate-500">Wholesale</span>
                        <p className="font-semibold text-purple-600 dark:text-purple-400">ETB {selectedVariantDetail.wholesale_price || 0}</p>
                      </div>
                      <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg">
                        <span className="text-xs text-slate-500">Retail Max Qty</span>
                        <p className="font-semibold">{selectedVariantDetail.retail_max_quantity || 0}</p>
                      </div>
                      <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg">
                        <span className="text-xs text-slate-500">Wholesale Max Qty</span>
                        <p className="font-semibold">{selectedVariantDetail.wholesale_max_quantity || 0}</p>
                      </div>
                    </div>

                    {selectedVariantDetail.sku && (
                      <p className="mt-2 text-xs text-slate-500">
                        SKU: <span className="font-mono">{selectedVariantDetail.sku}</span>
                      </p>
                    )}
                    {selectedVariantDetail.barcode && (
                      <p className="mt-1 text-xs text-slate-500">
                        Barcode: <span className="font-mono">{selectedVariantDetail.barcode}</span>
                      </p>
                    )}
                    {selectedVariantDetail.expiry_date && (
                      <p className="mt-1 text-xs text-slate-500">
                        Expiry: {new Date(selectedVariantDetail.expiry_date).toLocaleDateString("en-US")}
                      </p>
                    )}
                    {selectedVariantDetail.description && (
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{selectedVariantDetail.description}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </AnimatePresence>
  )

  if (typeof document !== "undefined") {
    return createPortal(modalContent, document.body)
  }
  return null
}

// ============== Modern Inventory Grid ==============
interface InventoryGridProps {
  products: InventoryProduct[]
  categories?: string[]
  onProductClick?: (product: InventoryProduct) => void
  onAddToRequest?: (product: InventoryProduct) => void
}

export function InventoryGrid({ products, categories, onProductClick, onAddToRequest }: InventoryGridProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  const localCategories = useMemo(() => {
    if (categories && categories.length > 0) return categories
    const cats = new Set(products.map((p) => p.category_name || "Uncategorized"))
    return Array.from(cats)
  }, [products, categories])

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.product_id.toString().includes(searchQuery)
      const matchesCategory = !selectedCategory || product.category_name === selectedCategory
      return matchesSearch && matchesCategory
    })
  }, [products, searchQuery, selectedCategory])

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row gap-4"
      >
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-200 dark:focus:ring-gray-600 transition-all shadow-sm"
          />
        </div>

        <CategoryDropdown
          categories={localCategories}
          selectedCategory={selectedCategory}
          onSelect={setSelectedCategory}
        />
      </motion.div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        <AnimatePresence>
          {filteredProducts.map((product, index) => (
            <motion.div
              key={product.product_id}
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -20 }}
              transition={{ delay: index * 0.05 }}
            >
              <CompactProductCard
                product={product}
                onClick={() => onProductClick?.(product)}
                onAddToRequest={() => onAddToRequest?.(product)}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {filteredProducts.length === 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16">
          <Package className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400 text-lg">No products found</p>
          <p className="text-gray-400 dark:text-gray-500 text-sm">Try adjusting your search or filters</p>
        </motion.div>
      )}
    </div>
  )
}

// ============== Smart Purchase Request Form ==============
interface PurchaseRequestFormProps {
  isOpen: boolean
  onClose: () => void
  products: InventoryProduct[]
  suppliers: { id: number; name: string }[]
  onSubmit: (items: PurchaseRequestItem[]) => void
  prefillProduct?: InventoryProduct | null
  prefillKey?: number
}

export function SmartPurchaseRequestForm({
  isOpen,
  onClose,
  products,
  suppliers,
  onSubmit,
  prefillProduct,
  prefillKey,
}: PurchaseRequestFormProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [items, setItems] = useState<PurchaseRequestItem[]>([])

  const filteredProducts = useMemo(() => {
    return products.filter(
      (product) =>
        product.name.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }, [products, searchQuery, items])

  const addItem = (product: InventoryProduct) => {
    const variantOptions = product.variants || []
    const autoVariant = variantOptions.length === 1 ? variantOptions[0] : null
    const itemId = `${product.product_id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

    setItems([
      ...items,
      {
        id: itemId,
        product_id: product.product_id,
        variant_id: autoVariant?.variant_id,
        variant_name: autoVariant?.name || autoVariant?.sku,
        variant_options: variantOptions,
        product_name: product.name,
        category_name: product.category_name,
        branch_id: product.branch_id,
        current_quantity: Number(product.total_stock ?? product.stock_quantity ?? 0),
        low_threshold: Number(product.low_threshold ?? 10),
        requested_quantity: 1,
        supplier_id: product.supplier_id,
        supplier_name: product.supplier_name,
        description: "",
        image_url: product.image_url,
      },
    ])
    setSearchQuery("")
  }

  const updateItem = (itemId: string, updates: Partial<PurchaseRequestItem>) => {
    setItems(
      items.map((item) =>
        item.id === itemId ? { ...item, ...updates } : item
      )
    )
  }

  const removeItem = (itemId: string) => {
    setItems(items.filter((item) => item.id !== itemId))
  }

  const handleSubmit = () => {
    if (items.length === 0) return
    const missingVariant = items.some(
      (item) => (item.variant_options?.length || 0) > 0 && !item.variant_id
    )
    if (missingVariant) {
      window.alert("Please select a variant for all variant products before submitting.")
      return
    }
    onSubmit(items)
    setItems([])
    onClose()
  }

  useEffect(() => {
    if (isOpen && prefillProduct && prefillKey) {
      addItem(prefillProduct)
    }
  }, [isOpen, prefillProduct, prefillKey])

  const totalItems = items.reduce((sum, item) => sum + item.requested_quantity, 0)

  const modalContent = (
    <>
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[999999] !important bg-black/40 backdrop-blur-sm dark:bg-black/60"
              onClick={onClose}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed inset-4 md:inset-8 z-[999999] !important flex"
            >
              <div className="flex-1 rounded-2xl overflow-hidden flex flex-col bg-white dark:bg-gray-800 shadow-2xl">
                <motion.div
                  initial={{ y: -20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="p-6 border-b border-gray-100 dark:border-gray-700"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-gray-900 dark:bg-gray-700 flex items-center justify-center">
                        <ShoppingCart className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Purchase Request</h2>
                        <p className="text-gray-500 dark:text-gray-400 text-sm">Select products to restock</p>
                      </div>
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={onClose}
                      className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                    >
                      <X className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                    </motion.button>
                  </div>

                  <div className="flex gap-3 mt-5">
                    <div className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-700">
                      <span className="text-gray-700 dark:text-gray-200 font-medium text-sm">{items.length} items</span>
                    </div>
                    <div className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-700">
                      <span className="text-gray-700 dark:text-gray-200 font-medium text-sm">{totalItems} total units</span>
                    </div>
              </div>
            </motion.div>

                <div className="flex-1 flex overflow-hidden">
                  <div className="w-1/2 p-6 border-r border-gray-100 dark:border-gray-700 overflow-y-auto">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-gray-900 dark:text-white font-semibold">Products</h3>
                    </div>

                    <div className="relative mb-5">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Search products..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-11 pr-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-200 dark:focus:ring-gray-600 transition-all"
                      />
                    </div>

                    <div className="space-y-2">
                      <AnimatePresence>
                        {filteredProducts.slice(0, 10).map((product, index) => (
                          <motion.div
                            key={product.product_id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 20 }}
                            transition={{ delay: index * 0.05 }}
                            whileHover={{ scale: 1.01 }}
                            onClick={() => addItem(product)}
                            className="p-4 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500 cursor-pointer transition-all"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <ProductImage image_url={product.image_url} name={product.name} size="md" />
                                <div>
                                  <p className="text-gray-900 dark:text-white font-medium">{product.name}</p>
                                  <p className="text-gray-500 dark:text-gray-400 text-sm">
                                    {product.category_name} • {product.supplier_name}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <div className="text-right">
                                  <p className="text-gray-400 text-xs">Cost</p>
                                  <p className="text-gray-700 dark:text-gray-200 font-medium">${product.cost_price}</p>
                                </div>
                                <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-600 flex items-center justify-center">
                                  <Plus className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                  </div>

                  <div className="w-1/2 p-6 bg-gray-50 dark:bg-gray-800/50 overflow-y-auto">
                    <h3 className="text-gray-900 dark:text-white font-semibold mb-4">Selected ({items.length})</h3>

                    <AnimatePresence>
                          {items.length === 0 ? (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="text-center py-12"
                        >
                          <ShoppingCart className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                          <p className="text-gray-500 dark:text-gray-400">No items selected</p>
                          <p className="text-gray-400 dark:text-gray-500 text-sm">Click products to add them</p>
                        </motion.div>
                      ) : (
                        <div className="space-y-3">
                          {items.map((item, index) => (
                            <motion.div
                              key={item.id}
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, x: 20 }}
                              transition={{ delay: index * 0.1 }}
                              className="p-4 rounded-xl bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 shadow-sm"
                            >
                              <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center gap-3">
                                  <ProductImage image_url={item.image_url} name={item.product_name} size="sm" />
                                  <div>
                                    <h4 className="text-gray-900 dark:text-white font-medium">{item.product_name}</h4>
                                    <p className="text-gray-500 dark:text-gray-400 text-sm">
                                      {item.category_name}
                                      {item.variant_name ? ` • ${item.variant_name}` : ""}
                                    </p>
                                  </div>
                                </div>
                                <motion.button
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                  onClick={() => removeItem(item.id)}
                                  className="p-1.5 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-500 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                                >
                                  <X className="w-4 h-4" />
                                </motion.button>
                              </div>

                              {(item.variant_options?.length || 0) > 0 && (
                                <div className="mb-3">
                                  <label className="text-gray-500 dark:text-gray-400 text-xs">Variant</label>
                                  <select
                                    value={item.variant_id ?? ""}
                                    onChange={(e) => {
                                      const selectedId = e.target.value ? Number(e.target.value) : undefined
                                      const selectedVariant = item.variant_options?.find(
                                        (v) => v.variant_id === selectedId
                                      )
                                      updateItem(item.id, {
                                        variant_id: selectedId,
                                        variant_name: selectedVariant?.name || selectedVariant?.sku,
                                      })
                                    }}
                                    className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-600 border border-gray-200 dark:border-gray-500 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-200 dark:focus:ring-gray-500"
                                  >
                                    <option value="">Select variant</option>
                                    {item.variant_options?.map((variant) => (
                                      <option key={variant.variant_id} value={variant.variant_id}>
                                        {variant.name || variant.sku || `Variant ${variant.variant_id}`}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              )}

                              <div className="grid grid-cols-2 gap-3 mb-3">
                                <div>
                                  <label className="text-gray-500 dark:text-gray-400 text-xs">Quantity</label>
                                  <input
                                    type="number"
                                    min="1"
                                    value={item.requested_quantity}
                                    onChange={(e) =>
                                      updateItem(item.id, {
                                        requested_quantity: parseInt(e.target.value) || 1,
                                      })
                                    }
                                    className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-600 border border-gray-200 dark:border-gray-500 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-200 dark:focus:ring-gray-500"
                                  />
                                </div>
                                <div>
                                  <label className="text-gray-500 dark:text-gray-400 text-xs">Description</label>
                                  <input
                                    type="text"
                                    placeholder="Notes..."
                                    value={item.description || ""}
                                    onChange={(e) =>
                                      updateItem(item.id, { description: e.target.value })
                                    }
                                    className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-600 border border-gray-200 dark:border-gray-500 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-200 dark:focus:ring-gray-500"
                                  />
                                </div>
                              </div>

                              <div className="flex items-center gap-3 p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800">
                                <AlertTriangle className="w-5 h-5 text-amber-500 dark:text-amber-400 flex-shrink-0" />
                                <div className="flex-1">
                                  <p className="text-amber-700 dark:text-amber-300 text-sm font-medium">Low Stock Alert</p>
                                  <p className="text-amber-600 dark:text-amber-400 text-xs">
                                    Current: {item.current_quantity} • Low: {item.low_threshold}
                                  </p>
                                </div>
                                <p className="text-amber-700 dark:text-amber-300 font-bold text-sm">
                                  {Math.max(0, item.low_threshold - item.current_quantity)}+ needed
                                </p>
                              </div>
                            </motion.div>
                          ))}


                          <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={handleSubmit}
                            disabled={items.length === 0}
                            className="w-full py-3.5 rounded-xl bg-gray-900 dark:bg-gray-700 text-white font-semibold hover:bg-gray-800 dark:hover:bg-gray-600 disabled:opacity-50 transition-all"
                          >
                            Submit Request ({items.length} items)
                          </motion.button>
                        </div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </>
  )

  // Use portal to render modal outside the main DOM tree to avoid z-index issues with sidebar
  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body)
  }
  return null
}
