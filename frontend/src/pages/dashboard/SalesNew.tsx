"use client"

import { useEffect, useMemo, useState } from "react"
import { ArrowLeft, Grip, Info, Printer, Search, Upload, X } from "lucide-react"
import Link from "@/src/lib/next-link"
import { getAuthToken } from "@/lib/auth"
import { motion } from "framer-motion"
import ModalPortal from "@/components/modal-portal"
import VariantSelectorModal from "../../components/VariantSelectorModal"

interface Product {
  product_id: number
  product_name: string
  sku: string
  category?: string
  quantity: number
  retail_price: number
  wholesale_price: number
  wholesale_quantity?: number
  sales_type?: "retail" | "wholesale" | "both"
  is_active: boolean
  image_url?: string
}

interface Customer {
  customer_id: number
  name: string
  type: string
  phone: string
  tin_number: string
  is_vip: boolean
}

const resolveMediaUrl = (rawPath?: string | null): string | undefined => {
  if (!rawPath) return undefined
  let cleaned = String(rawPath).trim()
  cleaned = cleaned.replace(/^['"]+|['"]+$/g, "")
  cleaned = cleaned.replace(/\\/g, "/")
  cleaned = cleaned.replace(/\/{2,}/g, "/")
  if (!cleaned) return undefined

  if (cleaned.startsWith("http://") || cleaned.startsWith("https://")) return cleaned

  const uploadsIndex = cleaned.toLowerCase().indexOf("/uploads/")
  if (uploadsIndex >= 0) {
    cleaned = cleaned.slice(uploadsIndex)
  } else if (cleaned.toLowerCase().startsWith("uploads/")) {
    cleaned = `/${cleaned}`
  } else if (!cleaned.startsWith("/")) {
    cleaned = `/uploads/${cleaned}`
  }

  return cleaned
}

const normalizeProduct = (product: any): Product => ({
  product_id: Number(product?.product_id) || 0,
  product_name: String(product?.product_name || product?.name || "Unnamed Product"),
  sku: String(product?.sku || product?.barcode || ""),
  category: String(product?.category || product?.category_name || ""),
  quantity: Number(product?.quantity ?? product?.stock_quantity) || 0,
  retail_price: Number(product?.retail_price) || 0,
  wholesale_price: Number(product?.wholesale_price) || 0,
  wholesale_quantity: Number(product?.wholesale_quantity ?? product?.wholesale_max_quantity) || 0,
  sales_type: (product?.sales_type === "retail" || product?.sales_type === "wholesale" || product?.sales_type === "both")
    ? product.sales_type
    : "both",
  is_active: product?.is_active !== false && product?.is_active !== 0,
  image_url: resolveMediaUrl(product?.image_url || product?.image || "") || "",
})

interface CartItem {
  id: number
  variantId?: number  // For product variants (e.g., specific thickness)
  name: string
  price: number
  qty: number
  pricingType: "retail" | "wholesale"
  image?: string
}

const mockProducts: Product[] = [
  {
    product_id: 101,
    product_name: "Blue long-sleeve men's shirt",
    sku: "SHIRT-BLUE-001",
    category: "Men",
    quantity: 34,
    retail_price: 499,
    wholesale_price: 3990,
    wholesale_quantity: 12,
    is_active: true,
    image_url: "https://images.unsplash.com/photo-1603251578711-3290ca1a0185?auto=format&fit=crop&w=900&q=80",
  },
  {
    product_id: 102,
    product_name: "Elegant striped blouse",
    sku: "TOP-STRIPE-021",
    category: "Women",
    quantity: 12,
    retail_price: 2499,
    wholesale_price: 20990,
    wholesale_quantity: 10,
    is_active: true,
    image_url: "https://images.unsplash.com/photo-1520975693416-35a4c66b61f6?auto=format&fit=crop&w=900&q=80",
  },
  {
    product_id: 103,
    product_name: "Beige women's high-waisted",
    sku: "SHORT-BEIGE-007",
    category: "Women",
    quantity: 18,
    retail_price: 1199,
    wholesale_price: 10990,
    wholesale_quantity: 12,
    is_active: true,
    image_url: "https://images.unsplash.com/photo-1583743089695-4b816a340f82?auto=format&fit=crop&w=900&q=80",
  },
  {
    product_id: 104,
    product_name: "Elegant long-sleeved green",
    sku: "DRESS-GREEN-010",
    category: "Women",
    quantity: 9,
    retail_price: 1520,
    wholesale_price: 13990,
    wholesale_quantity: 10,
    is_active: true,
    image_url: "https://images.unsplash.com/photo-1520975859018-1bce5f2a92b8?auto=format&fit=crop&w=900&q=80",
  },
  {
    product_id: 105,
    product_name: "Unisex casual hoodie",
    sku: "HOODIE-UNI-003",
    category: "Unisex",
    quantity: 20,
    retail_price: 1899,
    wholesale_price: 17490,
    wholesale_quantity: 10,
    is_active: true,
    image_url: "https://images.unsplash.com/photo-1618354691459-c9c76b8c7c90?auto=format&fit=crop&w=900&q=80",
  },
  {
    product_id: 106,
    product_name: "Kids cotton t-shirt pack",
    sku: "KIDS-TSHIRT-002",
    category: "Kids",
    quantity: 44,
    retail_price: 799,
    wholesale_price: 7490,
    wholesale_quantity: 12,
    is_active: true,
    image_url: "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=900&q=80",
  },
]

const mockBranches = ["Main Branch", "Bole Branch", "Piassa Branch"]

export default function SalesNewPage() {
  const token = getAuthToken()
  const [products, setProducts] = useState<Product[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [search, setSearch] = useState("")
  const [activeCategory, setActiveCategory] = useState("All Products")
  const [activeSalesType, setActiveSalesType] = useState<"all" | "retail" | "wholesale" | "both">("all")
  const [taxRate] = useState(0.15)
  const [discountPercentage, setDiscountPercentage] = useState(10) // Default 10% discount
  const [discountApproved, setDiscountApproved] = useState(false) // For discounts above default
  const [branch, setBranch] = useState(mockBranches[0])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [customerSearch, setCustomerSearch] = useState("")
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false)
  
  // Customer type selection for invoice
  const [customerType, setCustomerType] = useState<'walkin' | 'company' | 'government'>('walkin')
  const [customerName, setCustomerName] = useState("") // For new company/government customers
  const [customerTIN, setCustomerTIN] = useState("") // For company/government TIN
  
  const [paymentMethod, setPaymentMethod] = useState<"Cash" | "Bank Transfer" | "Mobile Agent">("Cash")
  const [paymentProof, setPaymentProof] = useState<File | null>(null)
  const [transactionRef, setTransactionRef] = useState("")
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [showInvoiceModal, setShowInvoiceModal] = useState(false)
  const [variants, setVariants] = useState<any[]>([])
  const [loadingVariants, setLoadingVariants] = useState(false)
  const [lastSaleResult, setLastSaleResult] = useState<any>(null)

  // Check if selected customer requires tax invoice (Business or Government)
  const requiresTaxInvoice = customerType !== 'walkin'

  // Check if customer has TIN number (for company/government)
  const hasValidTIN = customerTIN && customerTIN.trim() !== ''

  // Can proceed with sale based on customer type
  const canProceedWithSale = !requiresTaxInvoice || hasValidTIN

  useEffect(() => {
    const loadProducts = async () => {
      if (!token) return
      try {
        const response = await fetch("/api/products", {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        })
        if (response.ok) {
          const data = await response.json()
          // Handle different API response formats
          const productsArray = Array.isArray(data) ? data : (data.data || data.products || [])
          const normalized = (productsArray || []).map(normalizeProduct).filter((p: Product) => p.product_id > 0)
          setProducts(normalized)
          return
        }
        setProducts([])
      } catch (error) {
        console.error("Failed to load products:", error)
        setProducts([])
      }
    }
    loadProducts()
  }, [token])

  // Load customers for selection
  useEffect(() => {
    const loadCustomers = async () => {
      if (!token) return
      try {
        const response = await fetch("/api/customers/dropdown", {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        })
        if (response.ok) {
          const data = await response.json()
          setCustomers(data || [])
          // Set Walk-in Customer (ID = 1) as default
          const walkInCustomer = data?.find((c: Customer) => c.customer_id === 1)
          if (walkInCustomer) {
            setSelectedCustomer(walkInCustomer)
          }
        }
      } catch (error) {
        console.error("Failed to load customers:", error)
      }
    }
    loadCustomers()
  }, [token])

  const filteredCustomers = useMemo(() => {
    if (!customerSearch) return customers.slice(0, 10)
    const q = customerSearch.toLowerCase()
    return customers.filter(c => 
      c.name.toLowerCase().includes(q) || 
      c.phone?.toLowerCase().includes(q)
    ).slice(0, 10)
  }, [customers, customerSearch])

  const categories = useMemo(() => {
    const set = new Set<string>()
    products.forEach((p) => {
      if (p.is_active === false) return
      const c = (p.category || "").trim()
      if (c) set.add(c)
    })
    return ["All Products", ...Array.from(set).sort((a, b) => a.localeCompare(b))]
  }, [products])

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (p.is_active === false) return false
      const q = search.toLowerCase()
      const productName = String(p.product_name || "").toLowerCase()
      const sku = String(p.sku || "").toLowerCase()
      const matchesQuery = productName.includes(q) || sku.includes(q)
      const matchesCategory = activeCategory === "All Products" ? true : (p.category || "").toLowerCase() === activeCategory.toLowerCase()
      const salesType = p.sales_type || "both"
      const matchesSalesType = activeSalesType === "all" ? true : salesType === activeSalesType
      return matchesQuery && matchesCategory && matchesSalesType
    })
  }, [products, search, activeCategory, activeSalesType])

  const addToCart = (product: Product, pricingType: CartItem["pricingType"] = "retail", variantId?: number) => {
    const unitPrice = pricingType === "wholesale" ? (product.wholesale_price || 0) : (product.retail_price || 0)
    if (unitPrice <= 0) {
      alert(`This product has no valid ${pricingType} price set.`)
      return
    }
    const existing = cart.find((c) => c.id === product.product_id && c.pricingType === pricingType && c.variantId === variantId)
    if (existing) {
      setCart(cart.map((c) => (c.id === existing.id && c.pricingType === existing.pricingType && c.variantId === existing.variantId ? { ...c, qty: c.qty + 1 } : c)))
      return
    }
    setCart([
      ...cart,
      {
        id: product.product_id,
        name: product.product_name,
        price: unitPrice,
        qty: 1,
        pricingType,
        image: resolveMediaUrl(product.image_url) || "",
        variantId: variantId || undefined,
      },
    ])
  }

  // Fetch variants for a product when selected
  const handleProductClick = async (product: Product) => {
    if (!token) return
    setLoadingVariants(true)
    try {
      const response = await fetch(`/api/variants/product/${product.product_id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (response.ok) {
        const data = await response.json()
        const variantsList = data.data || data || []
        setVariants(variantsList)
        if (variantsList.length > 0) {
          // Show variant selection modal
          setSelectedProduct(product)
        } else {
          // No variants, go directly to pricing selection
          setVariants([])
          setSelectedProduct(product)
        }
      } else {
        setVariants([])
        setSelectedProduct(product)
      }
    } catch (error) {
      console.error('Error fetching variants:', error)
      setVariants([])
      setSelectedProduct(product)
    } finally {
      setLoadingVariants(false)
    }
  }

  const handleVariantSelect = (variant: any, pricingType: "retail" | "wholesale") => {
    if (!selectedProduct) return
    const variantPrice = pricingType === "wholesale" ? (variant.wholesale_price || 0) : (variant.retail_price || 0)
    const existing = cart.find((c) => c.id === selectedProduct.product_id && c.pricingType === pricingType && c.variantId === variant.variant_id)
    if (existing) {
      setCart(cart.map((c) => (c.id === existing.id && c.pricingType === existing.pricingType && c.variantId === existing.variantId ? { ...c, qty: c.qty + 1 } : c)))
    } else {
      setCart([
        ...cart,
        {
          id: selectedProduct.product_id,
          name: selectedProduct.product_name,
          price: variantPrice,
          qty: 1,
          pricingType,
          image: resolveMediaUrl(selectedProduct.image_url) || "",
          variantId: variant.variant_id,
        },
      ])
    }
    setSelectedProduct(null)
    setVariants([])
  }

  const onDragStart = (e: any, product: Product) => {
    e.dataTransfer.setData("text/plain", String(product.product_id))
  }

  const onDropCart = (e: any) => {
    e.preventDefault()
    const id = Number(e.dataTransfer.getData("text/plain"))
    const product = products.find((p) => p.product_id === id)
    if (product) handleProductClick(product)
  }

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0)
  const discountAmount = (subtotal * discountPercentage) / 100
  const taxableAmount = subtotal - discountAmount
  const tax = Math.round(taxableAmount * taxRate * 100) / 100
  const total = Math.max(0, taxableAmount + tax)

  const printReceipt = () => {
    if (cart.length === 0) return
    const rows = cart
      .map(
        (i) =>
          `<tr><td style="padding:8px 0;border-bottom:1px solid #e2e8f0">${i.name} <span style="color:#64748b;font-size:12px">(${i.pricingType})</span></td><td style="text-align:center;border-bottom:1px solid #e2e8f0">${i.qty}</td><td style="text-align:right;border-bottom:1px solid #e2e8f0">ETB ${(i.price * i.qty).toLocaleString()}</td></tr>`
      )
      .join("")
    const w = window.open("", "_blank", "width=520,height=760")
    if (!w) return
    w.document.write(`
      <html><body style="font-family:Arial;padding:24px;color:#0f172a">
      <h2 style="margin:0">Sami General Trading</h2>
      <p style="color:#64748b;font-size:12px">Sales Receipt - ${new Date().toLocaleString()}</p>
      <table style="width:100%;border-collapse:collapse">
      <thead><tr><th style="text-align:left">Item</th><th>Qty</th><th style="text-align:right">Total</th></tr></thead>
      <tbody>${rows}</tbody></table>
      <div style="margin-top:12px;border-top:1px solid #e2e8f0;padding-top:12px;font-weight:700">Grand Total: ETB ${total.toLocaleString()}</div>
      </body></html>
    `)
    w.document.close()
    w.print()
  }

  return (
    <div className="sales-page min-h-screen bg-gradient-to-br from-slate-100 via-slate-50 to-slate-100 p-2 md:p-3 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-3 flex w-full items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/sales"
            className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-white/80 shadow-[0_10px_25px_rgba(15,23,42,0.08)] ring-1 ring-slate-200/70 backdrop-blur hover:bg-white dark:bg-slate-900/70 dark:ring-slate-700/70"
          >
            <ArrowLeft className="h-4 w-4 text-slate-700 dark:text-slate-200" />
          </Link>
          <div className="leading-tight">
            <h1 className="text-xl font-semibold text-slate-900 dark:text-white">New Sale</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">Branch • Products • Cart</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            className="h-10 rounded-2xl bg-white/80 px-3 text-sm font-semibold text-slate-800 shadow-[0_10px_25px_rgba(15,23,42,0.08)] ring-1 ring-slate-200/70 outline-none backdrop-blur hover:bg-white dark:bg-slate-900/70 dark:text-slate-100 dark:ring-slate-700/70"
            aria-label="Select branch"
          >
            {mockBranches.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          <button
            onClick={printReceipt}
            disabled={cart.length === 0}
            className="inline-flex items-center gap-2 rounded-2xl bg-white/80 px-3 py-2 text-sm font-semibold text-slate-800 shadow-[0_10px_25px_rgba(15,23,42,0.08)] ring-1 ring-slate-200/70 backdrop-blur hover:bg-white disabled:opacity-50 dark:bg-slate-900/70 dark:text-slate-100 dark:ring-slate-700/70"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>
        </div>
      </motion.div>

      <div className="grid w-full grid-cols-1 gap-3 lg:grid-cols-12">
        {/* Left: Products */}
        <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="lg:col-span-7 xl:col-span-8">
          <div className="rounded-[26px] bg-white/75 p-3 shadow-[0_18px_45px_rgba(15,23,42,0.08)] ring-1 ring-slate-200/70 backdrop-blur dark:bg-slate-900/60 dark:ring-slate-700/70">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">List Products</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{filteredProducts.length} items</p>
              </div>
              <div className="flex flex-1 items-center justify-end gap-2">
                <select
                  value={activeCategory}
                  onChange={(e) => setActiveCategory(e.target.value)}
                  className="h-10 rounded-2xl bg-white/80 px-3 text-sm font-semibold text-slate-800 ring-1 ring-slate-200/70 outline-none hover:bg-white dark:bg-slate-950/30 dark:text-slate-100 dark:ring-slate-700/70"
                  aria-label="Select category"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={activeSalesType}
                  onChange={(e) => setActiveSalesType(e.target.value as "all" | "retail" | "wholesale" | "both")}
                  className="h-10 rounded-2xl bg-white/80 px-3 text-sm font-semibold text-slate-800 ring-1 ring-slate-200/70 outline-none hover:bg-white dark:bg-slate-950/30 dark:text-slate-100 dark:ring-slate-700/70"
                  aria-label="Filter by sales type"
                >
                  <option value="all">All Sales Types</option>
                  <option value="retail">Retail Only</option>
                  <option value="wholesale">Wholesale Only</option>
                  <option value="both">Both</option>
                </select>
                <div className="relative w-full max-w-md">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search"
                    className="w-full rounded-2xl bg-white/90 py-2.5 pl-10 pr-3 text-sm text-slate-900 shadow-inner ring-1 ring-slate-200/80 outline-none focus:ring-2 focus:ring-slate-300 dark:bg-slate-950/40 dark:text-slate-100 dark:ring-slate-700/80"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
              {filteredProducts.map((product) => (
                <motion.div
                  key={product.product_id}
                  draggable
                  onDragStart={(e) => onDragStart(e, product)}
                  onClick={() => handleProductClick(product)}
                  whileHover={{ y: -4 }}
                  className="group rounded-[22px] bg-white/85 p-2 shadow-[0_16px_32px_rgba(15,23,42,0.10)] ring-1 ring-slate-200/70 transition dark:bg-slate-950/25 dark:ring-slate-700/70"
                >
                  <div className="relative overflow-hidden rounded-[18px] bg-slate-100 dark:bg-slate-800">
                    <div className="aspect-[4/3] w-full">
                      {product.image_url ? (
                        <img src={resolveMediaUrl(product.image_url)} alt={product.product_name} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-2xl font-bold text-slate-400">
                          {product.product_name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="absolute right-2 top-2 rounded-full bg-white/85 p-1 text-slate-700 shadow ring-1 ring-slate-200/70 dark:bg-slate-900/70 dark:text-slate-100 dark:ring-slate-700/70">
                      <Grip className="h-3 w-3" />
                    </div>
                    <button
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        // Fetch variants and show modal
                        handleProductClick(product)
                      }}
                      className="absolute left-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/85 text-slate-700 shadow ring-1 ring-slate-200/70 hover:bg-white dark:bg-slate-900/70 dark:text-slate-100 dark:ring-slate-700/70"
                      aria-label="View product details"
                      type="button"
                    >
                      <Info className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-2">
                    <p className="line-clamp-2 text-[13px] font-semibold leading-4 text-slate-900 dark:text-white">{product.product_name}</p>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>Stock</span>
                      <span>{product.quantity || 0}</span>
                    </div>

                    <div className={`mt-2 grid gap-2 ${product.sales_type === "both" ? "grid-cols-2" : "grid-cols-1"}`}>
                      {(product.sales_type === "retail" || product.sales_type === "both" || !product.sales_type) && (
                        <button
                          onClick={(e) => {
                            e.preventDefault()
                            e.stopPropagation()
                            handleProductClick(product)
                          }}
                          className="flex items-center justify-between rounded-2xl bg-slate-100 px-2 py-2 text-[12px] font-semibold text-slate-900 ring-1 ring-slate-200/80 hover:bg-slate-200/60 dark:bg-slate-900/60 dark:text-slate-100 dark:ring-slate-700/80"
                          type="button"
                        >
                          <span>Retail</span>
                          <span className="text-xs font-bold">ETB {(product.retail_price || 0).toLocaleString()}</span>
                        </button>
                      )}
                      {(product.sales_type === "wholesale" || product.sales_type === "both") && (
                        <button
                          onClick={(e) => {
                            e.preventDefault()
                            e.stopPropagation()
                            handleProductClick(product)
                          }}
                          className="flex items-center justify-between rounded-2xl bg-white/80 px-2 py-2 text-[12px] font-semibold text-slate-900 ring-1 ring-slate-200/80 hover:bg-white dark:bg-slate-950/30 dark:text-slate-100 dark:ring-slate-700/80"
                          type="button"
                        >
                          <span className="truncate">Wholesale</span>
                          <span className="text-xs font-bold">
                            ETB {(product.wholesale_price || 0).toLocaleString()}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* Right: Cart + Customer */}
        <motion.aside
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={onDropCart}
          className="lg:col-span-5 xl:col-span-4"
        >
          <div className="space-y-4">
            <div className="rounded-[26px] bg-white/75 p-3 shadow-[0_18px_45px_rgba(15,23,42,0.08)] ring-1 ring-slate-200/70 backdrop-blur dark:bg-slate-900/60 dark:ring-slate-700/70">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">Cart Details</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {cart.reduce((n, i) => n + i.qty, 0)} Items Selected
                  </p>
                </div>
                <button
                  onClick={() => setCart([])}
                  disabled={cart.length === 0}
                  className="text-sm font-medium text-rose-600 hover:text-rose-700 disabled:opacity-40"
                >
                  Clear all items
                </button>
              </div>

              <div className="max-h-[320px] space-y-3 overflow-y-auto pr-1">
                {cart.length === 0 ? (
                  <div className="rounded-[22px] bg-slate-50 p-6 text-center text-sm text-slate-500 ring-1 ring-slate-200/70 dark:bg-slate-950/30 dark:text-slate-400 dark:ring-slate-700/70">
                    Drop products here
                  </div>
                ) : (
                  cart.map((item) => (
                    <div
                      key={`${item.id}:${item.pricingType}`}
                      className="flex items-center gap-3 rounded-[22px] bg-white/80 p-3 ring-1 ring-slate-200/70 dark:bg-slate-950/20 dark:ring-slate-700/70"
                    >
                      <div className="h-14 w-14 overflow-hidden rounded-[18px] bg-slate-100 ring-1 ring-slate-200/70 dark:bg-slate-800 dark:ring-slate-700/70">
                        {item.image ? (
                          <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-sm font-bold text-slate-400">
                            {item.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{item.name}</p>
                        <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 ring-1 ring-slate-200/70 dark:bg-slate-900/60 dark:ring-slate-700/70">
                            {item.pricingType === "wholesale" ? "Wholesale" : "Retail"}
                          </span>
                        </div>
                        <div className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">ETB {(item.price * item.qty).toLocaleString()}</div>
                        <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Unit: ETB {item.price.toLocaleString()}</div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex items-center rounded-2xl bg-slate-50 px-2 py-1.5 ring-1 ring-slate-200/70 dark:bg-slate-950/30 dark:ring-slate-700/70">
                          <button
                            onClick={() => setCart(cart.map((c) => (c.id === item.id && c.pricingType === item.pricingType ? { ...c, qty: Math.max(1, c.qty - 1) } : c)))}
                            className="h-7 w-7 rounded-xl bg-white text-slate-900 ring-1 ring-slate-200/70 hover:bg-slate-100 dark:bg-slate-900/70 dark:text-slate-100 dark:ring-slate-700/70"
                          >
                            –
                          </button>
                          <span className="w-8 text-center text-sm font-semibold text-slate-900 dark:text-white">{item.qty}</span>
                          <button
                            onClick={() => setCart(cart.map((c) => (c.id === item.id && c.pricingType === item.pricingType ? { ...c, qty: c.qty + 1 } : c)))}
                            className="h-7 w-7 rounded-xl bg-white text-slate-900 ring-1 ring-slate-200/70 hover:bg-slate-100 dark:bg-slate-900/70 dark:text-slate-100 dark:ring-slate-700/70"
                          >
                            +
                          </button>
                        </div>
                        <button
                          onClick={() => setCart(cart.filter((c) => !(c.id === item.id && c.pricingType === item.pricingType)))}
                          className="h-9 w-9 rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-200/70 hover:bg-rose-100/70 dark:bg-rose-950/30 dark:text-rose-300 dark:ring-rose-900/50"
                          aria-label="Remove item"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-[26px] bg-white/75 p-3 shadow-[0_18px_45px_rgba(15,23,42,0.08)] ring-1 ring-slate-200/70 backdrop-blur dark:bg-slate-900/60 dark:ring-slate-700/70">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">Customer information</h2>
                <button
                  onClick={() => {
                    setPaymentMethod("Cash")
                    setPaymentProof(null)
                    setTransactionRef("")
                  }}
                  className="h-9 w-9 rounded-2xl bg-white/80 text-slate-700 ring-1 ring-slate-200/70 hover:bg-white dark:bg-slate-950/30 dark:text-slate-200 dark:ring-slate-700/70"
                  aria-label="Reset customer fields"
                >
                  …
                </button>
              </div>

              {/* Customer Type Selection */}
              <div className="mt-4">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Customer Type *</label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCustomerType('walkin')
                      setCustomerName("")
                      setCustomerTIN("")
                      setSelectedCustomer(null)
                    }}
                    className={`rounded-2xl px-3 py-2 text-sm font-semibold ring-1 transition ${
                      customerType === 'walkin'
                        ? 'bg-teal-100 text-teal-700 ring-teal-300 dark:bg-teal-900/30 dark:text-teal-300'
                        : 'bg-slate-100 text-slate-600 ring-slate-200 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    🚶 Walk-in
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomerType('company')
                      setCustomerName("")
                      setCustomerTIN("")
                      setSelectedCustomer(null)
                    }}
                    className={`rounded-2xl px-3 py-2 text-sm font-semibold ring-1 transition ${
                      customerType === 'company'
                        ? 'bg-blue-100 text-blue-700 ring-blue-300 dark:bg-blue-900/30 dark:text-blue-300'
                        : 'bg-slate-100 text-slate-600 ring-slate-200 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    🏢 Company
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomerType('government')
                      setCustomerName("")
                      setCustomerTIN("")
                      setSelectedCustomer(null)
                    }}
                    className={`rounded-2xl px-3 py-2 text-sm font-semibold ring-1 transition ${
                      customerType === 'government'
                        ? 'bg-purple-100 text-purple-700 ring-purple-300 dark:bg-purple-900/30 dark:text-purple-300'
                        : 'bg-slate-100 text-slate-600 ring-slate-200 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    🏛 Government
                  </button>
                </div>
              </div>

              {/* Company/Government Customer Details (TIN Required) */}
              {customerType !== 'walkin' && (
                <div className="mt-4 space-y-3">
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      {customerType === 'company' ? 'Company Name' : 'Government Agency Name'} *
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder={customerType === 'company' ? 'Enter company name' : 'Enter agency name'}
                      className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      TIN (Tax Identification Number) *
                    </label>
                    <input
                      type="text"
                      value={customerTIN}
                      onChange={(e) => setCustomerTIN(e.target.value)}
                      placeholder="Enter TIN number"
                      className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    <p className="mt-1 text-xs text-amber-600">TIN required for VAT invoice compliance</p>
                  </div>
                </div>
              )}

              {/* Invoice Type Indicator */}
              {customerType !== 'walkin' && customerName && customerTIN && (
                <div className="mt-3 rounded-lg bg-emerald-50 border border-emerald-200 p-3">
                  <div className="flex items-center gap-2">
                    <Info className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                    <p className="text-xs text-emerald-800">
                      <span className="font-medium">VAT Invoice</span> will be generated with TIN: {customerTIN}
                    </p>
                  </div>
                </div>
              )}
              </div>

              <div className="mt-4">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Payment method</label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(["Cash", "Bank Transfer", "Mobile Agent"] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => {
                        setPaymentMethod(m)
                        if (m === "Cash") {
                          setPaymentProof(null)
                          setTransactionRef("")
                        }
                      }}
                      className={`rounded-2xl px-3 py-2 text-sm font-semibold ring-1 transition ${
                        paymentMethod === m
                          ? "bg-slate-900 text-white ring-slate-900 dark:bg-white dark:text-slate-900 dark:ring-white"
                          : "bg-white/80 text-slate-800 ring-slate-200/80 hover:bg-white dark:bg-slate-950/30 dark:text-slate-100 dark:ring-slate-700/80"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {(paymentMethod === "Bank Transfer" || paymentMethod === "Mobile Agent") && (
                <div className="mt-4 rounded-[22px] bg-slate-50/80 p-4 ring-1 ring-slate-200/70 dark:bg-slate-950/20 dark:ring-slate-700/70">
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Smart + simple way on PC: ask customer to send the payment proof to your store WhatsApp/Telegram, open it on WhatsApp Web/Telegram Desktop, then upload it here.
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-3">
                    <div>
                      <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Transaction reference (recommended)</label>
                      <input
                        value={transactionRef}
                        onChange={(e) => setTransactionRef(e.target.value)}
                        placeholder="e.g. CBE/Telebirr Ref ID"
                        className="mt-2 w-full rounded-2xl bg-white/90 px-4 py-2.5 text-sm text-slate-900 shadow-inner ring-1 ring-slate-200/80 outline-none focus:ring-2 focus:ring-slate-300 dark:bg-slate-950/40 dark:text-slate-100 dark:ring-slate-700/80"
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                        <Upload className="h-3.5 w-3.5" />
                        Upload payment screenshot
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setPaymentProof(e.target.files?.[0] || null)}
                        className="mt-2 block w-full text-xs"
                      />
                      {paymentProof ? <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{paymentProof.name}</p> : null}
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-4 rounded-[22px] bg-white/70 p-4 ring-1 ring-slate-200/70 dark:bg-slate-950/20 dark:ring-slate-700/70">
                <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-300">
                  <span>Sub total</span>
                  <span className="font-semibold text-slate-900 dark:text-white">ETB {subtotal.toLocaleString()}</span>
                </div>
                
                {/* Discount Input */}
                <div className="mt-2 flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-600 dark:text-slate-300">Discount</span>
                    {discountPercentage > 10 && !discountApproved && (
                      <span className="text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded">Needs approval</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={discountPercentage}
                      onChange={(e) => {
                        const value = Math.max(0, Math.min(100, parseInt(e.target.value) || 0))
                        setDiscountPercentage(value)
                        setDiscountApproved(false) // Reset approval when discount changes
                      }}
                      className="w-16 px-2 py-1 text-right text-sm border rounded"
                    />
                    <span className="text-slate-600 dark:text-slate-300">%</span>
                    <span className="font-semibold text-red-600 dark:text-red-400">-ETB {discountAmount.toLocaleString()}</span>
                  </div>
                </div>
                
                <div className="mt-2 flex items-center justify-between text-sm text-slate-600 dark:text-slate-300">
                  <span>Tax ({taxRate * 100}%)</span>
                  <span className="font-semibold text-slate-900 dark:text-white">ETB {tax.toLocaleString()}</span>
                </div>
                <div className="mt-3 border-t border-slate-200/80 pt-3 dark:border-slate-700/70">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-900 dark:text-white">Total amount</span>
                    <span className="text-base font-bold text-slate-900 dark:text-white">ETB {total.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <button
                disabled={cart.length === 0 || (paymentMethod !== "Cash" && !transactionRef.trim() && !paymentProof) || !canProceedWithSale}
                onClick={async () => {
                  // Additional validation for Company/Government customers
                  if (requiresTaxInvoice && !hasValidTIN) {
                    alert("⚠️ TIN Required for Tax Invoice\n\nPlease enter the " + (customerType === 'company' ? 'company' : 'government') + " TIN number to generate a formal VAT invoice.")
                    return
                  }
                  // Prepare sale data
                  const saleData = {
                    items: cart.map((item) => ({
                      product_id: item.id,
                      variant_id: item.variantId || null,
                      quantity: item.qty,
                      unit_price: item.price,
                      pricing_type: item.pricingType,
                    })),
                    payment_method: paymentMethod,
                    discount_percentage: discountPercentage,
                    tax_rate: taxRate,
                    customer_id: selectedCustomer?.customer_id || null,
                    // Customer type for Tax Invoice
                    customerType: customerType,
                    customerName: customerType !== 'walkin' ? customerName : null,
                    customerTIN: customerType !== 'walkin' ? customerTIN : null,
                  }

                  try {
                    const response = await fetch("/api/sales", {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                      },
                      body: JSON.stringify(saleData),
                    })

                    if (!response.ok) {
                      let errorMessage = "Failed to create sale"
                      try {
                        const errorData = await response.json()
                        if (errorData?.message) errorMessage = errorData.message
                      } catch {
                        // Ignore JSON parse errors and keep default message.
                      }
                      throw new Error(errorMessage)
                    }

                    const result = await response.json()
                    
                    // Load business TIN from settings (localStorage)
                    const savedSettings = localStorage.getItem('bizhub-business-settings')
                    const businessTIN = savedSettings ? JSON.parse(savedSettings).businessTIN || '' : ''
                    const businessName = savedSettings ? JSON.parse(savedSettings).businessName || 'My Business' : 'My Business'
                    
                    // Show appropriate message based on customer type
                    if (requiresTaxInvoice && hasValidTIN) {
                      alert("✅ VAT Invoice Generated Successfully!\n\n" +
                        "Sami General Trading (Your Company)\n" +
                        "Your TIN: " + (businessTIN || 'Not set') + "\n\n" +
                        (customerType === 'company' ? 'Company: ' + customerName : 'Government: ' + customerName) + "\n" +
                        "Customer TIN: " + customerTIN + "\n\n" +
                        "Subtotal: ETB " + subtotal.toLocaleString() + "\n" +
                        "Discount: ETB " + discountAmount.toLocaleString() + "\n" +
                        "VAT (15%): ETB " + tax.toLocaleString() + "\n" +
                        "Total: ETB " + total.toLocaleString() + "\n\n" +
                        "This is a formal VAT invoice compliant with Ethiopian tax regulations.")
                    } else {
                      alert("✅ Sale completed successfully!\n\n" +
                        "Simple Receipt generated for Walk-in customer.\n\n" +
                        "Subtotal: ETB " + subtotal.toLocaleString() + "\n" +
                        "VAT (15%): ETB " + tax.toLocaleString() + "\n" +
                        "Total: ETB " + total.toLocaleString())
                    }
                    
                    // Reset form
                    setCart([])
                    setCustomerType('walkin')
                    setCustomerName("")
                    setCustomerTIN("")
                    setDiscountPercentage(10)
                    setDiscountApproved(false)
                  } catch (error) {
                    console.error("Sale error:", error)
                    const message = error instanceof Error ? error.message : "Failed to complete sale. Please try again."
                    alert(message)
                  }
                }}
                className="mt-4 w-full rounded-2xl bg-teal-700 py-3 text-sm font-semibold text-white shadow-[0_16px_35px_rgba(13,148,136,0.28)] hover:bg-teal-800 disabled:opacity-50"
              >
                Proceed Payment
              </button>
            </div>
        </motion.aside>
      </div>

      {selectedProduct && variants.length > 0 ? (
        <VariantSelectorModal
          isOpen={true}
          title="Select Variant"
          subtitle={selectedProduct.product_name}
          salesType={selectedProduct.sales_type || "both"}
          variants={variants}
          loading={loadingVariants}
          resolveImageUrl={resolveMediaUrl}
          onClose={() => { setSelectedProduct(null); setVariants([]) }}
          onAddVariantWithPricing={(variant, pricingType) => handleVariantSelect(variant, pricingType)}
        />
      ) : selectedProduct ? (
        <ModalPortal>
          <div
            className="fixed inset-0 z-[999999] flex items-center justify-center bg-black/50 p-4"
            role="dialog"
            aria-modal="true"
            onClick={() => setSelectedProduct(null)}
          >
            <div
              className="z-[1000000] w-full max-w-md rounded-[26px] bg-white p-4 shadow-2xl ring-1 ring-slate-200 dark:bg-slate-950 dark:ring-slate-800"
              onClick={(e) => e.stopPropagation()}
            >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="truncate text-lg font-semibold text-slate-900 dark:text-white">{selectedProduct.product_name}</h3>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">SKU {selectedProduct.sku || "-"}</p>
              </div>
              <button
                onClick={() => setSelectedProduct(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 ring-1 ring-slate-200 hover:bg-slate-200/60 dark:bg-slate-900/60 dark:text-slate-100 dark:ring-slate-700"
                aria-label="Close"
                type="button"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200/70 dark:bg-slate-900/40 dark:ring-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">Stock</p>
                <p className="mt-1 font-semibold text-slate-900 dark:text-white">{selectedProduct.quantity || 0}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200/70 dark:bg-slate-900/40 dark:ring-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">Category</p>
                <p className="mt-1 font-semibold text-slate-900 dark:text-white">{selectedProduct.category || "—"}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200/70 dark:bg-slate-900/40 dark:ring-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">Retail</p>
                <p className="mt-1 font-semibold text-slate-900 dark:text-white">ETB {(selectedProduct.retail_price || 0).toLocaleString()}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200/70 dark:bg-slate-900/40 dark:ring-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Wholesale{selectedProduct.wholesale_quantity ? ` (${selectedProduct.wholesale_quantity} units)` : ""}
                </p>
                <p className="mt-1 font-semibold text-slate-900 dark:text-white">ETB {(selectedProduct.wholesale_price || 0).toLocaleString()}</p>
              </div>
            </div>

            <div className={`mt-4 grid gap-2 ${selectedProduct.sales_type === "both" ? "grid-cols-2" : "grid-cols-1"}`}>
              {(selectedProduct.sales_type === "retail" || selectedProduct.sales_type === "both" || !selectedProduct.sales_type) && (
                <button
                  onClick={() => {
                    addToCart(selectedProduct, "retail")
                    setSelectedProduct(null)
                  }}
                  className="rounded-2xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800"
                  type="button"
                >
                  Add Retail
                </button>
              )}
              {(selectedProduct.sales_type === "wholesale" || selectedProduct.sales_type === "both") && (
                <button
                  onClick={() => {
                    addToCart(selectedProduct, "wholesale")
                    setSelectedProduct(null)
                  }}
                  className="rounded-2xl bg-white py-3 text-sm font-semibold text-slate-900 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-950 dark:text-slate-100 dark:ring-slate-700 dark:hover:bg-slate-900"
                  type="button"
                >
                  Add Wholesale
                </button>
              )}
            </div>
            </div>
          </div>
        </ModalPortal>
      ) : null}
    </div>
  )
}
