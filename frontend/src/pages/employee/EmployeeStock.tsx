"use client"

import { motion } from "framer-motion"
import { Search, AlertCircle } from "lucide-react"

export default function StockPage() {
  const stockItems = [
    { id: 1, name: "Product A", sku: "SKU-001", qty: 45, minStock: 20, status: "good" },
    { id: 2, name: "Product B", sku: "SKU-002", qty: 12, minStock: 20, status: "low" },
    { id: 3, name: "Product C", sku: "SKU-003", qty: 0, minStock: 10, status: "out" },
    { id: 4, name: "Product D", sku: "SKU-004", qty: 89, minStock: 30, status: "good" },
    { id: 5, name: "Product E", sku: "SKU-005", qty: 5, minStock: 15, status: "critical" },
  ]

  return (
    <div className="p-6 md:p-8 space-y-6">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-4xl font-bold mb-2">Stock Levels</h1>
        <p className="text-muted-foreground">View current inventory status</p>
      </motion.div>

      {/* Search */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="flex gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 text-muted-foreground" size={20} />
          <input
            type="text"
            placeholder="Search products..."
            className="w-full pl-10 pr-4 py-3 bg-card border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </motion.div>

      {/* Stock Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-card border border-border rounded-xl overflow-hidden"
      >
        <table className="w-full">
          <thead className="bg-muted border-b border-border">
            <tr>
              <th className="px-6 py-4 text-left font-semibold">Product</th>
              <th className="px-6 py-4 text-left font-semibold">SKU</th>
              <th className="px-6 py-4 text-left font-semibold">Quantity</th>
              <th className="px-6 py-4 text-left font-semibold">Min Stock</th>
              <th className="px-6 py-4 text-left font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {stockItems.map((item, index) => (
              <motion.tr
                key={item.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 + index * 0.05 }}
                className="border-b border-border hover:bg-muted/50 transition-colors"
              >
                <td className="px-6 py-4 font-medium">{item.name}</td>
                <td className="px-6 py-4 text-muted-foreground">{item.sku}</td>
                <td className="px-6 py-4 font-semibold">{item.qty}</td>
                <td className="px-6 py-4">{item.minStock}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    {item.status === "good" && (
                      <span className="px-3 py-1 bg-green-500/10 text-green-700 rounded-full text-sm font-medium">
                        Good
                      </span>
                    )}
                    {item.status === "low" && (
                      <span className="px-3 py-1 bg-yellow-500/10 text-yellow-700 rounded-full text-sm font-medium flex items-center gap-1">
                        <AlertCircle size={14} />
                        Low
                      </span>
                    )}
                    {item.status === "critical" && (
                      <span className="px-3 py-1 bg-red-500/10 text-red-700 rounded-full text-sm font-medium flex items-center gap-1">
                        <AlertCircle size={14} />
                        Critical
                      </span>
                    )}
                    {item.status === "out" && (
                      <span className="px-3 py-1 bg-destructive/10 text-destructive rounded-full text-sm font-medium">
                        Out of Stock
                      </span>
                    )}
                  </div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </motion.div>
    </div>
  )
}
