"use client"

import { motion } from "framer-motion"
import type { LucideIcon } from "lucide-react"
import { TrendingUp, TrendingDown } from "lucide-react"

interface KPICardProps {
  icon: LucideIcon
  label: string
  value: string | number
  trend: number
  color: string
}

export default function KPICard({ icon: Icon, label, value, trend, color }: KPICardProps) {
  return (
    <motion.div
      whileHover={{ y: -5 }}
      className="bg-card border border-border rounded-xl p-6 hover:shadow-lg transition-shadow"
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`p-3 rounded-lg bg-muted ${color}`}>
          <Icon size={24} />
        </div>
        {trend !== 0 && (
          <div
            className={`flex items-center gap-1 text-sm font-semibold ${trend > 0 ? "text-green-500" : "text-red-500"}`}
          >
            {trend > 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      <p className="text-muted-foreground text-sm mb-1">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
    </motion.div>
  )
}
