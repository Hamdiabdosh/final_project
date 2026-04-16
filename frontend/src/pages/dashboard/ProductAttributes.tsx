"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import ModalPortal from "@/components/modal-portal"
import axios from "axios"
import { 
  Plus, Search, Edit, Trash2, Loader2, X, 
  Palette, List, Type, Hash, CheckSquare, Layers
} from "lucide-react"
import { toast } from "sonner"

// API Base URL
const API_BASE_URL = "http://localhost:5000/api"

// Auth headers helper
const getAuthHeaders = () => {
  const token = localStorage.getItem("token")
  return { Authorization: `Bearer ${token}` }
}

// Types - Matching backend API response
interface AttributeValue {
  value_id?: number
  id?: number
  value: string
  display_value: string
  color_code: string | null
}

interface Attribute {
  attribute_id: number
  name: string
  display_name: string
  type: string
  is_required: boolean
  description: string | null
  values: AttributeValue[]
}

// Mock data for design preview
const mockAttributes: Attribute[] = [
  {
    attribute_id: 1,
    name: "unit_type",
    display_name: "Unit Type",
    type: "select",
    is_required: true,
    description: "Unit of measurement for the product",
    values: [
      { value_id: 1, value: "piece", display_value: "Piece (pcs)", color_code: null },
      { value_id: 2, value: "kg", display_value: "Kilogram (kg)", color_code: null },
      { value_id: 3, value: "quintal", display_value: "Quintal (100kg)", color_code: null },
      { value_id: 4, value: "ton", display_value: "Ton", color_code: null },
      { value_id: 5, value: "meter", display_value: "Meter (m)", color_code: null },
      { value_id: 6, value: "liter", display_value: "Liter (L)", color_code: null },
      { value_id: 7, value: "box", display_value: "Box", color_code: null },
      { value_id: 8, value: "carton", display_value: "Carton", color_code: null },
      { value_id: 9, value: "pack", display_value: "Pack", color_code: null },
      { value_id: 10, value: "roll", display_value: "Roll", color_code: null },
      { value_id: 11, value: "bag", display_value: "Bag", color_code: null },
      { value_id: 12, value: "sheet", display_value: "Sheet", color_code: null },
    ]
  },
  {
    attribute_id: 2,
    name: "size",
    display_name: "Size",
    type: "size",
    is_required: false,
    description: "Size or dimension of the product",
    values: []
  },
  {
    attribute_id: 3,
    name: "color",
    display_name: "Color",
    type: "color",
    is_required: false,
    description: "Color of the product",
    values: [
      { value_id: 13, value: "white", display_value: "White", color_code: "#FFFFFF" },
      { value_id: 14, value: "black", display_value: "Black", color_code: "#000000" },
      { value_id: 15, value: "gray", display_value: "Gray", color_code: "#808080" },
      { value_id: 16, value: "red", display_value: "Red", color_code: "#FF0000" },
      { value_id: 17, value: "blue", display_value: "Blue", color_code: "#0000FF" },
      { value_id: 18, value: "green", display_value: "Green", color_code: "#008000" },
      { value_id: 19, value: "yellow", display_value: "Yellow", color_code: "#FFFF00" },
      { value_id: 20, value: "brown", display_value: "Brown", color_code: "#A52A2A" },
      { value_id: 21, value: "orange", display_value: "Orange", color_code: "#FFA500" },
      { value_id: 22, value: "beige", display_value: "Beige", color_code: "#F5F5DC" },
      { value_id: 23, value: "silver", display_value: "Silver", color_code: "#C0C0C0" },
      { value_id: 24, value: "gold", display_value: "Gold", color_code: "#FFD700" },
    ]
  },
  {
    attribute_id: 4,
    name: "brand",
    display_name: "Brand",
    type: "select",
    is_required: false,
    description: "Brand manufacturer",
    values: [
      { value_id: 25, value: "derba", display_value: "Derba", color_code: null },
      { value_id: 26, value: "mugher", display_value: "Mugher", color_code: null },
      { value_id: 27, value: "dangote", display_value: "Dangote", color_code: null },
      { value_id: 28, value: "tata", display_value: "Tata", color_code: null },
      { value_id: 29, value: "himat", display_value: "Himat", color_code: null },
    ]
  },
  {
    attribute_id: 5,
    name: "grade",
    display_name: "Grade/Quality",
    type: "select",
    is_required: false,
    description: "Quality grade of the product",
    values: [
      { value_id: 30, value: "premium", display_value: "Premium", color_code: null },
      { value_id: 31, value: "grade_a", display_value: "Grade A", color_code: null },
      { value_id: 32, value: "grade_b", display_value: "Grade B", color_code: null },
      { value_id: 33, value: "standard", display_value: "Standard", color_code: null },
      { value_id: 34, value: "economy", display_value: "Economy", color_code: null },
    ]
  },
  {
    attribute_id: 6,
    name: "material",
    display_name: "Material",
    type: "select",
    is_required: false,
    description: "Material composition",
    values: [
      { value_id: 35, value: "steel", display_value: "Steel", color_code: null },
      { value_id: 36, value: "aluminum", display_value: "Aluminum", color_code: null },
      { value_id: 37, value: "copper", display_value: "Copper", color_code: null },
      { value_id: 38, value: "plastic", display_value: "Plastic", color_code: null },
      { value_id: 39, value: "pvc", display_value: "PVC", color_code: null },
      { value_id: 40, value: "wood", display_value: "Wood", color_code: null },
      { value_id: 41, value: "glass", display_value: "Glass", color_code: null },
      { value_id: 42, value: "concrete", display_value: "Concrete", color_code: null },
      { value_id: 43, value: "cement", display_value: "Cement", color_code: null },
      { value_id: 44, value: "ceramic", display_value: "Ceramic", color_code: null },
      { value_id: 45, value: "marble", display_value: "Marble", color_code: null },
      { value_id: 46, value: "granite", display_value: "Granite", color_code: null },
    ]
  },
  {
    attribute_id: 7,
    name: "thickness",
    display_name: "Thickness",
    type: "size",
    is_required: false,
    description: "Thickness of the product (in mm)",
    values: [
      { value_id: 47, value: "6mm", display_value: "6mm", color_code: null },
      { value_id: 48, value: "8mm", display_value: "8mm", color_code: null },
      { value_id: 49, value: "10mm", display_value: "10mm", color_code: null },
      { value_id: 50, value: "12mm", display_value: "12mm", color_code: null },
      { value_id: 51, value: "16mm", display_value: "16mm", color_code: null },
      { value_id: 52, value: "20mm", display_value: "20mm", color_code: null },
      { value_id: 53, value: "25mm", display_value: "25mm", color_code: null },
      { value_id: 54, value: "32mm", display_value: "32mm", color_code: null },
    ]
  },
  {
    attribute_id: 8,
    name: "length",
    display_name: "Length",
    type: "size",
    is_required: false,
    description: "Length of the product (in meters/feet)",
    values: [
      { value_id: 55, value: "3m", display_value: "3 meters", color_code: null },
      { value_id: 56, value: "6m", display_value: "6 meters", color_code: null },
      { value_id: 57, value: "9m", display_value: "9 meters", color_code: null },
      { value_id: 58, value: "12m", display_value: "12 meters", color_code: null },
      { value_id: 59, value: "3ft", display_value: "3 feet", color_code: null },
      { value_id: 60, value: "6ft", display_value: "6 feet", color_code: null },
      { value_id: 61, value: "10ft", display_value: "10 feet", color_code: null },
      { value_id: 62, value: "20ft", display_value: "20 feet", color_code: null },
    ]
  },
]

export default function ProductAttributesPage() {
  const [attributes, setAttributes] = useState<Attribute[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [showAddModal, setShowAddModal] = useState(false)
  const [showValuesModal, setShowValuesModal] = useState(false)
  const [selectedAttribute, setSelectedAttribute] = useState<Attribute | null>(null)
  
  // Form state for new attribute
  const [formData, setFormData] = useState({
    name: "",
    display_name: "",
    type: "text",
    is_required: false,
    description: ""
  })
  
  // Form state for new value
  const [valueFormData, setValueFormData] = useState({
    value: "",
    display_value: "",
    color_code: "#000000"
  })
  
  // Bulk values input
  const [bulkValues, setBulkValues] = useState("")
  
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)

  // Fetch attributes from API
  const fetchAttributes = async () => {
    try {
      setLoading(true)
      const response = await axios.get(`${API_BASE_URL}/product-attributes`, {
        headers: getAuthHeaders()
      })
      // Handle {success: true, data: [...]} response format
      const attrs = response.data?.data || response.data || []
      setAttributes(attrs)
    } catch (error) {
      console.error("Failed to fetch attributes:", error)
      toast.error("Failed to load attributes")
      // Fall back to mock data on error
      setAttributes(mockAttributes)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAttributes()
  }, [])

  // Filter attributes
  const filteredAttributes = attributes.filter(attr =>
    attr.display_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    attr.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  // Validate attribute form
  const validateForm = () => {
    const newErrors: Record<string, string> = {}
    
    if (!formData.name.trim()) {
      newErrors.name = "Name is required"
    } else if (!/^[a-z_]+$/.test(formData.name)) {
      newErrors.name = "Name must be lowercase with underscores only"
    }
    
    if (!formData.display_name.trim()) {
      newErrors.display_name = "Display name is required"
    }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Reset form
  const resetForm = () => {
    setFormData({
      name: "",
      display_name: "",
      type: "text",
      is_required: false,
      description: ""
    })
    setErrors({})
  }

  // Handle add attribute
  const handleAddAttribute = async () => {
    if (!validateForm()) return
    
    try {
      const response = await axios.post(`${API_BASE_URL}/product-attributes`, {
        name: formData.name,
        display_name: formData.display_name,
        type: formData.type,
        is_required: formData.is_required,
        description: formData.description || null
      }, {
        headers: getAuthHeaders()
      })
      
      const newAttr = response.data.data || response.data
      setAttributes([...attributes, newAttr])
      toast.success("Attribute created successfully")
      setShowAddModal(false)
      resetForm()
    } catch (error: any) {
      console.error("Failed to create attribute:", error)
      toast.error(error.response?.data?.message || "Failed to create attribute")
    }
  }

  // Handle delete attribute
  const handleDeleteAttribute = async (id: number) => {
    if (!confirm("Are you sure you want to delete this attribute?")) {
      return
    }
    
    try {
      await axios.delete(`${API_BASE_URL}/product-attributes/${id}`, {
        headers: getAuthHeaders()
      })
      setAttributes(attributes.filter(a => a.attribute_id !== id))
      toast.success("Attribute deleted successfully")
    } catch (error: any) {
      console.error("Failed to delete attribute:", error)
      toast.error(error.response?.data?.message || "Failed to delete attribute")
    }
  }

  // Open values modal
  const openValuesModal = (attribute: Attribute) => {
    setSelectedAttribute(attribute)
    setShowValuesModal(true)
  }

  // Add single value
  const handleAddValue = async () => {
    if (!selectedAttribute || !valueFormData.value.trim()) return
    
    try {
      const response = await axios.post(
        `${API_BASE_URL}/product-attributes/${selectedAttribute.attribute_id}/values`,
        {
          value: valueFormData.value,
          display_value: valueFormData.display_value || valueFormData.value,
          color_code: selectedAttribute.type === "color" ? valueFormData.color_code : null
        },
        { headers: getAuthHeaders() }
      )
      
      const newValue = response.data.data || response.data
      
      const updated = attributes.map(attr => {
        if (attr.attribute_id === selectedAttribute.attribute_id) {
          return { ...attr, values: [...(attr.values || []), newValue] }
        }
        return attr
      })
      
      setAttributes(updated)
      setSelectedAttribute({ ...selectedAttribute, values: [...(selectedAttribute.values || []), newValue] })
      setValueFormData({ value: "", display_value: "", color_code: "#000000" })
      toast.success("Value added successfully")
    } catch (error: any) {
      console.error("Failed to add value:", error)
      toast.error(error.response?.data?.message || "Failed to add value")
    }
  }

  // Bulk add values
  const handleBulkAddValues = async () => {
    if (!selectedAttribute || !bulkValues.trim()) return
    
    const values = bulkValues.split(/[\n,]+/).map(v => v.trim()).filter(v => v)
    
    try {
      const response = await axios.post(
        `${API_BASE_URL}/product-attributes/${selectedAttribute.attribute_id}/values/bulk`,
        { values },
        { headers: getAuthHeaders() }
      )
      
      const newValues = response.data.data || response.data
      
      const updated = attributes.map(attr => {
        if (attr.attribute_id === selectedAttribute.attribute_id) {
          return { ...attr, values: [...(attr.values || []), ...newValues] }
        }
        return attr
      })
      
      setAttributes(updated)
      setSelectedAttribute({ ...selectedAttribute, values: [...(selectedAttribute.values || []), ...newValues] })
      setBulkValues("")
      toast.success(`${values.length} values added successfully`)
    } catch (error: any) {
      console.error("Failed to bulk add values:", error)
      toast.error(error.response?.data?.message || "Failed to add values")
    }
  }

  // Delete value
  const handleDeleteValue = async (valueId: number) => {
    if (!selectedAttribute) return
    
    try {
      await axios.delete(`${API_BASE_URL}/product-attributes/values/${valueId}`, {
        headers: getAuthHeaders()
      })
      
      const updated = attributes.map(attr => {
        if (attr.attribute_id === selectedAttribute.attribute_id) {
          return { ...attr, values: (attr.values || []).filter(v => v.value_id !== valueId) }
        }
        return attr
      })
      
      setAttributes(updated)
      setSelectedAttribute({ 
        ...selectedAttribute, 
        values: (selectedAttribute.values || []).filter(v => v.value_id !== valueId) 
      })
      toast.success("Value deleted successfully")
    } catch (error: any) {
      console.error("Failed to delete value:", error)
      toast.error(error.response?.data?.message || "Failed to delete value")
    }
  }

  // Get icon for type
  const getTypeIcon = (type: string) => {
    switch (type) {
      case "color":
        return <Palette className="w-4 h-4" />
      case "select":
        return <List className="w-4 h-4" />
      case "number":
        return <Hash className="w-4 h-4" />
      case "size":
        return <CheckSquare className="w-4 h-4" />
      default:
        return <Type className="w-4 h-4" />
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-slate-800 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
              <Layers className="w-8 h-8 text-blue-600" />
              Product Attributes
            </h1>
            <p className="text-slate-600 dark:text-slate-400 mt-1">
              Manage variant types like Size, Color, Brand, Unit Type for your products
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Add Attribute
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search attributes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-400"
          />
        </div>

        {/* Attributes Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            <span className="ml-3 text-slate-500">Loading attributes...</span>
          </div>
        ) : filteredAttributes.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <Palette className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">No attributes found</h3>
            <p className="text-slate-500 mb-6">Get started by creating your first product attribute</p>
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Create Attribute
            </button>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAttributes.map((attribute) => (
            <motion.div
              key={attribute.attribute_id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden hover:shadow-lg transition-shadow"
            >
              {/* Attribute Header */}
              <div className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center text-blue-600">
                      {getTypeIcon(attribute.type)}
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white">
                        {attribute.display_name}
                      </h3>
                      <p className="text-sm text-slate-500">{attribute.name}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openValuesModal(attribute)}
                      className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                      title="Manage values"
                    >
                      <List className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteAttribute(attribute.attribute_id)}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                
                <div className="mt-4 flex items-center gap-3">
                  <span className="px-2 py-1 bg-slate-100 dark:bg-slate-700 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300">
                    Type: {attribute.type}
                  </span>
                  {attribute.is_required && (
                    <span className="px-2 py-1 bg-amber-100 dark:bg-amber-900/30 rounded-md text-xs font-medium text-amber-700">
                      Required
                    </span>
                  )}
                  <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 rounded-md text-xs font-medium text-green-700">
                    {attribute.values.length} values
                  </span>
                </div>
                
                {attribute.description && (
                  <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                    {attribute.description}
                  </p>
                )}
              </div>
              
              {/* Values Preview */}
              {(attribute.values && attribute.values.length > 0) && (
                <div className="px-5 pb-5 border-t border-slate-100 dark:border-slate-700 pt-4">
                  <div className="flex flex-wrap gap-1">
                    {attribute.values.slice(0, 5).map((val) => (
                      <span
                        key={val.value_id || val.id || Math.random()}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-slate-100 dark:bg-slate-700 rounded-md text-xs"
                      >
                        {val.color_code && (
                          <span 
                            className="w-2 h-2 rounded-full border border-slate-300" 
                            style={{ backgroundColor: val.color_code }}
                          />
                        )}
                        {val.display_value}
                      </span>
                    ))}
                    {attribute.values.length > 5 && (
                      <span key="more" className="px-2 py-1 text-xs text-slate-500">
                        +{attribute.values.length - 5} more
                      </span>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </div>
        )}
      </div>

      {/* Add Attribute Modal */}
      <ModalPortal>
        <AnimatePresence>
          {showAddModal && (
            <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/50"
              onClick={() => setShowAddModal(false)}
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative z-[1000000] bg-white dark:bg-slate-800 rounded-2xl w-full max-w-md p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                  Add New Attribute
                </h2>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="space-y-4">
                {/* Name */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Attribute Name (slug)
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value.toLowerCase().replace(/[^a-z_]/g, '') })}
                    placeholder="e.g., color, size, brand"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-400"
                  />
                  {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
                  <p className="text-xs text-slate-500 mt-1">Lowercase with underscores (e.g., unit_type)</p>
                </div>
                
                {/* Display Name */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={formData.display_name}
                    onChange={(e) => setFormData({ ...formData, display_name: e.target.value })}
                    placeholder="e.g., Color, Size, Brand"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-400"
                  />
                  {errors.display_name && <p className="text-red-500 text-sm mt-1">{errors.display_name}</p>}
                </div>
                
                {/* Type */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Type
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-400"
                  >
                    <option value="text">Text (Free input)</option>
                    <option value="number">Number</option>
                    <option value="select">Select (Dropdown)</option>
                    <option value="color">Color</option>
                    <option value="size">Size (with unit)</option>
                    <option value="unit">Unit Type</option>
                  </select>
                </div>
                
                {/* Required */}
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="is_required"
                    checked={formData.is_required}
                    onChange={(e) => setFormData({ ...formData, is_required: e.target.checked })}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-400"
                  />
                  <label htmlFor="is_required" className="text-sm text-slate-700 dark:text-slate-300">
                    Required field
                  </label>
                </div>
                
                {/* Description */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Description (optional)
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Describe this attribute..."
                    rows={2}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-400 resize-none"
                  />
                </div>
              </div>
              
              <div className="flex items-center justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddAttribute}
                  className="px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700"
                >
                  Create Attribute
                </button>
              </div>
            </motion.div>
            </div>
          )}
        </AnimatePresence>
      </ModalPortal>

      {/* Values Modal */}
      <ModalPortal>
        <AnimatePresence>
          {showValuesModal && selectedAttribute && (
            <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/50"
              onClick={() => setShowValuesModal(false)}
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative z-[1000000] bg-white dark:bg-slate-800 rounded-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden"
            >
              <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                    {selectedAttribute.display_name} Values
                  </h2>
                  <p className="text-sm text-slate-500">
                    Add and manage values for this attribute
                  </p>
                </div>
                <button
                  onClick={() => setShowValuesModal(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="p-6 overflow-y-auto max-h-[60vh]">
                {/* Add Single Value */}
                {selectedAttribute.type !== "text" && selectedAttribute.type !== "number" && (
                  <div className="mb-6 p-4 bg-slate-50 dark:bg-slate-900 rounded-xl">
                    <h3 className="font-medium text-slate-900 dark:text-white mb-3">Add Single Value</h3>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={valueFormData.value}
                        onChange={(e) => setValueFormData({ ...valueFormData, value: e.target.value })}
                        placeholder="Value"
                        className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        value={valueFormData.display_value}
                        onChange={(e) => setValueFormData({ ...valueFormData, display_value: e.target.value })}
                        placeholder="Display"
                        className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                      {selectedAttribute.type === "color" && (
                        <input
                          type="color"
                          value={valueFormData.color_code}
                          onChange={(e) => setValueFormData({ ...valueFormData, color_code: e.target.value })}
                          className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                        />
                      )}
                      <button
                        onClick={handleAddValue}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                      >
                        <Plus className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                )}
                
                {/* Bulk Add */}
                {selectedAttribute.type !== "text" && selectedAttribute.type !== "number" && (
                  <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
                    <h3 className="font-medium text-slate-900 dark:text-white mb-3">Bulk Add Values</h3>
                    <p className="text-sm text-slate-500 mb-2">Separate values with commas or new lines</p>
                    <div className="flex gap-2">
                      <textarea
                        value={bulkValues}
                        onChange={(e) => setBulkValues(e.target.value)}
                        placeholder="Red, Green, Blue&#10;or&#10;Red&#10;Green&#10;Blue"
                        rows={2}
                        className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white resize-none"
                      />
                      <button
                        onClick={handleBulkAddValues}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 self-end"
                      >
                        Add All
                      </button>
                    </div>
                  </div>
                )}
                
                {/* Values List */}
                <div>
                  <h3 className="font-medium text-slate-900 dark:text-white mb-3">
                    All Values ({selectedAttribute.values.length})
                  </h3>
                  {selectedAttribute.values.length > 0 ? (
                    <div className="space-y-2">
                      {selectedAttribute.values.map((val) => (
                        <div
                          key={val.value_id}
                          className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-900 rounded-lg"
                        >
                          <div className="flex items-center gap-3">
                            {val.color_code && (
                              <div
                                className="w-6 h-6 rounded-lg border border-slate-200 dark:border-slate-700"
                                style={{ backgroundColor: val.color_code }}
                              />
                            )}
                            <div>
                              <p className="font-medium text-slate-900 dark:text-white">
                                {val.display_value}
                              </p>
                              <p className="text-sm text-slate-500">{val.value}</p>
                            </div>
                          </div>
                          <button
                            onClick={() => val.value_id && handleDeleteValue(val.value_id)}
                            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-500 text-center py-8">
                      No values yet. Add some values above.
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
            </div>
          )}
        </AnimatePresence>
      </ModalPortal>
    </div>
  )
}
