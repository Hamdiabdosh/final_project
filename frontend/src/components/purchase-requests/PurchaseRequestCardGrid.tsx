import { motion, AnimatePresence } from 'framer-motion'
import { FileText } from 'lucide-react'
import { PurchaseRequest } from './utils'
import PurchaseRequestCard from './PurchaseRequestCard'

interface PurchaseRequestCardGridProps {
  requests: PurchaseRequest[]
  loading: boolean
  canVerify: boolean
  canApprove: boolean
  actionLoadingId: number | null
  onViewDetails: (pr: PurchaseRequest) => void
  onVerify: (pr: PurchaseRequest) => void
  onApprove: (pr: PurchaseRequest) => void
  onDeny: (pr: PurchaseRequest) => void
  onRequestDiscussion: (pr: PurchaseRequest) => void
  searchTerm: string
}

export default function PurchaseRequestCardGrid({
  requests,
  loading,
  canVerify,
  canApprove,
  actionLoadingId,
  onViewDetails,
  onVerify,
  onApprove,
  onDeny,
  onRequestDiscussion,
  searchTerm
}: PurchaseRequestCardGridProps) {
  if (loading) {
    return (
      <div className='flex items-center justify-center py-20'>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className='w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full'
        />
      </div>
    )
  }

  if (requests.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className='text-center py-20'
      >
        <FileText className='w-20 h-20 text-slate-300 dark:text-slate-600 mx-auto mb-4' />
        <h3 className='text-xl font-semibold text-slate-600 dark:text-slate-400 mb-2'>No purchase requests found</h3>
        <p className='text-slate-500 dark:text-slate-500'>
          {searchTerm ? 'Try adjusting your search or filters' : 'Create your first purchase request to get started'}
        </p>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      className='grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6'
    >
      <AnimatePresence>
        {requests.map((pr, index) => (
          <PurchaseRequestCard
            key={pr.purchase_request_id}
            pr={pr}
            index={index}
            canVerify={canVerify}
            canApprove={canApprove}
            actionLoadingId={actionLoadingId}
            onViewDetails={onViewDetails}
            onVerify={onVerify}
            onApprove={onApprove}
            onDeny={onDeny}
            onRequestDiscussion={onRequestDiscussion}
          />
        ))}
      </AnimatePresence>
    </motion.div>
  )
}