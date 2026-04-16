"use client"

import { motion } from "framer-motion"
import { ShoppingCart } from "lucide-react"

const recentSales = [
  { id: 1, customer: "John Doe", amount: 2500, items: 5, time: "2 hours ago" },
  { id: 2, customer: "Jane Smith", amount: 1800, items: 3, time: "4 hours ago" },
  { id: 3, customer: "Bob Johnson", amount: 3200, items: 8, time: "6 hours ago" },
  { id: 4, customer: "Alice Brown", amount: 1500, items: 2, time: "8 hours ago" },
]

export default function RecentSales() {
  return (
    <div className="bg-card border border-border rounded-xl p-6">
      <h3 className="font-bold text-lg mb-4">Recent Sales</h3>
      <div className="space-y-3">
        {recentSales.map((sale, index) => (
          <motion.div
            key={sale.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className="flex items-center justify-between p-4 bg-muted rounded-lg hover:bg-muted/80 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <ShoppingCart className="text-primary" size={20} />
              </div>
              <div>
                <p className="font-medium">{sale.customer}</p>
                <p className="text-sm text-muted-foreground">{sale.items} items</p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-bold">ETB {sale.amount.toLocaleString()}</p>
              <p className="text-sm text-muted-foreground">{sale.time}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
