import { motion } from 'framer-motion'
import { FileText, Clock, CheckCircle, TrendingUp } from 'lucide-react'
import { PurchaseRequestStats as StatsType } from './utils'

interface PurchaseRequestStatsProps {
  stats: StatsType
}

export default function PurchaseRequestStats({ stats }: PurchaseRequestStatsProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6'
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        whileHover={{ y: -5, scale: 1.02 }}
        className='sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-3xl p-6 shadow-[0_18px_40px_rgba(2,6,23,0.35)] hover:shadow-[0_22px_46px_rgba(2,6,23,0.42)] transition-all duration-300 text-slate-100 backdrop-blur-xl'
      >
        <div className='flex items-center justify-between mb-4'>
          <div className='w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg'>
            <FileText size={24} className='text-white' />
          </div>
          <div className='flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-blue-500 to-blue-600 text-white text-xs font-semibold'>
            <TrendingUp size={12} />
            {stats.total}
          </div>
        </div>
        <div className='space-y-2'>
          <p className='text-slate-300 text-sm font-medium'>Total Requests</p>
          <p className='text-3xl font-bold text-slate-100'>{stats.total}</p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        whileHover={{ y: -5, scale: 1.02 }}
        className='sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-3xl p-6 shadow-[0_18px_40px_rgba(2,6,23,0.35)] hover:shadow-[0_22px_46px_rgba(2,6,23,0.42)] transition-all duration-300 text-slate-100 backdrop-blur-xl'
      >
        <div className='flex items-center justify-between mb-4'>
          <div className='w-12 h-12 bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl flex items-center justify-center shadow-lg'>
            <Clock size={24} className='text-white' />
          </div>
          <div className='flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 text-white text-xs font-semibold'>
            <TrendingUp size={12} />
            {stats.pending}
          </div>
        </div>
        <div className='space-y-2'>
          <p className='text-slate-300 text-sm font-medium'>Pending Approval</p>
          <p className='text-3xl font-bold text-slate-100'>{stats.pending + stats.verified}</p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        whileHover={{ y: -5, scale: 1.02 }}
        className='sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-3xl p-6 shadow-[0_18px_40px_rgba(2,6,23,0.35)] hover:shadow-[0_22px_46px_rgba(2,6,23,0.42)] transition-all duration-300 text-slate-100 backdrop-blur-xl'
      >
        <div className='flex items-center justify-between mb-4'>
          <div className='w-12 h-12 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl flex items-center justify-center shadow-lg'>
            <CheckCircle size={24} className='text-white' />
          </div>
          <div className='flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-xs font-semibold'>
            <TrendingUp size={12} />
            {stats.approved}
          </div>
        </div>
        <div className='space-y-2'>
          <p className='text-slate-300 text-sm font-medium'>Approved</p>
          <p className='text-3xl font-bold text-slate-100'>{stats.approved}</p>
        </div>
      </motion.div>
    </motion.div>
  )
}