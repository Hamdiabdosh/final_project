import { motion } from 'framer-motion'

interface PurchaseRequestHeaderProps {
  roleLabel: string
  canVerify: boolean
  canApprove: boolean
  canOrder: boolean
  canReadyToReceive: boolean
}

export default function PurchaseRequestHeader({
  roleLabel,
  canVerify,
  canApprove,
  canOrder,
  canReadyToReceive
}: PurchaseRequestHeaderProps) {
  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className='flex items-center justify-between flex-wrap gap-4'
      >
        <div>
          <h1 className='text-4xl font-bold text-slate-900 dark:text-white mb-2'>
            Purchase Requests
          </h1>
          <p className='text-slate-600 dark:text-slate-400 text-lg'>
            Manage and track all inventory purchase requests with ease
          </p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className='sales-surface rounded-2xl border border-blue-400/20 bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 p-4 text-slate-100 backdrop-blur-xl'
      >
        <div className='flex flex-wrap items-center gap-2 text-xs'>
          <span className='rounded-full bg-blue-500/20 px-3 py-1 font-semibold text-blue-300'>
            Role: {roleLabel}
          </span>
          <span className={`rounded-full px-3 py-1 font-semibold ${canVerify ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-700/60 text-slate-300'}`}>
            Verify
          </span>
          <span className={`rounded-full px-3 py-1 font-semibold ${canApprove ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-700/60 text-slate-300'}`}>
            Approve / Deny
          </span>
          <span className={`rounded-full px-3 py-1 font-semibold ${canOrder ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-700/60 text-slate-300'}`}>
            Mark Ordered
          </span>
          <span className={`rounded-full px-3 py-1 font-semibold ${canReadyToReceive ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-700/60 text-slate-300'}`}>
            Ready To Receive
          </span>
        </div>
        <p className='mt-3 text-xs text-slate-300'>
          Workflow: pending -&gt; verified -&gt; approved -&gt; negotiating -&gt; po_created -&gt; advance_paid -&gt; awaiting_delivery -&gt; delivered -&gt; inspected -&gt; reconciled -&gt; final_payment -&gt; ready_to_receive -&gt; received -&gt; closed.
        </p>
      </motion.div>
    </>
  )
}