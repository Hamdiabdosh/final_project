import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, FileText, Clock, CheckCircle, Calendar, ChevronDown } from 'lucide-react'

interface PurchaseRequestFiltersProps {
  searchTerm: string
  setSearchTerm: (value: string) => void
  selectedStatus: string
  setSelectedStatus: (value: string) => void
  startDate: string
  setStartDate: (value: string) => void
  endDate: string
  setEndDate: (value: string) => void
  datePreset: string
  setDatePreset: (value: string) => void
  showDatePicker: boolean
  setShowDatePicker: (value: boolean) => void
  isAccountant: boolean
  isManager: boolean
}

const datePresets = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'last7', label: 'Last 7 Days' },
  { key: 'last30', label: 'Last 30 Days' },
  { key: 'thisMonth', label: 'This Month' },
  { key: 'lastMonth', label: 'Last Month' }
]

export default function PurchaseRequestFilters({
  searchTerm,
  setSearchTerm,
  selectedStatus,
  setSelectedStatus,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  datePreset,
  setDatePreset,
  showDatePicker,
  setShowDatePicker,
  isAccountant,
  isManager
}: PurchaseRequestFiltersProps) {
  const handleDatePreset = (preset: string) => {
    const today = new Date()
    let start: Date, end: Date
    
    switch (preset) {
      case 'today':
        start = end = today
        break
      case 'yesterday':
        start = end = new Date(today.setDate(today.getDate() - 1))
        break
      case 'last7':
        end = new Date()
        start = new Date(end.setDate(end.getDate() - 7))
        break
      case 'last30':
        end = new Date()
        start = new Date(end.setDate(end.getDate() - 30))
        break
      case 'thisMonth':
        start = new Date(today.getFullYear(), today.getMonth(), 1)
        end = new Date()
        break
      case 'lastMonth':
        start = new Date(today.getFullYear(), today.getMonth() - 1, 1)
        end = new Date(today.getFullYear(), today.getMonth(), 0)
        break
      case 'all':
      default:
        start = end = new Date(0)
        break
    }
    
    setDatePreset(preset)
    if (preset === 'all') {
      setStartDate('')
      setEndDate('')
    } else {
      setStartDate(start.toISOString().split('T')[0])
      setEndDate(end.toISOString().split('T')[0])
    }
    setShowDatePicker(false)
  }

  const getDateLabel = () => {
    if (datePreset === 'all') return 'Select Dates'
    if (datePreset === 'today') return 'Today'
    if (datePreset === 'yesterday') return 'Yesterday'
    if (datePreset === 'last7') return 'Last 7 Days'
    if (datePreset === 'last30') return 'Last 30 Days'
    if (datePreset === 'thisMonth') return 'This Month'
    if (datePreset === 'lastMonth') return 'Last Month'
    if (startDate && endDate) return `${startDate} - ${endDate}`
    return 'Custom Range'
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className='flex flex-col lg:flex-row gap-4'
    >
      <div className='relative flex-1'>
        <Search className='absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400' />
        <input
          type='text'
          placeholder='Search by request number, supplier, branch...'
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className='w-full pl-12 pr-4 py-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all shadow-sm'
        />
      </div>
      
      <div className='flex flex-wrap gap-3'>
        <div className='flex rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-sm'>
          {/* Accountant sees only Pending button */}
          {isAccountant && (
            <button
              onClick={() => setSelectedStatus('pending')}
              className={`px-4 py-3 flex items-center gap-2 transition-all ${
                selectedStatus === 'pending' 
                  ? 'bg-amber-500 text-white' 
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              <Clock size={18} />
              <span className='hidden sm:inline'>Pending</span>
            </button>
          )}

          {/* Manager sees only Waiting Manager button */}
          {isManager && (
            <button
              onClick={() => setSelectedStatus('pending_manager_approval')}
              className={`px-4 py-3 flex items-center gap-2 transition-all ${
                selectedStatus === 'pending_manager_approval' 
                  ? 'bg-violet-500 text-white' 
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              <Clock size={18} />
              <span className='hidden sm:inline'>Waiting Manager</span>
            </button>
          )}
        </div>

        <div className='relative'>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowDatePicker(!showDatePicker)}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl border transition-all ${
              datePreset !== 'all' 
                ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' 
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Calendar size={18} className={datePreset !== 'all' ? 'text-blue-400' : ''} />
            <span className='text-sm font-medium'>
              {getDateLabel()}
            </span>
            <ChevronDown size={16} className={`transition-transform ${showDatePicker ? 'rotate-180' : ''}`} />
          </motion.button>

          <AnimatePresence>
            {showDatePicker && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className='absolute right-0 top-full mt-2 z-50 w-72'
              >
                <div className='sales-surface bg-gradient-to-br from-slate-900/95 via-blue-950/90 to-slate-900/95 border border-blue-400/20 rounded-2xl p-4 shadow-[0_20px_50px_rgba(2,6,23,0.5)] backdrop-blur-xl'
                >
                  <div className='space-y-1 mb-4'>
                    <p className='text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 px-2'>Quick Select</p>
                    <div className='grid grid-cols-2 gap-1'>
                      {datePresets.map((preset) => (
                        <button
                          key={preset.key}
                          onClick={() => handleDatePreset(preset.key)}
                          className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                            datePreset === preset.key
                              ? 'bg-blue-500 text-white'
                              : 'text-slate-300 hover:bg-slate-800/50 hover:text-white'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className='border-t border-slate-700/50 pt-4'>
                    <p className='text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 px-2'>Custom Range</p>
                    <div className='space-y-3'>
                      <div>
                        <label className='text-xs text-slate-400 mb-1 block'>From</label>
                        <div className='relative'>
                          <Calendar className='absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400' />
                          <input
                            type='date'
                            value={startDate}
                            onChange={(e) => {
                              setStartDate(e.target.value)
                              setDatePreset('custom')
                            }}
                            className='w-full pl-9 pr-3 py-2.5 rounded-lg bg-slate-800/50 border border-slate-600/30 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all'
                          />
                        </div>
                      </div>
                      <div>
                        <label className='text-xs text-slate-400 mb-1 block'>To</label>
                        <div className='relative'>
                          <Calendar className='absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400' />
                          <input
                            type='date'
                            value={endDate}
                            onChange={(e) => {
                              setEndDate(e.target.value)
                              setDatePreset('custom')
                            }}
                            className='w-full pl-9 pr-3 py-2.5 rounded-lg bg-slate-800/50 border border-slate-600/30 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all'
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {(startDate || endDate) && (
                    <div className='mt-4 pt-3 border-t border-slate-700/50 flex justify-end'>
                      <button
                        onClick={() => handleDatePreset('all')}
                        className='px-4 py-2 text-sm font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors'
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}