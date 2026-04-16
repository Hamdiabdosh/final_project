"use client"

import { motion } from "framer-motion"
import { TrendingUp } from "lucide-react"

const topProducts = [
  { rank: 1, name: "Product A", units: 450, revenue: 225000, growth: 15 },
  { rank: 2, name: "Product B", units: 380, revenue: 285000, growth: 12 },
  { rank: 3, name: "Product C", units: 320, revenue: 384000, growth: 22 },
  { rank: 4, name: "Product D", units: 280, revenue: 84000, growth: 8 },
  { rank: 5, name: "Product E", units: 220, revenue: 440000, growth: 18 },
]

export default function TopProductsChart() {
  return (
    <div className="bg-card border border-border rounded-xl p-6">
      <h3 className="font-bold text-lg mb-4">Top Selling Products</h3>
      <div className="space-y-3">
        {topProducts.map((product, index) => (
          <motion.div
            key={product.rank}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            className="flex items-center gap-4 p-4 bg-muted rounded-lg"
          >
            <div className="w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold">
              {product.rank}
            </div>
            <div className="flex-1">
              <p className="font-semibold">{product.name}</p>
              <p className="text-sm text-muted-foreground">{product.units} units sold</p>
            </div>
            <div className="text-right">
              <p className="font-bold">ETB {product.revenue.toLocaleString()}</p>
              <p className="text-sm text-green-500 flex items-center gap-1 justify-end">
                <TrendingUp size={14} />
                {product.growth}%
              </p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
