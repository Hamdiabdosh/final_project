"use client"

import { useEffect, useMemo, useState } from "react"
import { motion } from "framer-motion"
import ModalPortal from "@/components/modal-portal"
import axios from "axios"
import { AlertTriangle, Archive, CheckCircle2, ChevronLeft, ChevronRight, Eye, Grid, Layers3, List, Loader2, Package, Plus, Search, Trash2, Upload, X } from "lucide-react"
import { toast } from "sonner"

const API_BASE_URL = "http://localhost:5000/api"
type Status = "draft" | "active" | "archived"
type ProductType = "simple" | "variants"

interface VariantAttribute { attribute_id: number; value_id: number | null; custom_value: string | null; attribute_name?: string; attribute_value?: string }
interface ProductVariant { variant_id: number; sku: string | null; barcode: string | null; cost_price: number | null; retail_price: number | null; wholesale_price: number | null; image: string | null; description: string | null; expiry_date?: string | null; low_threshold: number; retail_max_quantity: number; wholesale_max_quantity: number; branch_id: number | null; is_active: number; attributes?: VariantAttribute[] }
interface Product { product_id: number; name: string; category_id: number | null; supplier_id: number | null; category_name?: string; supplier_name?: string; image: string | null; description?: string | null; sales_type?: string; status?: Status; barcode?: string | null; barcode_enabled?: boolean | number; variant_count?: number; total_stock?: number; stock_quantity?: number; retail_price?: number | null; wholesale_price?: number | null; cost_price?: number | null; variants?: ProductVariant[] }
interface Supplier { supplier_id: number; name: string }
interface Category { category_id: number; name: string }
interface AttributeValue { value_id?: number; id?: number; value: string; display_value?: string }
interface ProductAttribute { attribute_id: number; name: string; display_name: string; description: string | null; values: AttributeValue[] }
interface SelectedAttribute { attribute_id: number; display_name: string; name: string; selectedValues: Array<{ value_id: number | null; label: string; custom_value: string | null }> }
interface VariantDraft { key: string; label: string; variant_id?: number | null; sku: string; barcode: string; cost_price: string; retail_price: string; wholesale_price: string; low_threshold: string; retail_max_quantity: string; wholesale_max_quantity: string; branch_id: string; description: string; expiry_date: string; image: File | string | null; imagePreview: string | null; is_active: boolean; attributes: VariantAttribute[] }

const authHeaders = () => { const token = localStorage.getItem("token"); return token ? { Authorization: `Bearer ${token}` } : {} }
const getImageUrl = (value?: string | null) => !value ? undefined : value.startsWith("http") ? value : value.includes("/uploads/") ? value : `/uploads/${value}`.replace(/\/{2,}/g, "/")
const slug = (value: string) => value.trim().toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 60)
const statusClass = (status?: string) => status === "active" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300" : status === "archived" ? "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200" : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
const variantKey = (attrs: VariantAttribute[]) => [...attrs].sort((a, b) => a.attribute_id - b.attribute_id).map((a) => `${a.attribute_id}:${a.value_id ?? "custom"}:${(a.custom_value || a.attribute_value || "").toLowerCase()}`).join("|")
const variantLabel = (attrs: VariantAttribute[]) => attrs.map((a) => a.attribute_value || a.custom_value || a.attribute_name || "Value").join(" / ")

const buildVariants = (selected: SelectedAttribute[], productName: string, existing: VariantDraft[]) => {
  if (!selected.length || selected.some((a) => !a.selectedValues.length)) return []
  const map = new Map(existing.map((item) => [item.key, item]))
  const walk = (index: number, current: VariantAttribute[]): VariantDraft[] => {
    if (index === selected.length) {
      const key = variantKey(current)
      const old = map.get(key)
      const label = variantLabel(current)
      return [{ key, label, variant_id: old?.variant_id ?? null, sku: old?.sku || `${slug(productName)}-${slug(label)}`, barcode: old?.barcode || "", cost_price: old?.cost_price || "", retail_price: old?.retail_price || "", wholesale_price: old?.wholesale_price || "", low_threshold: old?.low_threshold || "5", retail_max_quantity: old?.retail_max_quantity || "0", wholesale_max_quantity: old?.wholesale_max_quantity || "0", branch_id: old?.branch_id || "", description: old?.description || "", expiry_date: old?.expiry_date || "", image: old?.image || null, imagePreview: old?.imagePreview || null, is_active: old?.is_active ?? true, attributes: current }]
    }
    return selected[index].selectedValues.flatMap((value) => walk(index + 1, [...current, { attribute_id: selected[index].attribute_id, value_id: value.value_id, custom_value: value.custom_value, attribute_name: selected[index].display_name, attribute_value: value.label }]))
  }
  return walk(0, [])
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [attributes, setAttributes] = useState<ProductAttribute[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("All")
  const [statusFilter, setStatusFilter] = useState<"all" | Status>("all")
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid")
  const [showAddModal, setShowAddModal] = useState(false)
  const [showDetailsModal, setShowDetailsModal] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [editingProduct, setEditingProduct] = useState<Product | undefined>(undefined)
  const [loading, setLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [currentStep, setCurrentStep] = useState(1)
  const [productType, setProductType] = useState<ProductType>("simple")
  const [hasExpiry, setHasExpiry] = useState(false)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [selectedAttributes, setSelectedAttributes] = useState<SelectedAttribute[]>([])
  const [customValueDrafts, setCustomValueDrafts] = useState<Record<number, string>>({})
  const [variants, setVariants] = useState<VariantDraft[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formData, setFormData] = useState({ name: "", supplier_id: "", category_id: "", cost_price: "", retail_price: "", wholesale_price: "", barcode: "", description: "", expiry_date: "", sales_type: "both", status: "draft" as Status, barcode_enabled: false })
  const stepLabels = productType === "simple" ? ["Basics", "Pricing", "Review"] : ["Basics", "Attributes", "Values", "Variants", "Review"]

  useEffect(() => { void fetchProducts() }, [searchTerm, statusFilter])
  useEffect(() => { void fetchMeta() }, [])
  useEffect(() => { if (productType === "variants") setVariants((prev) => buildVariants(selectedAttributes, formData.name, prev)) }, [selectedAttributes, formData.name, productType])
  useEffect(() => {
    if (!showAddModal && !showDetailsModal) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => { document.body.style.overflow = previousOverflow }
  }, [showAddModal, showDetailsModal])

  const filteredProducts = useMemo(() => products.filter((p) => selectedCategory === "All" || String(p.category_id ?? "") === selectedCategory), [products, selectedCategory])
  const stats = useMemo(() => [{ label: "Total Products", value: products.length, tone: "from-blue-500/90 to-cyan-500/90" }, { label: "Active", value: products.filter((p) => p.status === "active").length, tone: "from-blue-500/90 to-cyan-500/90" }, { label: "Drafts", value: products.filter((p) => (p.status || "draft") === "draft").length, tone: "from-blue-500/90 to-cyan-500/90" }, { label: "Variant Products", value: products.filter((p) => (p.variant_count || 0) > 0).length, tone: "from-blue-500/90 to-cyan-500/90" }], [products])

  async function fetchProducts() {
    setLoading(true)
    try {
      const params: Record<string, string> = {}
      if (searchTerm.trim()) params.search = searchTerm.trim()
      if (statusFilter !== "all") params.status = statusFilter
      const response = await axios.get(`${API_BASE_URL}/products`, { headers: authHeaders(), params })
      setProducts(response.data?.data || [])
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to load products")
      setProducts([])
    } finally {
      setLoading(false)
    }
  }

  async function fetchMeta() {
    try {
      const [supplierRes, categoryRes, attributeRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/suppliers`, { headers: authHeaders() }),
        axios.get(`${API_BASE_URL}/products/categories/list`, { headers: authHeaders() }),
        axios.get(`${API_BASE_URL}/product-attributes`, { headers: authHeaders() }),
      ])
      setSuppliers(supplierRes.data?.data || [])
      setCategories(categoryRes.data?.data || [])
      setAttributes(attributeRes.data?.data || [])
    } catch (error) {
      console.error(error)
    }
  }

  function resetForm() {
    if (imagePreview?.startsWith("blob:")) URL.revokeObjectURL(imagePreview)
    variants.forEach((variant) => variant.imagePreview?.startsWith("blob:") && URL.revokeObjectURL(variant.imagePreview))
    setFormData({ name: "", supplier_id: "", category_id: "", cost_price: "", retail_price: "", wholesale_price: "", barcode: "", description: "", expiry_date: "", sales_type: "both", status: "draft", barcode_enabled: false })
    setProductType("simple")
    setCurrentStep(1)
    setHasExpiry(false)
    setImageFile(null)
    setImagePreview(null)
    setSelectedAttributes([])
    setCustomValueDrafts({})
    setVariants([])
    setErrors({})
    setEditingProduct(undefined)
  }

  function toggleAttribute(attribute: ProductAttribute) {
    setSelectedAttributes((prev) => prev.some((i) => i.attribute_id === attribute.attribute_id) ? prev.filter((i) => i.attribute_id !== attribute.attribute_id) : [...prev, { attribute_id: attribute.attribute_id, display_name: attribute.display_name, name: attribute.name, selectedValues: [] }])
  }

  function toggleAttributeValue(attributeId: number, value: AttributeValue) {
    const valueId = value.value_id ?? value.id ?? null
    const label = value.display_value || value.value
    setSelectedAttributes((prev) => prev.map((attribute) => attribute.attribute_id !== attributeId ? attribute : { ...attribute, selectedValues: attribute.selectedValues.some((item) => item.value_id === valueId && item.label === label) ? attribute.selectedValues.filter((item) => !(item.value_id === valueId && item.label === label)) : [...attribute.selectedValues, { value_id: valueId, label, custom_value: null }] }))
  }

  function addCustomValue(attributeId: number) {
    const draft = (customValueDrafts[attributeId] || "").trim()
    if (!draft) return
    setSelectedAttributes((prev) => prev.map((attribute) => attribute.attribute_id !== attributeId ? attribute : attribute.selectedValues.some((value) => value.label.toLowerCase() === draft.toLowerCase()) ? attribute : { ...attribute, selectedValues: [...attribute.selectedValues, { value_id: null, label: draft, custom_value: draft }] }))
    setCustomValueDrafts((prev) => ({ ...prev, [attributeId]: "" }))
  }

  function updateVariant(key: string, field: keyof VariantDraft, value: string | boolean | File | null) {
    setVariants((prev) => prev.map((variant) => {
      if (variant.key !== key) return variant
      const updated = { ...variant, [field]: value } as VariantDraft
      if (field === "image") {
        if (variant.imagePreview?.startsWith("blob:")) URL.revokeObjectURL(variant.imagePreview)
        updated.imagePreview = value instanceof File ? URL.createObjectURL(value) : (getImageUrl(typeof value === "string" ? value : null) || null)
      }
      return updated
    }))
  }

  function validateStep(step = currentStep) {
    const nextErrors: Record<string, string> = {}
    if (step === 1) {
      if (!formData.name.trim()) nextErrors.name = "Product name is required"
      if (!formData.category_id) nextErrors.category_id = "Category is required"
      if (formData.barcode_enabled && !formData.barcode.trim() && productType === "simple") nextErrors.barcode = "Enter a barcode or turn barcode off"
    }
    if (productType === "simple" && step === 2) {
      if (!formData.cost_price.trim()) nextErrors.cost_price = "Cost price is required"
      if ((formData.sales_type === "retail" || formData.sales_type === "both") && !formData.retail_price.trim()) nextErrors.retail_price = "Retail price is required"
      if ((formData.sales_type === "wholesale" || formData.sales_type === "both") && !formData.wholesale_price.trim()) nextErrors.wholesale_price = "Wholesale price is required"
    }
    if (productType === "variants" && step === 2 && !selectedAttributes.length) nextErrors.attributes = "Choose at least one attribute"
    if (productType === "variants" && step === 3 && selectedAttributes.some((attribute) => attribute.selectedValues.length === 0)) nextErrors.values = "Every selected attribute needs at least one value"
    if (productType === "variants" && step === 4) {
      if (!variants.length) nextErrors.variants = "Generate at least one variant"
      variants.forEach((variant, index) => {
        if (!variant.sku.trim()) nextErrors[`variant_sku_${index}`] = "Every variant needs a SKU"
        if ((formData.sales_type === "retail" || formData.sales_type === "both") && !variant.retail_price.trim()) nextErrors[`variant_retail_${index}`] = "Retail price is required"
        if ((formData.sales_type === "wholesale" || formData.sales_type === "both") && !variant.wholesale_price.trim()) nextErrors[`variant_wholesale_${index}`] = "Wholesale price is required"
      })
    }
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const goNext = () => validateStep() && setCurrentStep((prev) => Math.min(stepLabels.length, prev + 1))
  const goBack = () => setCurrentStep((prev) => Math.max(1, prev - 1))

  async function handleEditProduct(product: Product) {
    setIsSubmitting(true)
    try {
      const response = await axios.get(`${API_BASE_URL}/products/${product.product_id}`, { headers: authHeaders() })
      const fullProduct = response.data?.data as Product
      const variantsData = fullProduct.variants || []
      setEditingProduct(product)
      setFormData({ name: fullProduct.name || "", supplier_id: fullProduct.supplier_id ? String(fullProduct.supplier_id) : "", category_id: fullProduct.category_id ? String(fullProduct.category_id) : "", cost_price: fullProduct.cost_price != null ? String(fullProduct.cost_price) : "", retail_price: fullProduct.retail_price != null ? String(fullProduct.retail_price) : "", wholesale_price: fullProduct.wholesale_price != null ? String(fullProduct.wholesale_price) : "", barcode: fullProduct.barcode || "", description: fullProduct.description || "", expiry_date: (fullProduct as any).expiry_date || "", sales_type: fullProduct.sales_type || "both", status: (fullProduct.status || "draft") as Status, barcode_enabled: Boolean(fullProduct.barcode_enabled) })
      setHasExpiry(Boolean((fullProduct as any).expiry_date))
      setImagePreview(getImageUrl(fullProduct.image) || null)
      setImageFile(null)
      if (variantsData.length) {
        setProductType("variants")
        const attributeMap = new Map<number, SelectedAttribute>()
        const loadedVariants: VariantDraft[] = variantsData.map((variant) => {
          const attrs = variant.attributes || []
          attrs.forEach((attr) => {
            const existing = attributeMap.get(attr.attribute_id)
            const entry = { value_id: attr.value_id ?? null, label: attr.attribute_value || attr.custom_value || "Value", custom_value: attr.custom_value || null }
            if (existing) {
              if (!existing.selectedValues.some((value) => value.label === entry.label && value.value_id === entry.value_id && value.custom_value === entry.custom_value)) existing.selectedValues.push(entry)
            } else {
              attributeMap.set(attr.attribute_id, { attribute_id: attr.attribute_id, display_name: attr.attribute_name || "Attribute", name: attr.attribute_name || "attribute", selectedValues: [entry] })
            }
          })
          return { key: variantKey(attrs), label: variantLabel(attrs), variant_id: variant.variant_id, sku: variant.sku || "", barcode: variant.barcode || "", cost_price: variant.cost_price != null ? String(variant.cost_price) : "", retail_price: variant.retail_price != null ? String(variant.retail_price) : "", wholesale_price: variant.wholesale_price != null ? String(variant.wholesale_price) : "", low_threshold: String(variant.low_threshold ?? 5), retail_max_quantity: String(variant.retail_max_quantity ?? 0), wholesale_max_quantity: String(variant.wholesale_max_quantity ?? 0), branch_id: variant.branch_id ? String(variant.branch_id) : "", description: variant.description || "", expiry_date: variant.expiry_date || "", image: variant.image || null, imagePreview: getImageUrl(variant.image) || null, is_active: Boolean(variant.is_active), attributes: attrs }
        })
        setSelectedAttributes([...attributeMap.values()])
        setVariants(loadedVariants)
      } else {
        setProductType("simple")
        setSelectedAttributes([])
        setVariants([])
      }
      setCurrentStep(1)
      setShowAddModal(true)
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to load product details")
    } finally {
      setIsSubmitting(false)
    }
  }

  async function openDetails(product: Product) {
    try {
      const response = await axios.get(`${API_BASE_URL}/products/${product.product_id}`, { headers: authHeaders() })
      setSelectedProduct(response.data?.data || product)
    } catch {
      setSelectedProduct(product)
    }
    setShowDetailsModal(true)
  }

  async function handleSaveProduct() {
    if (!validateStep(currentStep)) return
    const finalStep = productType === "simple" ? 3 : 5
    if (currentStep !== finalStep) return setCurrentStep(finalStep)
    setIsSubmitting(true)
    try {
      const body = new FormData()
      body.append("name", formData.name.trim())
      if (formData.category_id) body.append("category_id", formData.category_id)
      if (formData.supplier_id) body.append("supplier_id", formData.supplier_id)
      if (formData.cost_price) body.append("cost_price", formData.cost_price)
      if (formData.retail_price) body.append("retail_price", formData.retail_price)
      if (formData.wholesale_price) body.append("wholesale_price", formData.wholesale_price)
      if (formData.description) body.append("description", formData.description)
      if (formData.sales_type) body.append("sales_type", formData.sales_type)
      body.append("status", formData.status)
      body.append("barcode_enabled", String(formData.barcode_enabled))
      if (formData.barcode_enabled && formData.barcode) body.append("barcode", formData.barcode)
      if (hasExpiry && formData.expiry_date) body.append("expiry_date", formData.expiry_date)
      if (imageFile) body.append("image", imageFile)
      if (productType === "variants") {
        variants.forEach((variant) => variant.image instanceof File && body.append("variant_images", variant.image))
        body.append("variants", JSON.stringify(variants.map((variant) => ({ variant_id: variant.variant_id || null, sku: variant.sku, barcode: formData.barcode_enabled ? variant.barcode || null : null, cost_price: variant.cost_price ? Number(variant.cost_price) : null, retail_price: variant.retail_price ? Number(variant.retail_price) : null, wholesale_price: variant.wholesale_price ? Number(variant.wholesale_price) : null, image: typeof variant.image === "string" ? variant.image : null, has_new_image: variant.image instanceof File, description: variant.description || null, expiry_date: hasExpiry ? variant.expiry_date || null : null, low_threshold: variant.low_threshold ? Number(variant.low_threshold) : 0, retail_max_quantity: variant.retail_max_quantity ? Number(variant.retail_max_quantity) : 0, wholesale_max_quantity: variant.wholesale_max_quantity ? Number(variant.wholesale_max_quantity) : 0, branch_id: variant.branch_id ? Number(variant.branch_id) : null, attributes: variant.attributes, is_active: variant.is_active }))))
      }
      const method = editingProduct ? "put" : "post"
      const url = productType === "variants" ? (editingProduct ? `${API_BASE_URL}/products/with-variants/${editingProduct.product_id}` : `${API_BASE_URL}/products/with-variants`) : (editingProduct ? `${API_BASE_URL}/products/${editingProduct.product_id}` : `${API_BASE_URL}/products`)
      await axios({ method, url, data: body, headers: authHeaders() })
      toast.success(editingProduct ? "Product updated successfully" : "Product created successfully")
      setShowAddModal(false)
      resetForm()
      void fetchProducts()
    } catch (error: any) {
      const apiErrors = error.response?.data?.errors
      if (apiErrors && Array.isArray(apiErrors)) {
        apiErrors.forEach((err: string) => toast.error(err))
      } else {
        toast.error(error.response?.data?.message || "Failed to save product")
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  async function archiveProduct(productId: number) {
    try { await axios.patch(`${API_BASE_URL}/products/${productId}/archive`, {}, { headers: authHeaders() }); toast.success("Product archived successfully"); void fetchProducts() } catch (error: any) { toast.error(error.response?.data?.message || "Failed to archive product") }
  }

  async function deleteProduct(productId: number) {
    if (!window.confirm("Delete this product? If it has history, the backend will archive it instead.")) return
    try { const response = await axios.delete(`${API_BASE_URL}/products/${productId}`, { headers: authHeaders() }); toast.success(response.data?.message || "Product removed"); void fetchProducts() } catch (error: any) { toast.error(error.response?.data?.message || "Failed to delete product") }
  }

  const StepBasics = () => (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div className="space-y-2"><label className="text-sm font-medium">Product name</label><input className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900" value={formData.name} onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))} placeholder="Steel Rod" />{errors.name && <p className="text-sm text-rose-500">{errors.name}</p>}</div>
      <div className="space-y-2"><label className="text-sm font-medium">Product type</label><div className="grid grid-cols-2 gap-3">{(["simple", "variants"] as ProductType[]).map((type) => <button key={type} type="button" onClick={() => { setProductType(type); setCurrentStep(1) }} className={`rounded-2xl border px-4 py-3 text-left ${productType === type ? "border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300" : "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"}`}><p className="font-semibold capitalize">{type}</p><p className="text-xs text-slate-500">{type === "simple" ? "One sellable item" : "Parent product with multiple variants"}</p></button>)}</div></div>
      <div className="space-y-2"><label className="text-sm font-medium">Category</label><select className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900" value={formData.category_id} onChange={(e) => setFormData((p) => ({ ...p, category_id: e.target.value }))}><option value="">Select category</option>{categories.map((category) => <option key={category.category_id} value={category.category_id}>{category.name}</option>)}</select>{errors.category_id && <p className="text-sm text-rose-500">{errors.category_id}</p>}</div>
      <div className="space-y-2"><label className="text-sm font-medium">Supplier</label><select className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900" value={formData.supplier_id} onChange={(e) => setFormData((p) => ({ ...p, supplier_id: e.target.value }))}><option value="">Select supplier</option>{suppliers.map((supplier) => <option key={supplier.supplier_id} value={supplier.supplier_id}>{supplier.name}</option>)}</select></div>
      <div className="space-y-2"><label className="text-sm font-medium">Sales type</label><select className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900" value={formData.sales_type} onChange={(e) => setFormData((p) => ({ ...p, sales_type: e.target.value }))}><option value="both">Retail and Wholesale</option><option value="retail">Retail only</option><option value="wholesale">Wholesale only</option></select></div>
      <div className="space-y-2"><label className="text-sm font-medium">Status</label><select className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900" value={formData.status} onChange={(e) => setFormData((p) => ({ ...p, status: e.target.value as Status }))}><option value="draft">Draft</option><option value="active">Active</option><option value="archived">Archived</option></select></div>
      <div className="space-y-2 lg:col-span-2"><label className="text-sm font-medium">Description</label><textarea rows={4} className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900" value={formData.description} onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))} placeholder="Describe the product for the catalog" /></div>
      <div className="space-y-3 lg:col-span-2">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={formData.barcode_enabled} onChange={(e) => setFormData((p) => ({ ...p, barcode_enabled: e.target.checked, barcode: e.target.checked ? p.barcode : "" }))} />Barcode enabled</label>
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={hasExpiry} onChange={(e) => { setHasExpiry(e.target.checked); if (!e.target.checked) setFormData((p) => ({ ...p, expiry_date: "" })) }} />Product uses expiry dates</label>
        </div>
        {formData.barcode_enabled && <div className="space-y-2"><label className="text-sm font-medium">Parent barcode</label><input className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900" value={formData.barcode} onChange={(e) => setFormData((p) => ({ ...p, barcode: e.target.value }))} placeholder="Optional parent barcode" />{errors.barcode && <p className="text-sm text-rose-500">{errors.barcode}</p>}</div>}
        {hasExpiry && <div className="space-y-2"><label className="text-sm font-medium">Parent expiry date</label><input type="date" className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900" value={formData.expiry_date} onChange={(e) => setFormData((p) => ({ ...p, expiry_date: e.target.value }))} /></div>}
      </div>
      <div className="space-y-2 lg:col-span-2"><label className="text-sm font-medium">Main image</label><label className="flex min-h-24 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-slate-500 transition hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-900/60" htmlFor="product-main-image">{imagePreview ? <img src={imagePreview} alt="Preview" className="h-20 rounded-xl object-cover" /> : <Upload className="mb-2 h-4 w-4" />}<span className="text-xs sm:text-sm">Upload product image</span><input id="product-main-image" type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0] || null; setImageFile(file); if (imagePreview?.startsWith("blob:")) URL.revokeObjectURL(imagePreview); setImagePreview(file ? URL.createObjectURL(file) : null) }} /></label></div>
    </div>
  )

  const StepPricing = () => (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      <div className="space-y-2"><label className="text-sm font-medium">Cost price</label><input className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900" value={formData.cost_price} onChange={(e) => setFormData((p) => ({ ...p, cost_price: e.target.value }))} placeholder="0.00" />{errors.cost_price && <p className="text-sm text-rose-500">{errors.cost_price}</p>}</div>
      <div className="space-y-2"><label className="text-sm font-medium">Retail price</label><input className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900" value={formData.retail_price} onChange={(e) => setFormData((p) => ({ ...p, retail_price: e.target.value }))} placeholder="0.00" />{errors.retail_price && <p className="text-sm text-rose-500">{errors.retail_price}</p>}</div>
      <div className="space-y-2"><label className="text-sm font-medium">Wholesale price</label><input className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900" value={formData.wholesale_price} onChange={(e) => setFormData((p) => ({ ...p, wholesale_price: e.target.value }))} placeholder="0.00" />{errors.wholesale_price && <p className="text-sm text-rose-500">{errors.wholesale_price}</p>}</div>
      <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200 md:col-span-3">Product creation defines the catalog. Stock quantity will be received later using the Receive Stock flow.</div>
    </div>
  )

  const StepAttributes = () => (
    <div className="space-y-4">
      <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300">Choose all attributes that make this product different in real life. Example: `Thickness + Color + Length`.</div>
      {selectedAttributes.length > 3 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-600/50 dark:bg-amber-950/30 dark:text-amber-200">
          <p className="font-semibold flex items-center gap-2"><AlertTriangle className="h-4 w-4" />Warning: {selectedAttributes.length} attributes will create {selectedAttributes.reduce((acc, attr) => acc * (attr.selectedValues.length || 1), 1)} variants. Consider using fewer attributes to keep inventory manageable.</p>
        </div>
      )}
      {errors.attributes && <p className="text-sm text-rose-500">{errors.attributes}</p>}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">{attributes.map((attribute) => { const active = selectedAttributes.some((item) => item.attribute_id === attribute.attribute_id); return <button key={attribute.attribute_id} type="button" onClick={() => toggleAttribute(attribute)} className={`rounded-3xl border p-4 text-left transition ${active ? "border-blue-500 bg-blue-50 dark:bg-blue-500/10" : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900"}`}><div className="mb-2 flex items-center justify-between"><p className="font-semibold">{attribute.display_name}</p>{active && <CheckCircle2 className="h-5 w-5 text-blue-600" />}</div><p className="text-sm text-slate-500">{attribute.description || "Reusable product attribute for professional variant setup."}</p></button> })}</div>
    </div>
  )

  const StepValues = () => (
    <div className="space-y-5">
      {errors.values && <p className="text-sm text-rose-500">{errors.values}</p>}
      {selectedAttributes.map((selected) => { const attribute = attributes.find((item) => item.attribute_id === selected.attribute_id); return <div key={selected.attribute_id} className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-950/70"><div className="mb-4"><h3 className="font-semibold">{selected.display_name}</h3><p className="text-sm text-slate-500">Pick predefined values or add a custom one.</p></div><div className="flex flex-wrap gap-2">{(attribute?.values || []).map((value) => { const valueId = value.value_id ?? value.id ?? null; const label = value.display_value || value.value; const active = selected.selectedValues.some((item) => item.value_id === valueId && item.label === label); return <button key={`${selected.attribute_id}-${label}`} type="button" onClick={() => toggleAttributeValue(selected.attribute_id, value)} className={`rounded-full px-4 py-2 text-sm transition ${active ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"}`}>{label}</button> })}</div><div className="mt-4 flex gap-3"><input className="flex-1 rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900" value={customValueDrafts[selected.attribute_id] || ""} onChange={(e) => setCustomValueDrafts((prev) => ({ ...prev, [selected.attribute_id]: e.target.value }))} placeholder={`Custom ${selected.display_name.toLowerCase()} value`} /><button type="button" onClick={() => addCustomValue(selected.attribute_id)} className="rounded-2xl bg-slate-900 px-4 py-3 text-white dark:bg-white dark:text-slate-900">Add</button></div><div className="mt-4 flex flex-wrap gap-2">{selected.selectedValues.map((value) => <span key={`${selected.attribute_id}-${value.label}`} className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">{value.label}</span>)}</div></div> })}
    </div>
  )

  const StepVariants = () => (
    <div className="space-y-4">
      <div className="rounded-3xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200">{variants.length} combinations generated. Remove the ones your business does not sell.</div>
      {errors.variants && <p className="text-sm text-rose-500">{errors.variants}</p>}
      <div className="space-y-4">{variants.map((variant, index) => <div key={variant.key} className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-950/70"><div className="mb-4 flex items-center justify-between gap-3"><div><p className="font-semibold">{variant.label}</p><p className="text-xs text-slate-500">Variant #{index + 1}</p></div><div className="flex items-center gap-2"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={variant.is_active} onChange={(e) => updateVariant(variant.key, "is_active", e.target.checked)} />Active</label><button type="button" onClick={() => setVariants((prev) => prev.filter((item) => item.key !== variant.key))} className="rounded-full bg-rose-100 p-2 text-rose-600 dark:bg-rose-900/30 dark:text-rose-300"><X className="h-4 w-4" /></button></div></div><div className="grid grid-cols-1 gap-4 lg:grid-cols-3"><div className="space-y-2"><label className="text-sm font-medium">SKU</label><input className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900" value={variant.sku} onChange={(e) => updateVariant(variant.key, "sku", e.target.value)} />{errors[`variant_sku_${index}`] && <p className="text-sm text-rose-500">{errors[`variant_sku_${index}`]}</p>}</div>{formData.barcode_enabled && <div className="space-y-2"><label className="text-sm font-medium">Barcode</label><input className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900" value={variant.barcode} onChange={(e) => updateVariant(variant.key, "barcode", e.target.value)} /></div>}<div className="space-y-2"><label className="text-sm font-medium">Variant image</label><label className="flex min-h-24 cursor-pointer items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900" htmlFor={`variant-${variant.key}`}>{variant.imagePreview ? <img src={variant.imagePreview} alt={variant.label} className="h-16 rounded-xl object-cover" /> : "Upload image"}<input id={`variant-${variant.key}`} type="file" accept="image/*" className="hidden" onChange={(e) => updateVariant(variant.key, "image", e.target.files?.[0] || null)} /></label></div><div className="space-y-2"><label className="text-sm font-medium">Cost price</label><input className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900" value={variant.cost_price} onChange={(e) => updateVariant(variant.key, "cost_price", e.target.value)} /></div><div className="space-y-2"><label className="text-sm font-medium">Retail price</label><input className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900" value={variant.retail_price} onChange={(e) => updateVariant(variant.key, "retail_price", e.target.value)} />{errors[`variant_retail_${index}`] && <p className="text-sm text-rose-500">{errors[`variant_retail_${index}`]}</p>}</div><div className="space-y-2"><label className="text-sm font-medium">Wholesale price</label><input className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900" value={variant.wholesale_price} onChange={(e) => updateVariant(variant.key, "wholesale_price", e.target.value)} />{errors[`variant_wholesale_${index}`] && <p className="text-sm text-rose-500">{errors[`variant_wholesale_${index}`]}</p>}</div><div className="space-y-2"><label className="text-sm font-medium">Low stock threshold</label><input className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900" value={variant.low_threshold} onChange={(e) => updateVariant(variant.key, "low_threshold", e.target.value)} /></div><div className="space-y-2"><label className="text-sm font-medium">Retail max quantity</label><input className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900" value={variant.retail_max_quantity} onChange={(e) => updateVariant(variant.key, "retail_max_quantity", e.target.value)} /></div><div className="space-y-2"><label className="text-sm font-medium">Wholesale max quantity</label><input className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900" value={variant.wholesale_max_quantity} onChange={(e) => updateVariant(variant.key, "wholesale_max_quantity", e.target.value)} /></div>{hasExpiry && <div className="space-y-2"><label className="text-sm font-medium">Expiry date</label><input type="date" className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900" value={variant.expiry_date} onChange={(e) => updateVariant(variant.key, "expiry_date", e.target.value)} /></div>}<div className="space-y-2 lg:col-span-3"><label className="text-sm font-medium">Variant description</label><textarea rows={2} className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900" value={variant.description} onChange={(e) => updateVariant(variant.key, "description", e.target.value)} placeholder="Optional variant note" /></div></div></div>)}</div>
    </div>
  )

  const StepReview = () => (
    <div className="space-y-4">
      <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-950/70"><h3 className="mb-4 font-semibold">Catalog summary</h3><div className="grid grid-cols-1 gap-3 md:grid-cols-2"><div><span className="text-sm text-slate-500">Product</span><p className="font-medium">{formData.name || "-"}</p></div><div><span className="text-sm text-slate-500">Type</span><p className="font-medium capitalize">{productType}</p></div><div><span className="text-sm text-slate-500">Category</span><p className="font-medium">{categories.find((item) => String(item.category_id) === formData.category_id)?.name || "-"}</p></div><div><span className="text-sm text-slate-500">Supplier</span><p className="font-medium">{suppliers.find((item) => String(item.supplier_id) === formData.supplier_id)?.name || "-"}</p></div><div><span className="text-sm text-slate-500">Sales type</span><p className="font-medium">{formData.sales_type}</p></div><div><span className="text-sm text-slate-500">Status</span><p className="font-medium capitalize">{formData.status}</p></div></div></div>
      {productType === "simple" ? <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-950/70"><h3 className="mb-4 font-semibold">Simple product pricing</h3><div className="grid grid-cols-1 gap-3 md:grid-cols-3"><div><span className="text-sm text-slate-500">Cost</span><p className="font-medium">{formData.cost_price || "-"}</p></div><div><span className="text-sm text-slate-500">Retail</span><p className="font-medium">{formData.retail_price || "-"}</p></div><div><span className="text-sm text-slate-500">Wholesale</span><p className="font-medium">{formData.wholesale_price || "-"}</p></div></div></div> : <>
        <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-950/70"><h3 className="mb-4 font-semibold">Selected attributes</h3><div className="flex flex-wrap gap-3">{selectedAttributes.map((attribute) => <div key={attribute.attribute_id} className="rounded-2xl bg-slate-100 px-4 py-3 dark:bg-slate-800"><p className="text-sm font-semibold">{attribute.display_name}</p><p className="text-xs text-slate-500">{attribute.selectedValues.map((value) => value.label).join(", ") || "No values"}</p></div>)}</div></div>
        <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-950/70"><h3 className="mb-4 font-semibold">Variant review</h3><div className="space-y-3">{variants.map((variant) => <div key={variant.key} className="flex items-center justify-between rounded-2xl border border-slate-200 px-4 py-3 dark:border-slate-700"><div><p className="font-medium">{variant.label}</p><p className="text-xs text-slate-500">{variant.sku}</p></div><div className="text-right text-sm"><p>Retail: {variant.retail_price || "-"}</p><p>Wholesale: {variant.wholesale_price || "-"}</p></div></div>)}</div></div>
      </>}
      <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">This save creates the catalog structure only. Physical stock will be added later through Receive Stock, where branch, quantity, cost, and receipt history are tracked professionally.</div>
    </div>
  )

  const renderCurrentStep = () => productType === "simple" ? currentStep === 1 ? StepBasics() : currentStep === 2 ? StepPricing() : StepReview() : currentStep === 1 ? StepBasics() : currentStep === 2 ? StepAttributes() : currentStep === 3 ? StepValues() : currentStep === 4 ? StepVariants() : StepReview()

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-sky-50 to-cyan-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="space-y-4 p-2 md:p-4">
        <motion.div initial={{ opacity: 0, y: -18 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-white/70 bg-white/85 p-4 shadow-[0_25px_80px_-35px_rgba(15,23,42,0.35)] backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-700 dark:bg-sky-900/40 dark:text-sky-300"><Layers3 className="h-3 w-3" />Product Control</p>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-slate-900 dark:text-white">Products</h1>
              <p className="mt-1 max-w-2xl text-xs sm:text-sm text-slate-600 dark:text-slate-300">Manage products like a serious catalog.</p>
            </div>
            <button onClick={() => { resetForm(); setShowAddModal(true) }} className="inline-flex items-center gap-1.5 rounded-xl bg-slate-950 px-3 py-2 text-sm font-semibold text-white transition hover:translate-y-[-1px] hover:bg-slate-800 dark:bg-white dark:text-slate-950 sm:rounded-2xl sm:px-5 sm:py-3"><Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />Add</button>
          </div>
        </motion.div>
        <div className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-4">{stats.map((stat) => <motion.div key={stat.label} whileHover={{ y: -4 }} className={`rounded-2xl bg-gradient-to-br ${stat.tone} p-3 sm:p-5 text-white shadow-lg`}><p className="text-[10px] sm:text-sm text-white/80">{stat.label}</p><p className="mt-1 sm:mt-3 text-xl sm:text-3xl font-black">{stat.value}</p></motion.div>)}</div>
        <div className="rounded-2xl border border-white/60 bg-white/85 p-3 shadow-[0_20px_70px_-40px_rgba(15,23,42,0.4)] backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-1 flex-col gap-2 md:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search..." className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-950" />
              </div>
              <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"><option value="All">All</option>{categories.map((category) => <option key={category.category_id} value={String(category.category_id)}>{category.name}</option>)}</select>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as "all" | Status)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"><option value="all">All</option><option value="draft">Draft</option><option value="active">Active</option><option value="archived">Archived</option></select>
            </div>
            <div className="flex items-center gap-1.5 self-end rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button onClick={() => setViewMode("grid")} className={`rounded-lg px-2 py-1.5 ${viewMode === "grid" ? "bg-white shadow dark:bg-slate-700" : ""}`}><Grid className="h-3.5 w-3.5" /></button>
              <button onClick={() => setViewMode("table")} className={`rounded-lg px-2 py-1.5 ${viewMode === "table" ? "bg-white shadow dark:bg-slate-700" : ""}`}><List className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        </div>
        <div className="p-1 sm:p-2">
          {loading ? (
            <div className="flex items-center justify-center rounded-2xl border border-dashed border-slate-300 p-8 sm:p-16 text-slate-500 dark:border-slate-700"><Loader2 className="mr-2 h-4 w-4 animate-spin" />Loading...</div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {filteredProducts.map((product) => (
                <motion.div key={product.product_id} whileHover={{ y: -2 }} className="overflow-hidden rounded-xl border border-white/80 bg-white shadow-[0_12px_30px_-20px_rgba(15,23,42,0.25)] dark:border-slate-800 dark:bg-slate-900">
                  <div className="relative h-28 sm:h-36 bg-gradient-to-br from-slate-100 via-sky-100 to-cyan-100 dark:from-slate-800 dark:to-slate-900">
                    {getImageUrl(product.image) ? <img src={getImageUrl(product.image)} alt={product.name} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-slate-400"><Package className="h-6 w-6 sm:h-8 sm:w-8" /></div>}
                    <div className="absolute left-2 top-2 flex flex-wrap gap-1">
                      <span className="rounded-full bg-white/90 px-1.5 py-0.5 text-[9px] font-semibold text-slate-700 dark:bg-slate-900/90 dark:text-slate-200">{product.category_name || "NC"}</span>
                      <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${statusClass(product.status)}`}>{product.status || "dft"}</span>
                    </div>
                  </div>
                  <div className="space-y-2 p-2.5 sm:p-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">{product.name}</h3>
                      <p className="mt-0.5 text-[10px] text-slate-500">{product.supplier_name || "-"}</p>
                    </div>
                    <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-50 p-1.5 text-center dark:bg-slate-800/60">
                      <div><p className="text-[8px] uppercase tracking-wide text-slate-500">Cost</p><p className="mt-0.5 text-xs font-semibold">{product.cost_price ?? "-"}</p></div>
                      <div><p className="text-[8px] uppercase tracking-wide text-slate-500">Ret</p><p className="mt-0.5 text-xs font-semibold">{product.retail_price ?? "-"}</p></div>
                      <div><p className="text-[8px] uppercase tracking-wide text-slate-500">Var</p><p className="mt-0.5 text-xs font-semibold">{product.variant_count || 0}</p></div>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-500">
                      <span>{product.total_stock ?? product.stock_quantity ?? 0}</span>
                      <span className="capitalize">{product.sales_type || "both"}</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      <button onClick={() => void openDetails(product)} className="rounded-lg bg-slate-100 p-1.5 text-slate-700 dark:bg-slate-800 dark:text-slate-200"><Eye className="mx-auto h-3 w-3" /></button>
                      <button onClick={() => void handleEditProduct(product)} className="rounded-lg bg-blue-100 p-1.5 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"><ChevronRight className="mx-auto h-3 w-3" /></button>
                      <button onClick={() => void archiveProduct(product.product_id)} className="rounded-lg bg-amber-100 p-1.5 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"><Archive className="mx-auto h-3 w-3" /></button>
                      <button onClick={() => void deleteProduct(product.product_id)} className="rounded-lg bg-rose-100 p-1.5 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300"><Trash2 className="mx-auto h-3 w-3" /></button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-white/80 bg-white shadow-[0_24px_80px_-35px_rgba(15,23,42,0.35)] dark:border-slate-800 dark:bg-slate-900">
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800/60">
                    <tr className="text-left text-slate-500">
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Variants</th>
                      <th className="px-4 py-3">Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((product) => (
                      <tr key={product.product_id} className="border-t border-slate-100 dark:border-slate-800">
                        <td className="px-4 py-3 font-medium">{product.name}</td>
                        <td className="px-4 py-3">{product.category_name || "-"}</td>
                        <td className="px-4 py-3"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass(product.status)}`}>{product.status || "draft"}</span></td>
                        <td className="px-4 py-3">{product.variant_count || 0}</td>
                        <td className="px-4 py-3">{product.total_stock ?? product.stock_quantity ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
        {showAddModal && (
          <ModalPortal>
            <div className="fixed inset-0 z-[9999999] flex items-center justify-center p-2 sm:p-4">
              <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-[2px]" />
              <div className="relative z-10 h-[92vh] w-full max-w-7xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950">
                <div className="grid min-h-[60vh] grid-cols-1 lg:grid-cols-[1.6fr_0.65fr]">
                  <div className="flex min-h-0 flex-col">
                    <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-300">Product Wizard</p>
                        <h2 className="text-xl sm:text-2xl font-black">{editingProduct ? "Edit Product" : "Add Product"}</h2>
                      </div>
                      <button onClick={() => { setShowAddModal(false); resetForm() }} className="rounded-full bg-slate-100 p-1.5 sm:p-2 dark:bg-slate-800"><X className="h-4 w-4 sm:h-5 sm:w-5" /></button>
                    </div>
                    <div className="flex shrink-0 gap-2 overflow-x-auto border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                      {stepLabels.map((label, index) => {
                        const stepNumber = index + 1
                        const active = currentStep === stepNumber
                        const done = currentStep > stepNumber
                        return <div key={label} className={`flex min-w-[120px] items-center gap-2 rounded-xl border px-3 py-2 ${active ? "border-blue-500 bg-blue-50 dark:bg-blue-500/10" : done ? "border-emerald-300 bg-emerald-50 dark:bg-emerald-500/10" : "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"}`}>
                          <div className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${done ? "bg-emerald-500 text-white" : active ? "bg-blue-600 text-white" : "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-200"}`}>{done ? <CheckCircle2 className="h-3 w-3" /> : stepNumber}</div>
                          <div><p className="text-[10px] uppercase tracking-wide text-slate-400">Step {stepNumber}</p><p className="text-xs font-semibold">{label}</p></div>
                        </div>
                      })}
                    </div>
                    <div className="pointer-events-auto min-h-0 flex-1 overflow-y-auto px-4 py-4">{renderCurrentStep()}</div>
                    <div className="flex shrink-0 items-center justify-between border-t border-slate-200 px-4 py-3 dark:border-slate-800">
                      <button onClick={goBack} disabled={currentStep === 1} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700"><ChevronLeft className="h-4 w-4" />Back</button>
                      <div className="flex items-center gap-2">
                        {currentStep < stepLabels.length ? (
                          <button onClick={goNext} className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white dark:bg-white dark:text-slate-950">Next<ChevronRight className="h-4 w-4" /></button>
                        ) : (
                          <button onClick={() => void handleSaveProduct()} disabled={isSubmitting} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}{editingProduct ? "Update" : "Save"}</button>
                        )}
                      </div>
                    </div>
                  </div>
                  <aside className="border-t border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/50 lg:border-t-0 lg:overflow-y-auto">
                    <div className="space-y-4">
                      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-950/70">
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Summary</p>
                        <h3 className="mt-2 text-lg font-bold">{formData.name || "Unnamed"}</h3>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusClass(formData.status)}`}>{formData.status}</span>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 capitalize dark:bg-slate-800 dark:text-slate-200">{productType}</span>
                        </div>
                        <div className="mt-3 space-y-2 text-xs text-slate-500">
                          <p>Cat: {categories.find((c) => String(c.category_id) === formData.category_id)?.name || "-"}</p>
                          <p>Sup: {suppliers.find((s) => String(s.supplier_id) === formData.supplier_id)?.name || "-"}</p>
                        </div>
                      </div>
                      {productType === "variants" && (
                        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-950/70">
                          <h3 className="text-sm font-semibold">Variant Snapshot</h3>
                          <div className="mt-3 grid grid-cols-2 gap-3 text-center">
                            <div className="rounded-xl bg-slate-100 p-2 dark:bg-slate-800"><p className="text-[10px] uppercase text-slate-500">Attr</p><p className="text-xl font-bold">{selectedAttributes.length}</p></div>
                            <div className="rounded-xl bg-slate-100 p-2 dark:bg-slate-800"><p className="text-[10px] uppercase text-slate-500">Var</p><p className="text-xl font-bold">{variants.length}</p></div>
                          </div>
                          {selectedAttributes.length > 3 && (
                            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800 dark:border-amber-800/30 dark:bg-amber-900/20 dark:text-amber-200">
                              <p className="flex items-center gap-1 font-semibold"><AlertTriangle className="h-3 w-3" />Many attributes!</p>
                              <p className="mt-1">Consider reducing to keep inventory manageable.</p>
                            </div>
                          )}
                        </div>
                      )}
                      <div className="rounded-2xl border border-slate-200 bg-white p-3 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-300">
                        <p className="font-semibold">Supervisor note</p>
                        <p className="mt-1">Catalog first. Physical qty added through Receive Stock.</p>
                      </div>
                    </div>
                  </aside>
                </div>
              </div>
            </div>
          </ModalPortal>
        )}
        {showDetailsModal && selectedProduct && (
          <ModalPortal>
            <div className="fixed inset-0 z-[9999999] flex items-center justify-center p-3 sm:p-4">
              <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-[2px]" />
              <div className="relative z-10 max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-[28px] border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-800 dark:bg-slate-950 sm:p-6">
                <div className="mb-5 flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Product Details</p>
                    <h2 className="mt-2 text-2xl font-black">{selectedProduct.name}</h2>
                  </div>
                  <button onClick={() => setShowDetailsModal(false)} className="rounded-full bg-slate-100 p-2 dark:bg-slate-800"><X className="h-5 w-5" /></button>
                </div>
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-[0.95fr_1.05fr]">
                  <div className="space-y-4">
                    <div className="overflow-hidden rounded-3xl bg-slate-100 dark:bg-slate-800">
                      {getImageUrl(selectedProduct.image) ? <img src={getImageUrl(selectedProduct.image)} alt={selectedProduct.name} className="h-72 w-full object-cover" /> : <div className="flex h-72 items-center justify-center text-slate-400"><Package className="h-12 w-12" /></div>}
                    </div>
                    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-700 dark:bg-slate-900/60">
                      <p className="font-semibold">Catalog summary</p>
                      <div className="mt-3 space-y-2 text-slate-500">
                        <p>Category: {selectedProduct.category_name || "-"}</p>
                        <p>Supplier: {selectedProduct.supplier_name || "-"}</p>
                        <p>Status: {selectedProduct.status || "draft"}</p>
                        <p>Variants: {selectedProduct.variants?.length || selectedProduct.variant_count || 0}</p>
                        <p>Stock: {selectedProduct.total_stock ?? selectedProduct.stock_quantity ?? 0}</p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="rounded-3xl border border-slate-200 p-4 dark:border-slate-700">
                      <p className="font-semibold">Description</p>
                      <p className="mt-2 text-sm text-slate-500">{selectedProduct.description || "No description provided."}</p>
                    </div>
                    {!!selectedProduct.variants?.length && (
                      <div className="rounded-3xl border border-slate-200 p-4 dark:border-slate-700">
                        <p className="mb-3 font-semibold">Variants</p>
                        <div className="space-y-3">
                          {selectedProduct.variants?.map((variant) => (
                            <div key={variant.variant_id} className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-900/60">
                              <div className="flex items-center justify-between gap-3">
                                <div>
                                  <p className="font-medium">{variant.attributes?.map((a) => a.attribute_value || a.custom_value).join(" / ") || variant.sku || "Variant"}</p>
                                  <p className="text-xs text-slate-500">{variant.sku}</p>
                                </div>
                                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${variant.is_active ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300" : "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200"}`}>{variant.is_active ? "Active" : "Inactive"}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {!selectedProduct.variants?.length && (
                      <div className="rounded-3xl border border-slate-200 p-4 dark:border-slate-700">
                        <p className="font-semibold">Simple product pricing</p>
                        <div className="mt-3 grid grid-cols-3 gap-3 text-sm">
                          <div><p className="text-slate-500">Cost</p><p className="font-medium">{selectedProduct.cost_price ?? "-"}</p></div>
                          <div><p className="text-slate-500">Retail</p><p className="font-medium">{selectedProduct.retail_price ?? "-"}</p></div>
                          <div><p className="text-slate-500">Wholesale</p><p className="font-medium">{selectedProduct.wholesale_price ?? "-"}</p></div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </ModalPortal>
        )}
        {!loading && filteredProducts.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-8 text-center dark:border-slate-700 dark:bg-slate-900/70">
            <AlertTriangle className="mx-auto mb-2 h-6 w-6 text-slate-400" />
            <h3 className="text-base font-bold">No products found</h3>
            <p className="mt-1 text-xs text-slate-500">Create a new product with the wizard.</p>
          </div>
        )}
      </div>
    </div>
  )
}
