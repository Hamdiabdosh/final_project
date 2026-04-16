import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle, X } from 'lucide-react'
import { toast } from 'sonner'
import ModalPortal from '@/components/modal-portal'
import { PurchaseRequest } from './utils'

interface VerifyBudgetModalProps {
  request: PurchaseRequest | null
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: {
    accountant_notes: string
    budget_max_price: number
    budget_delivery_days: number
    budget_payment_terms: string
  }) => void
  loading: boolean
}

export default function VerifyBudgetModal({
  request,
  isOpen,
  onClose,
  onSubmit,
  loading
}: VerifyBudgetModalProps) {
  const [accountantNotes, setAccountantNotes] = useState('')
  const [budgetMaxPrice, setBudgetMaxPrice] = useState<number>(0)
  const [budgetDeliveryDays, setBudgetDeliveryDays] = useState<number>(7)
  const [budgetPaymentTerms, setBudgetPaymentTerms] = useState<string>('30% advance')

  useEffect(() => {
    if (!isOpen) {
      setAccountantNotes('')
      setBudgetMaxPrice(0)
      setBudgetDeliveryDays(7)
      setBudgetPaymentTerms('30% advance')
    }
  }, [isOpen])

  const validate = (): boolean => {
    if (budgetMaxPrice <= 0) {
      toast.error('Max Budget is required')
      return false
    }
    
    if (budgetDeliveryDays <= 0) {
      toast.error('Delivery Days is required')
      return false
    }
    
    return true
  }

  const handleSubmit = () => {
    if (!validate()) {
      return
    }
    
    onSubmit({
      accountant_notes: accountantNotes,
      budget_max_price: budgetMaxPrice,
      budget_delivery_days: budgetDeliveryDays,
      budget_payment_terms: budgetPaymentTerms
    })
  }

  if (!isOpen || !request) return null

  return (
    <ModalPortal>
      <div 
        className='fixed inset-0 z-[9999999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4'
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className='w-full max-w-lg rounded-2xl bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 border border-blue-400/30 p-6 shadow-2xl'
          onClick={(e) => e.stopPropagation()}
        >
          <div className='flex items-center justify-between mb-6'>
            <div className='flex items-center gap-3'>
              <div className='w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center'>
                <CheckCircle className='w-5 h-5 text-white' />
              </div>
              <div>
                <h3 className='text-lg font-bold text-white'>Verify & Send to Manager</h3>
                <p className='text-xs text-blue-300'>{request.request_number}</p>
              </div>
            </div>
            <button 
              onClick={onClose} 
              className='p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors'
            >
              <X size={20} />
            </button>
          </div>

          <div className='space-y-4'>
            <div>
              <label className='block text-xs font-medium text-slate-400 mb-2'>Notes for Manager (Optional)</label>
              <textarea
                value={accountantNotes}
                onChange={(e) => setAccountantNotes(e.target.value)}
                placeholder='Add any notes or comments for the manager...'
                className='w-full h-24 rounded-xl bg-slate-800/50 border border-slate-700 text-white px-4 py-3 text-sm placeholder:text-slate-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none resize-none'
              />
            </div>

            <div className='grid grid-cols-2 gap-4'>
              <div>
                <label className='block text-xs font-medium text-slate-400 mb-2'>Max Budget (ETB) <span className='text-red-400'>*</span></label>
                <input
                  type='number'
                  value={budgetMaxPrice || ''}
                  onChange={(e) => setBudgetMaxPrice(parseFloat(e.target.value) || 0)}
                  placeholder='Enter max budget'
                  className='w-full rounded-xl bg-slate-800/50 border border-slate-700 text-white px-4 py-2.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none'
                />
              </div>
              <div>
                <label className='block text-xs font-medium text-slate-400 mb-2'>Delivery Days <span className='text-red-400'>*</span></label>
                <input
                  type='number'
                  value={budgetDeliveryDays || ''}
                  onChange={(e) => setBudgetDeliveryDays(parseInt(e.target.value) || 0)}
                  placeholder='Days'
                  className='w-full rounded-xl bg-slate-800/50 border border-slate-700 text-white px-4 py-2.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none'
                />
              </div>
            </div>

            <div>
              <label className='block text-xs font-medium text-slate-400 mb-2'>Payment Terms</label>
              <select
                value={budgetPaymentTerms}
                onChange={(e) => setBudgetPaymentTerms(e.target.value)}
                className='w-full rounded-xl bg-slate-800/50 border border-slate-700 text-white px-4 py-2.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none'
              >
                <option value='10% advance'>10% Advance</option>
                <option value='30% advance'>30% Advance</option>
                <option value='50% advance'>50% Advance</option>
                <option value='100% advance'>100% Advance</option>
                <option value='Net 30'>Net 30</option>
                <option value='Net 60'>Net 60</option>
              </select>
            </div>
          </div>

          <div className='flex items-center gap-3 mt-6'>
            <button
              onClick={onClose}
              className='flex-1 px-4 py-3 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors font-medium'
            >
              Cancel
            </button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleSubmit}
              disabled={loading}
              className='flex-1 px-4 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-semibold shadow-lg shadow-emerald-500/20 disabled:opacity-50'
            >
              {loading ? 'Sending...' : 'Verify & Send'}
            </motion.button>
          </div>
        </motion.div>
      </div>
    </ModalPortal>
  )
}