import { motion } from 'framer-motion'
import { Package, User, Eye, CheckCircle, RefreshCw, X, Send } from 'lucide-react'
import { 
  PurchaseRequest, 
  getStatusColors, 
  getPriorityColors, 
  statusLabels,
  formatDate 
} from './utils'

interface PurchaseRequestCardProps {
  pr: PurchaseRequest
  index: number
  canVerify: boolean
  canApprove: boolean
  actionLoadingId: number | null
  onViewDetails: (pr: PurchaseRequest) => void
  onVerify: (pr: PurchaseRequest) => void
  onApprove: (pr: PurchaseRequest) => void
  onDeny: (pr: PurchaseRequest) => void
  onRequestDiscussion: (pr: PurchaseRequest) => void
}

export default function PurchaseRequestCard({
  pr,
  index,
  canVerify,
  canApprove,
  actionLoadingId,
  onViewDetails,
  onVerify,
  onApprove,
  onDeny,
  onRequestDiscussion
}: PurchaseRequestCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ delay: index * 0.05 }}
      whileHover={{ y: -5, scale: 1.02 }}
      className='sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-3xl p-6 shadow-[0_18px_40px_rgba(2,6,23,0.35)] hover:shadow-[0_22px_46px_rgba(2,6,23,0.42)] transition-all duration-300 text-slate-100 backdrop-blur-xl cursor-pointer'
      onClick={() => onViewDetails(pr)}
    >
      <div className='flex items-start justify-between mb-4'>
        <div>
          <div className='flex items-center gap-2 mb-1'>
            <span className='text-lg font-bold text-slate-100'>{pr.request_number}</span>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${getStatusColors(pr.status).bg} ${getStatusColors(pr.status).text}`}>
              {statusLabels[pr.status] || pr.status}
            </span>
          </div>
          <p className='text-sm text-slate-400'>{formatDate(pr.created_at)}</p>
        </div>
      </div>

      <div className='space-y-3 mb-4'>
        <div className='flex items-center gap-3'>
          <div className='w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center'>
            <Package size={16} className='text-purple-400' />
          </div>
          <div>
            <p className='text-xs text-slate-400'>Branch</p>
            <p className='text-sm font-medium text-slate-200'>{pr.branch_name}</p>
          </div>
        </div>
        <div className='flex items-center gap-3'>
          <div className='w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center'>
            <User size={16} className='text-emerald-400' />
          </div>
          <div>
            <p className='text-xs text-slate-400'>Requested By</p>
            <p className='text-sm font-medium text-slate-200'>{pr.requested_by_name}</p>
          </div>
        </div>
      </div>

      {pr.items && pr.items.length > 0 && (
        <div className='pt-4 border-t border-slate-700/50'>
          <p className='text-xs text-slate-400 mb-2'>Products</p>
          <div className='grid grid-cols-3 gap-2'>
            {pr.items.slice(0, 3).map((item, idx) => (
              <div key={idx} className='relative group'>
                <div className='aspect-square rounded-lg bg-slate-800/50 overflow-hidden border border-slate-700/50'>
                  {(item as any).product_image || (item as any).variant_image || (item as any).product_catalog_name ? (
                    <img 
                      src={(item as any).product_image || (item as any).variant_image || ''} 
                      alt={item.product_name}
                      className='w-full h-full object-cover'
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none'
                      }}
                    />
                  ) : (
                    <div className='w-full h-full flex items-center justify-center'>
                      <Package size={20} className='text-slate-600' />
                    </div>
                  )}
                </div>
                <div className='mt-1'>
                  <p className='text-[10px] text-slate-300 truncate'>{item.product_name}</p>
                  <p className='text-[9px] text-slate-500'>x{item.requested_quantity}</p>
                </div>
              </div>
            ))}
            {pr.items.length > 3 && (
              <div className='aspect-square rounded-lg bg-slate-800/50 border border-slate-700/50 flex items-center justify-center'>
                <span className='text-xs text-slate-400'>+{pr.items.length - 3}</span>
              </div>
            )}
          </div>
        </div>
      )}

      <div className='pt-4 border-t border-slate-700/50 flex items-center justify-between'>
        <div className='flex items-center gap-2'>
          {pr.status === 'pending' && canVerify && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className='px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-medium text-sm flex items-center gap-2 transition-colors'
              onClick={(e) => {
                e.stopPropagation()
                void onVerify(pr)
              }}
              disabled={actionLoadingId === pr.purchase_request_id}
            >
              <Send size={16} />
              Verify & Send to Manager
            </motion.button>
          )}
          {pr.status === 'pending_manager_approval' && canApprove && (
            <div className='flex gap-2'>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className='px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-medium text-sm flex items-center gap-2 transition-colors'
                onClick={(e) => {
                  e.stopPropagation()
                  void onApprove(pr)
                }}
                disabled={actionLoadingId === pr.purchase_request_id}
              >
                <CheckCircle size={16} />
                Approve
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className='px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg font-medium text-sm flex items-center gap-2 transition-colors'
                onClick={(e) => {
                  e.stopPropagation()
                  void onRequestDiscussion(pr)
                }}
                disabled={actionLoadingId === pr.purchase_request_id}
              >
                <RefreshCw size={16} />
                Request Discussion
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className='px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium text-sm flex items-center gap-2 transition-colors'
                onClick={(e) => {
                  e.stopPropagation()
                  void onDeny(pr)
                }}
                disabled={actionLoadingId === pr.purchase_request_id}
              >
                <X size={16} />
                Reject
              </motion.button>
            </div>
          )}
        </div>
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          className='w-9 h-9 rounded-lg bg-slate-700/50 hover:bg-slate-600/50 flex items-center justify-center transition-colors'
          onClick={(e) => {
            e.stopPropagation()
            onViewDetails(pr)
          }}
        >
          <Eye size={18} className='text-slate-300' />
        </motion.button>
      </div>
    </motion.div>
  )
}