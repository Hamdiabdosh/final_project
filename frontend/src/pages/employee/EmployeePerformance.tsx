"use client"

import { motion } from "framer-motion"
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts"
import KPICard from "@/components/kpi-card"
import { TrendingUp, Award, Target, DollarSign, Users, Star, Zap, Trophy } from "lucide-react"

const performanceData = [
  { day: "Mon", sales: 8, revenue: 45000, customers: 12, rating: 4.8 },
  { day: "Tue", sales: 12, revenue: 62000, customers: 18, rating: 4.9 },
  { day: "Wed", sales: 10, revenue: 58000, customers: 15, rating: 4.7 },
  { day: "Thu", sales: 15, revenue: 78000, customers: 22, rating: 4.9 },
  { day: "Fri", sales: 18, revenue: 92000, customers: 28, rating: 5.0 },
  { day: "Sat", sales: 14, revenue: 71000, customers: 20, rating: 4.8 },
  { day: "Sun", sales: 11, revenue: 55000, customers: 16, rating: 4.6 },
]

const monthlyData = [
  { month: "Jan", sales: 320, revenue: 1.8, target: 300 },
  { month: "Feb", sales: 380, revenue: 2.1, target: 350 },
  { month: "Mar", sales: 420, revenue: 2.4, target: 400 },
  { month: "Apr", sales: 390, revenue: 2.2, target: 380 },
  { month: "May", sales: 450, revenue: 2.6, target: 420 },
  { month: "Jun", sales: 480, revenue: 2.8, target: 450 },
]


export default function PerformancePage() {
  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 p-6 md:p-8">
      {/* Hero Section */}
      <motion.div
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="text-center mb-12"
      >
        <motion.div
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, duration: 0.6 }}
          className="inline-block p-4 bg-linear-to-r from-blue-500 to-purple-600 rounded-full mb-6 shadow-2xl"
        >
          <Trophy className="w-12 h-12 text-white" />
        </motion.div>
        <h1 className="text-5xl md:text-6xl font-bold bg-linear-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent mb-4">
          Performance Dashboard
        </h1>
      </motion.div>

      {/* KPI Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, duration: 0.6 }}
        className="grid md:grid-cols-4 gap-6 mb-12"
      >
        <motion.div
          whileHover={{ y: -8, scale: 1.02 }}
          transition={{ type: "spring", stiffness: 300 }}
          className="group relative overflow-hidden bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-white/20 dark:border-slate-700/50 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300"
        >
          <div className="absolute inset-0 bg-linear-to-br from-green-400/10 to-emerald-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-linear-to-br from-green-400 to-emerald-500 rounded-xl shadow-lg">
                <DollarSign className="w-6 h-6 text-white" />
              </div>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="text-green-500"
              >
                <TrendingUp className="w-5 h-5" />
              </motion.div>
            </div>
            <h3 className="text-2xl font-bold text-slate-800 dark:text-white mb-1">ETB 387,500</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">Weekly Revenue</p>
            <div className="flex items-center text-green-600 dark:text-green-400">
              <Zap className="w-4 h-4 mr-1" />
              <span className="text-sm font-semibold">+22% from last week</span>
            </div>
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -8, scale: 1.02 }}
          transition={{ type: "spring", stiffness: 300 }}
          className="group relative overflow-hidden bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-white/20 dark:border-slate-700/50 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300"
        >
          <div className="absolute inset-0 bg-linear-to-br from-blue-400/10 to-cyan-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-linear-to-br from-blue-400 to-cyan-500 rounded-xl shadow-lg">
                <Target className="w-6 h-6 text-white" />
              </div>
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="text-blue-500"
              >
                <Users className="w-5 h-5" />
              </motion.div>
            </div>
            <h3 className="text-2xl font-bold text-slate-800 dark:text-white mb-1">131</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">Transactions</p>
            <div className="flex items-center text-blue-600 dark:text-blue-400">
              <TrendingUp className="w-4 h-4 mr-1" />
              <span className="text-sm font-semibold">+15% increase</span>
            </div>
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -8, scale: 1.02 }}
          transition={{ type: "spring", stiffness: 300 }}
          className="group relative overflow-hidden bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-white/20 dark:border-slate-700/50 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300"
        >
          <div className="absolute inset-0 bg-linear-to-br from-purple-400/10 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-linear-to-br from-purple-400 to-pink-500 rounded-xl shadow-lg">
                <Award className="w-6 h-6 text-white" />
              </div>
              <motion.div
                animate={{ rotate: [0, 10, -10, 0] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="text-purple-500"
              >
                <Star className="w-5 h-5" />
              </motion.div>
            </div>
            <h3 className="text-2xl font-bold text-slate-800 dark:text-white mb-1">4.82</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">Avg Rating</p>
            <div className="flex items-center text-purple-600 dark:text-purple-400">
              <Trophy className="w-4 h-4 mr-1" />
              <span className="text-sm font-semibold">Top Performer</span>
            </div>
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -8, scale: 1.02 }}
          transition={{ type: "spring", stiffness: 300 }}
          className="group relative overflow-hidden bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-white/20 dark:border-slate-700/50 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300"
        >
          <div className="absolute inset-0 bg-linear-to-br from-orange-400/10 to-red-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-linear-to-br from-orange-400 to-red-500 rounded-xl shadow-lg">
                <Trophy className="w-6 h-6 text-white" />
              </div>
              <motion.div
                animate={{
                  scale: [1, 1.1, 1],
                  rotate: [0, 5, -5, 0]
                }}
                transition={{ duration: 3, repeat: Infinity }}
                className="text-orange-500"
              >
                <Award className="w-5 h-5" />
              </motion.div>
            </div>
            <h3 className="text-2xl font-bold text-slate-800 dark:text-white mb-1">96%</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">Performance Score</p>
            <div className="flex items-center text-orange-600 dark:text-orange-400">
              <Zap className="w-4 h-4 mr-1" />
              <span className="text-sm font-semibold">+8% this month</span>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* Charts Section */}
      <div className="mb-12">
        {/* Monthly Performance Chart with Time Period Selector */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.8 }}
          className="group relative overflow-hidden bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-white/20 dark:border-slate-700/50 rounded-3xl p-8 shadow-2xl hover:shadow-3xl transition-all duration-500"
        >
          <div className="absolute inset-0 bg-linear-to-br from-emerald-500/5 via-teal-500/5 to-cyan-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold bg-linear-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                Sales Performance
              </h3>
              <div className="flex gap-2">
                {['Day', 'Week', 'Month', 'Year'].map((period) => (
                  <motion.button
                    key={period}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors text-sm font-medium"
                  >
                    {period}
                  </motion.button>
                ))}
              </div>
            </div>
            <ResponsiveContainer width="100%" height={320}>
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="performanceGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                    <stop offset="50%" stopColor="#06b6d4" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#0891b2" stopOpacity={0.1}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis
                  dataKey="month"
                  stroke="rgba(148,163,184,0.6)"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="rgba(148,163,184,0.6)"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(255,255,255,0.95)",
                    backdropFilter: "blur(10px)",
                    border: "1px solid rgba(148,163,184,0.2)",
                    borderRadius: "12px",
                    boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="#10b981"
                  strokeWidth={4}
                  fill="url(#performanceGradient)"
                  name="Sales"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
