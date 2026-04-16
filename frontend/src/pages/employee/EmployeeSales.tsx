"use client"
// @ts-nocheck

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import ModalPortal from "@/components/modal-portal"
import { Trash2, DollarSign, CreditCard, Banknote, X } from "lucide-react"
import { getAuthToken } from "@/lib/auth"

interface CartItem {
  id: number
  name: string
  price: number
  qty: number
  pricingType: 'retail' | 'dozen'
}

interface Product {
  product_id: number
  id?: number
  product_name: string
  name?: string
  retail_price: number
  retailPrice?: number
  wholesale_price: number
  dozenPrice?: number
  wholesale_quantity: number
  quantity: number
  sku: string
  category?: string
}

export default function NewSalePage() {
  const [cart, setCart] = useState<CartItem[]>([])
  const [paymentMethod, setPaymentMethod] = useState("CASH")
  const [loading, setLoading] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [loadingProducts, setLoadingProducts] = useState(true)
  const token = getAuthToken()

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch('/api/products', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        if (response.ok) {
          const data = await response.json()
          // Map the data to match our interface
          const mappedProducts = data.map((product: any) => ({
            ...product,
            id: product.product_id,
            name: product.product_name,
            retailPrice: product.retail_price,
            dozenPrice: product.wholesale_price, // Map wholesale to dozen for this UI
          }))
          setProducts(mappedProducts)
        } else {
          console.error('Failed to fetch products')
        }
      } catch (error) {
        console.error('Error fetching products:', error)
      } finally {
        setLoadingProducts(false)
      }
    }
    fetchProducts()
  }, [token])

  const addToCart = (product: Product, pricingType: 'retail' | 'dozen') => {
    const price = pricingType === 'retail' ? product.retailPrice : product.dozenPrice
    const existing = cart.find((item) => item.id === product.id && item.pricingType === pricingType)
    if (existing) {
      setCart(cart.map((item) => (item.id === product.id && item.pricingType === pricingType ? { ...item, qty: item.qty + 1 } : item)))
    } else {
      setCart([...cart, { id: product.id, name: product.name, price, qty: 1, pricingType }])
    }
  }

  const removeFromCart = (id: number, pricingType: 'retail' | 'dozen') => {
    setCart(cart.filter((item) => !(item.id === id && item.pricingType === pricingType)))
  }

  const updateQty = (id: number, pricingType: 'retail' | 'dozen', qty: number) => {
    if (qty <= 0) {
      removeFromCart(id, pricingType)
    } else {
      setCart(cart.map((item) => (item.id === id && item.pricingType === pricingType ? { ...item, qty } : item)))
    }
  }

  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0)

  const ProductDetailModal = ({ product, onClose, onAddToCart }: { product: any; onClose: () => void; onAddToCart: (product: any, pricingType: 'retail' | 'dozen') => void }) => (
    <ModalPortal>
      <div className="fixed inset-0 z-[999999] bg-black/50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          className="bg-card border border-border rounded-xl p-6 max-w-md w-full z-[1000000]"
        >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-xl">{product.name || product.product_name}</h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <div className="bg-muted/50 p-4 rounded-lg">
            <h4 className="font-semibold mb-3">Choose Pricing Option</h4>
            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 border border-border rounded-lg">
                <div>
                  <span className="font-medium">Retail</span>
                  <p className="text-sm text-muted-foreground">Per unit</p>
                </div>
                <span className="font-bold text-primary">ETB {(product.retailPrice || product.retail_price).toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center p-3 border border-border rounded-lg">
                <div>
                  <span className="font-medium">Dozen</span>
                  <p className="text-sm text-muted-foreground">{product.wholesale_quantity || 12} units</p>
                </div>
                <span className="font-bold text-primary">ETB {(product.dozenPrice || product.wholesale_price).toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                onAddToCart(product, 'retail')
                onClose()
              }}
              className="py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity"
            >
              Add Retail
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                onAddToCart(product, 'dozen')
                onClose()
              }}
              className="py-3 bg-secondary text-secondary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity"
            >
              Add Dozen
            </motion.button>
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onClose}
            className="w-full py-2 bg-muted text-muted-foreground rounded-lg font-medium hover:bg-muted/80 transition-colors"
          >
            Cancel
          </motion.button>
        </div>
        </motion.div>
      </div>
    </ModalPortal>
  )

  const handleCheckout = async () => {
    if (cart.length === 0) return

    setLoading(true)
    try {
      const response = await fetch("/api/sales", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          items: cart.map((item) => ({
            productId: item.id,
            qty: item.qty,
            unitPrice: item.price,
          })),
          paymentMethod,
          totalAmount: total,
        }),
      })

      if (response.ok) {
        setCart([])
        alert("Sale recorded successfully!")
      }
    } catch (error) {
      console.error("Failed to record sale:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-6 md:p-8 space-y-6">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-4xl font-bold mb-2">New Sale</h1>
        <p className="text-muted-foreground">Fast POS interface for recording sales</p>
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Products */}
        <div className="lg:col-span-2 space-y-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="bg-card border border-border rounded-xl p-6"
          >
            <h3 className="font-bold text-lg mb-4">Available Products</h3>
            <div className="grid md:grid-cols-2 gap-4 max-h-96 overflow-y-auto [&::-webkit-scrollbar]:w-3 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-400 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb:hover]:bg-gray-500 [&::-webkit-scrollbar]:opacity-0 hover:[&::-webkit-scrollbar]:opacity-100 transition-opacity duration-300">
              {loadingProducts ? (
                <p className="text-muted-foreground text-center py-8 col-span-full">Loading products...</p>
              ) : products.length === 0 ? (
                <p className="text-muted-foreground text-center py-8 col-span-full">No products available</p>
              ) : (
                products.map((product) => (
                  <motion.button
                    key={product.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSelectedProduct(product)}
                    className="p-4 bg-muted border border-border rounded-lg hover:border-primary transition-colors text-left"
                  >
                    <p className="font-semibold">{product.name || product.product_name}</p>
                    <p className="text-sm text-muted-foreground">SKU: {product.sku}</p>
                    <p className="text-primary font-bold">ETB {(product.retailPrice || product.retail_price).toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">Stock: {product.quantity || 0}</p>
                  </motion.button>
                ))
              )}
            </div>
          </motion.div>
        </div>

        {/* Cart Summary */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-card border border-border rounded-xl p-6 h-fit sticky top-6"
        >
          <h3 className="font-bold text-lg mb-4">Cart</h3>

          {/* Cart Items */}
          <div className="space-y-3 mb-6 max-h-64 overflow-y-auto scrollbar scrollbar-thumb-primary scrollbar-track-muted/30 scrollbar-w-2 hover:scrollbar-thumb-primary/80">
            {cart.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No items in cart</p>
            ) : (
              cart.map((item) => (
                <motion.div
                  key={`${item.id}-${item.pricingType}`}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center justify-between p-3 bg-muted rounded-lg"
                >
                  <div className="flex-1">
                    <p className="font-medium text-sm">{item.name}</p>
                    <p className="text-xs text-muted-foreground">
                      ETB {item.price} ({item.pricingType === 'retail' ? 'retail' : 'dozen'})
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateQty(item.id, item.pricingType, item.qty - 1)}
                      className="px-2 py-1 hover:bg-background rounded"
                    >
                      -
                    </button>
                    <span className="w-6 text-center font-semibold">{item.qty}</span>
                    <button
                      onClick={() => updateQty(item.id, item.pricingType, item.qty + 1)}
                      className="px-2 py-1 hover:bg-background rounded"
                    >
                      +
                    </button>
                    <button
                      onClick={() => removeFromCart(item.id, item.pricingType)}
                      className="ml-2 p-1 hover:bg-destructive/10 rounded text-destructive"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </motion.div>
              ))
            )}
          </div>

          {/* Totals */}
          <div className="border-t border-border pt-4 space-y-2 mb-6">
            <div className="flex justify-between text-sm">
              <span>Subtotal:</span>
              <span>ETB {total.toLocaleString()}</span>
            </div>
            <div className="flex justify-between font-bold text-lg">
              <span>Total:</span>
              <span className="text-primary">ETB {total.toLocaleString()}</span>
            </div>
          </div>

          {/* Payment Method */}
          <div className="space-y-3 mb-6">
            <label className="text-sm font-medium">Payment Method</label>
            <div className="space-y-2">
              {[
                { value: "CASH", label: "Cash", icon: Banknote },
                { value: "BANK_TRANSFER", label: "Bank Transfer", icon: CreditCard },
                { value: "AGENT", label: "Mobile Agent", icon: DollarSign },
              ].map(({ value, label, icon: Icon }) => (
                <label
                  key={value}
                  className="flex items-center gap-3 p-3 border border-border rounded-lg cursor-pointer hover:bg-muted"
                >
                  <input
                    type="radio"
                    name="payment"
                    value={value}
                    checked={paymentMethod === value}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-4 h-4"
                  />
                  <Icon size={18} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Checkout Button */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleCheckout}
            disabled={cart.length === 0 || loading}
            className="w-full py-3 bg-primary text-primary-foreground rounded-lg font-bold hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {loading ? "Processing..." : "Complete Sale"}
          </motion.button>
        </motion.div>
      </div>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onAddToCart={addToCart}
        />
      )}
    </div>
  )
}
