"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { X, Upload, Plus, Trash2 } from "lucide-react"
import { api } from "../lib/api-client"

export interface Product {
  id: number
  name: string
  sku: string
  category: string
  quantity: number
  lowThreshold: number
  costPrice: number
  retailPrice: number
  wholesalePrice: number
  barcode: string
  reorderLevel: number
  status: "good" | "low" | "critical" | "out"
  lastRestocked: string
  image?: string
  wholesaleQty: number
}

// Types for variants
interface ProductAttribute {
  attribute_id: number
  name: string
  display_name: string
  type: string
  values?: { value_id: number; value: string }[]
}

interface VariantData {
  id: string
  sku: string
  barcode: string
  cost_price: number
  retail_price: number
  wholesale_price: number
  stock_quantity: number
  low_threshold: number
  retail_max_quantity: number
  wholesale_max_quantity: number
  attributes: { attribute_id: number; value_id: number; custom_value: string }[]
}

interface AddProductModalProps {
  isOpen: boolean
  onClose: () => void
  product?: Product
  onSave: (formData: any) => void
  categories: string[]
  onAddCategory: (category: string) => void
}

export function AddProductModal({
  isOpen,
  onClose,
  product,
  onSave,
  categories,
  onAddCategory,
}: AddProductModalProps) {
  // Toggle for simple product vs product with variants
  const [productType, setProductType] = useState<"simple" | "variants">("simple")
  const [attributes, setAttributes] = useState<ProductAttribute[]>([])
  const [variants, setVariants] = useState<VariantData[]>([])
  const [loading, setLoading] = useState(false)

  // Fetch attributes when modal opens
  useEffect(() => {
    if (isOpen && productType === "variants") {
      fetchAttributes()
    }
  }, [isOpen, productType])

  const fetchAttributes = async () => {
    try {
      setLoading(true)
      const response = await api.attributes.list()
      if (response.success) {
        setAttributes(response.data)
      }
    } catch (error) {
      console.error("Failed to fetch attributes:", error)
    } finally {
      setLoading(false)
    }
  }

  const [formData, setFormData] = useState({
    name: "",
    sku: "",
    category: "",
    quantity: 0,
    lowThreshold: 0,
    costPrice: 0,
    retailPrice: 0,
    wholesalePrice: 0,
    barcode: "",
    reorderLevel: 0,
    lastRestocked: new Date().toISOString().split("T")[0],
    image: "",
    wholesaleQty: 12,
  })

  const [newCategory, setNewCategory] = useState("")
  const [showNewCategory, setShowNewCategory] = useState(false)

  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name,
        sku: product.sku,
        category: product.category,
        quantity: product.quantity,
        lowThreshold: product.lowThreshold,
        costPrice: product.costPrice,
        retailPrice: product.retailPrice,
        wholesalePrice: product.wholesalePrice,
        barcode: product.barcode,
        reorderLevel: product.reorderLevel,
        lastRestocked: product.lastRestocked,
        image: product.image || "",
        wholesaleQty: product.wholesaleQty,
      })
    } else {
      setFormData({
        name: "",
        sku: "",
        category: "",
        quantity: 0,
        lowThreshold: 0,
        costPrice: 0,
        retailPrice: 0,
        wholesalePrice: 0,
        barcode: "",
        reorderLevel: 0,
        lastRestocked: new Date().toISOString().split("T")[0],
        image: "",
        wholesaleQty: 12,
      })
    }
  }, [product])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(formData)
    onClose()
  }

  const handleAddNewCategory = () => {
    if (newCategory.trim()) {
      onAddCategory(newCategory.trim())
      setFormData({ ...formData, category: newCategory.trim() })
      setNewCategory("")
      setShowNewCategory(false)
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-4 md:inset-8 lg:inset-16 bg-card border border-border rounded-xl z-50 overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-border">
              <div className="flex items-center gap-4">
                <h2 className="text-xl font-semibold">
                  {product ? "Edit Product" : "Add New Product"}
                </h2>
                {/* Toggle Switch */}
                {!product && (
                  <div className="flex items-center gap-2 bg-muted rounded-lg p-1">
                    <button
                      type="button"
                      onClick={() => setProductType("simple")}
                      className={`px-3 py-1 text-sm rounded-md transition-colors ${
                        productType === "simple"
                          ? "bg-background shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Simple
                    </button>
                    <button
                      type="button"
                      onClick={() => setProductType("variants")}
                      className={`px-3 py-1 text-sm rounded-md transition-colors ${
                        productType === "variants"
                          ? "bg-background shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      With Variants
                    </button>
                  </div>
                )}
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-muted rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Basic Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Basic Information</h3>

                  <div>
                    <label className="block text-sm font-medium mb-2">Product Name</label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-4 py-2 rounded-lg border border-border bg-background"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">SKU</label>
                    <input
                      type="text"
                      value={formData.sku}
                      onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                      className="w-full px-4 py-2 rounded-lg border border-border bg-background"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Category</label>
                    <div className="flex gap-2">
                      <select
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        className="flex-1 px-4 py-2 rounded-lg border border-border bg-background"
                        required
                      >
                        <option value="">Select Category</option>
                        {categories.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => setShowNewCategory(!showNewCategory)}
                        className="px-3 py-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors"
                      >
                        <Plus size={16} />
                      </button>
                    </div>

                    {showNewCategory && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="flex gap-2 mt-2"
                      >
                        <input
                          type="text"
                          value={newCategory}
                          onChange={(e) => setNewCategory(e.target.value)}
                          placeholder="New category name"
                          className="flex-1 px-4 py-2 rounded-lg border border-border bg-background"
                        />
                        <button
                          type="button"
                          onClick={handleAddNewCategory}
                          className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity"
                        >
                          Add
                        </button>
                      </motion.div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Barcode</label>
                    <input
                      type="text"
                      value={formData.barcode}
                      onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                      className="w-full px-4 py-2 rounded-lg border border-border bg-background"
                    />
                  </div>
                </div>

                {/* Pricing & Stock */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Pricing & Stock</h3>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">Quantity</label>
                      <input
                        type="number"
                        value={formData.quantity}
                        onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
                        className="w-full px-4 py-2 rounded-lg border border-border bg-background"
                        min="0"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">Low Threshold</label>
                      <input
                        type="number"
                        value={formData.lowThreshold}
                        onChange={(e) => setFormData({ ...formData, lowThreshold: Number(e.target.value) })}
                        className="w-full px-4 py-2 rounded-lg border border-border bg-background"
                        min="0"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Cost Price (ETB)</label>
                    <input
                      type="number"
                      value={formData.costPrice}
                      onChange={(e) => setFormData({ ...formData, costPrice: Number(e.target.value) })}
                      className="w-full px-4 py-2 rounded-lg border border-border bg-background"
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Retail Price (ETB)</label>
                    <input
                      type="number"
                      value={formData.retailPrice}
                      onChange={(e) => setFormData({ ...formData, retailPrice: Number(e.target.value) })}
                      className="w-full px-4 py-2 rounded-lg border border-border bg-background"
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Wholesale Price (ETB)</label>
                    <input
                      type="number"
                      value={formData.wholesalePrice}
                      onChange={(e) => setFormData({ ...formData, wholesalePrice: Number(e.target.value) })}
                      className="w-full px-4 py-2 rounded-lg border border-border bg-background"
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Reorder Level</label>
                    <input
                      type="number"
                      value={formData.reorderLevel}
                      onChange={(e) => setFormData({ ...formData, reorderLevel: Number(e.target.value) })}
                      className="w-full px-4 py-2 rounded-lg border border-border bg-background"
                      min="0"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Wholesale Quantity (Min. Order)</label>
                    <input
                      type="number"
                      value={formData.wholesaleQty}
                      onChange={(e) => setFormData({ ...formData, wholesaleQty: Number(e.target.value) })}
                      className="w-full px-4 py-2 rounded-lg border border-border bg-background"
                      min="1"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Last Restocked</label>
                    <input
                      type="date"
                      value={formData.lastRestocked}
                      onChange={(e) => setFormData({ ...formData, lastRestocked: e.target.value })}
                      className="w-full px-4 py-2 rounded-lg border border-border bg-background"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Image Upload */}
              <div className="mt-6">
                <label className="block text-sm font-medium mb-2">Product Image</label>
                <div className="flex items-center gap-4">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) {
                        const reader = new FileReader()
                        reader.onload = (e) => {
                          setFormData({ ...formData, image: e.target?.result as string })
                        }
                        reader.readAsDataURL(file)
                      }
                    }}
                    className="hidden"
                    id="image-upload"
                  />
                  <label
                    htmlFor="image-upload"
                    className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg cursor-pointer hover:bg-muted transition-colors"
                  >
                    <Upload size={16} />
                    Upload Image
                  </label>
                  {formData.image && (
                    <img
                      src={formData.image}
                      alt="Product preview"
                      className="w-16 h-16 object-cover rounded-lg"
                    />
                  )}
                </div>
              </div>
            </form>

            {/* Footer */}
            <div className="flex items-center justify-end gap-4 p-6 border-t border-border">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2 border border-border rounded-lg hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                className="px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity"
              >
                {product ? "Update Product" : "Add Product"}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}