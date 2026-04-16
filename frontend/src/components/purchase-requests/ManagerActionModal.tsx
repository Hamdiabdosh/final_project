import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle, XCircle, RefreshCw, X } from 'lucide-react'
import { toast } from 'sonner'
import ModalPortal from '@/components/modal-portal'
import { PurchaseRequest } from './utils'

type ManagerAction = 'approve' | 'reject' | 'discuss'

interface ManagerActionModalProps {
  request: PurchaseRequest | null
  action: ManagerAction | null
  isOpen: boolean
  onClose: () => void
  onSubmit: (action: ManagerAction, manager_notes: string) => void
  loading: boolean
}

export default function ManagerActionModal({
  request,
  action,
  isOpen,
  onClose,
  onSubmit,
  loading
}: ManagerActionModalProps) {
  const [managerNotes, setManagerNotes] = useState('')

  useEffect(() => {
    if (!isOpen) {
      setManagerNotes('')
    }
  }, [isOpen])

  const handleSubmit = () => {
    if (action !== 'approve' && !managerNotes.trim()) {
      toast.error(action === 'reject' ? 'Rejection reason is required' : 'Discussion note is required')
      return
    }
    
    onSubmit(action!, managerNotes)
  }

  if (!isOpen || !request || !action) return null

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
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                action === 'approve' ? 'bg-gradient-to-br from-emerald-500 to-emerald-600' :
                action === 'reject' ? 'bg-gradient-to-br from-red-500 to-red-600' :
                'bg-gradient-to-br from-amber-500 to-amber-600'
              }`}>
                {action === 'approve' ? <CheckCircle className='w-5 h-5 text-white' /> :
                 action === 'reject' ? <XCircle className='w-5 h-5 text-white' /> :
                 <RefreshCw className='w-5 h-5 text-white' />}
              </div>
              <div>
                <h3 className='text-lg font-bold text-white'>
                  {action === 'approve' ? 'Approve Request' :
                   action === 'reject' ? 'Reject Request' :
                   'Request Discussion'}
                </h3>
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
              <label className='block text-xs font-medium text-slate-400 mb-2'>
                {action === 'approve' ? 'Approval Notes (Optional)' :
                 action === 'reject' ? 'Rejection Reason (Required)' :
                 'Discussion Note (Required)'}
              </label>
              <textarea
                value={managerNotes}
                onChange={(e) => setManagerNotes(e.target.value)}
                placeholder={
                  action === 'approve' ? 'Add notes for the accountant...' :
                  action === 'reject' ? 'Explain why this request is being rejected...' :
                  'Explain what needs to be discussed with accountant...'
                }
                className='w-full h-32 rounded-xl bg-slate-800/50 border border-slate-700 text-white px-4 py-3 text-sm placeholder:text-slate-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none resize-none'
              />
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
              className={`flex-1 px-4 py-3 rounded-xl font-semibold shadow-lg disabled:opacity-50 ${
                action === 'approve' ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-emerald-500/20' :
                action === 'reject' ? 'bg-gradient-to-r from-red-500 to-red-600 text-white shadow-red-500/20' :
                'bg-gradient-to-r from-amber-500 to-amber-600 text-white shadow-amber-500/20'
              }`}
            >
              {loading ? 'Processing...' : 
               action === 'approve' ? 'Approve' :
               action === 'reject' ? 'Reject' :
               'Send to Accountant'}
            </motion.button>
          </div>
        </motion.div>
      </div>
    </ModalPortal>
  )
}