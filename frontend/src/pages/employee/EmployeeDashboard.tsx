"use client"

import { motion } from "framer-motion"
import { ShoppingCart, TrendingUp, Award } from "lucide-react"
import Link from "@/src/lib/next-link"
import KPICard from "@/components/kpi-card"

export default function EmployeeDashboard() {
  return (
    <div className="p-6 md:p-8 space-y-8">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-4xl font-bold mb-2">Welcome, Employee</h1>
        <p className="text-muted-foreground">Quick access to your daily tasks and performance</p>
      </motion.div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ staggerChildren: 0.1 }}
        className="grid md:grid-cols-3 gap-6"
      >
        <Link href="/employee/sales/new">
          <motion.div
            whileHover={{ y: -5 }}
            className="bg-gradient-to-br from-primary to-accent p-8 rounded-xl text-white cursor-pointer hover:shadow-lg transition-shadow"
          >
            <ShoppingCart size={32} className="mb-4" />
            <h3 className="text-2xl font-bold mb-2">New Sale</h3>
            <p className="opacity-90">Record a new transaction</p>
          </motion.div>
        </Link>

        <Link href="/employee/stock">
          <motion.div
            whileHover={{ y: -5 }}
            className="bg-gradient-to-br from-blue-500 to-cyan-500 p-8 rounded-xl text-white cursor-pointer hover:shadow-lg transition-shadow"
          >
            <ShoppingCart size={32} className="mb-4" />
            <h3 className="text-2xl font-bold mb-2">Check Stock</h3>
            <p className="opacity-90">View available inventory</p>
          </motion.div>
        </Link>

        <Link href="/employee/performance">
          <motion.div
            whileHover={{ y: -5 }}
            className="bg-gradient-to-br from-purple-500 to-pink-500 p-8 rounded-xl text-white cursor-pointer hover:shadow-lg transition-shadow"
          >
            <Award size={32} className="mb-4" />
            <h3 className="text-2xl font-bold mb-2">My Performance</h3>
            <p className="opacity-90">View your sales stats</p>
          </motion.div>
        </Link>
      </motion.div>

      {/* Performance Stats */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2, staggerChildren: 0.1 }}
        className="grid md:grid-cols-3 gap-6"
      >
        <KPICard icon={ShoppingCart} label="Today's Sales" value="ETB 12,500" trend={15} color="text-green-500" />
        <KPICard icon={TrendingUp} label="Total Transactions" value={24} trend={8} color="text-blue-500" />
        <KPICard icon={Award} label="Performance Score" value="95%" trend={5} color="text-purple-500" />
      </motion.div>

      {/* Recent Activity */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-card border border-border rounded-xl p-6"
      >
        <h3 className="font-bold text-lg mb-4">Today's Transactions</h3>
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 + i * 0.05 }}
              className="flex items-center justify-between p-4 bg-muted rounded-lg"
            >
              <div>
                <p className="font-medium">Transaction #{1001 + i}</p>
                <p className="text-sm text-muted-foreground">2 hours ago</p>
              </div>
              <p className="font-bold">ETB {(2500 + i * 500).toLocaleString()}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  )
}
