import { motion } from 'framer-motion'
import { 
  X, CheckCircle, XCircle, ShoppingCart, Package, Truck, Download,
  FileText, Eye, DollarSign, Calendar, ClipboardList, MessageCircle
} from 'lucide-react'
import ModalPortal from '@/components/modal-portal'
import { 
  PurchaseRequest, 
  getStatusColors, 
  getPriorityColors, 
  statusLabels,
  formatMoney,
  formatDate,
  readItemVariantLabel
} from './utils'

interface RequestDetailModalProps {
  request: PurchaseRequest | null
  isOpen: boolean
  onClose: () => void
  canVerify: boolean
  canApprove: boolean
  canOrder: boolean
  canReadyToReceive: boolean
  canSetDelivery: boolean
  canReceive: boolean
  canMarkDelivered: boolean
  actionLoadingId: number | null
  detailLoading: boolean
  historyLoading: boolean
  statusHistory: Array<{
    history_id: number
    from_status: string | null
    to_status: string
    note: string | null
    changed_at: string
    changed_by_name?: string | null
  }>
  auditHistory: Array<{
    audit_log_id: number
    action: string
    previous_value?: string | null
    new_value?: string | null
    created_at: string
    performed_by_name?: string | null
  }>
  onVerify: (pr: PurchaseRequest) => void
  onDeny: (pr: PurchaseRequest) => void
  onApprove: (pr: PurchaseRequest) => void
  onMarkOrdered: (pr: PurchaseRequest) => void
  onRecordAdvance: (pr: PurchaseRequest) => void
  onReadyToReceive: (pr: PurchaseRequest) => void
  onSetDeliverySchedule: (pr: PurchaseRequest) => void
  onMarkDelivered: (pr: PurchaseRequest) => void
  onReceive: (pr: PurchaseRequest) => void
}

export default function RequestDetailModal({
  request,
  isOpen,
  onClose,
  canVerify,
  canApprove,
  canOrder,
  canReadyToReceive,
  canSetDelivery,
  canReceive,
  canMarkDelivered,
  actionLoadingId,
  detailLoading,
  historyLoading,
  statusHistory,
  auditHistory,
  onVerify,
  onDeny,
  onApprove,
  onMarkOrdered,
  onRecordAdvance,
  onReadyToReceive,
  onSetDeliverySchedule,
  onMarkDelivered,
  onReceive
}: RequestDetailModalProps) {
  if (!request) return null

  return (
    <ModalPortal>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className='fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm'
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className='sales-surface z-[1000000] w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-gradient-to-br from-slate-900/95 via-blue-950/90 to-slate-900/95 border border-blue-400/30 rounded-3xl shadow-2xl backdrop-blur-xl'
          onClick={(e) => e.stopPropagation()}
        >
          <div className='sticky top-0 bg-slate-900/90 backdrop-blur-xl border-b border-slate-700/50 p-6 rounded-t-3xl flex items-center justify-between'>
            <div>
              <div className='flex items-center gap-3 mb-1'>
                <h2 className='text-2xl font-bold text-white'>{request.request_number}</h2>
                <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getStatusColors(request.status).bg} ${getStatusColors(request.status).text}`}>
                  {statusLabels[request.status] || request.status}
                </span>
                <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getPriorityColors(request.priority).bg} ${getPriorityColors(request.priority).text}`}>
                  {request.priority}
                </span>
              </div>
              <p className='text-slate-400'>Created on {formatDate(request.created_at)}</p>
            </div>
            <motion.button
              type="button"
              whileHover={{ scale: 1.1, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              onClick={onClose}
              className='w-10 h-10 rounded-xl bg-slate-800/50 hover:bg-slate-700/50 flex items-center justify-center transition-colors'
            >
              <X size={20} className='text-slate-300' />
            </motion.button>
          </div>

          <div className='p-6 space-y-6'>
            <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4'>
              <div className='sales-surface bg-slate-800/30 border border-slate-700/50 rounded-2xl p-4'>
                <p className='text-xs text-slate-400'>Branch</p>
                <p className='text-sm font-semibold text-white mt-1'>{request.branch_name}</p>
              </div>
              <div className='sales-surface bg-slate-800/30 border border-slate-700/50 rounded-2xl p-4'>
                <p className='text-xs text-slate-400'>Supplier</p>
                <p className='text-sm font-semibold text-white mt-1'>{request.supplier_name || '-'}</p>
                <p className='text-[11px] text-slate-400 mt-1'>Tax: {request.tax_type || request.supplier_tax_type || 'NONE'}</p>
              </div>
              <div className='sales-surface bg-slate-800/30 border border-slate-700/50 rounded-2xl p-4'>
                <p className='text-xs text-slate-400'>Requested By</p>
                <p className='text-sm font-semibold text-white mt-1'>{request.requested_by_name}</p>
                <p className='text-[11px] text-slate-400 mt-1'>Updated: {formatDate(request.updated_at)}</p>
              </div>
              <div className='sales-surface bg-slate-800/30 border border-slate-700/50 rounded-2xl p-4'>
                <p className='text-xs text-slate-400'>Financial</p>
                <p className='text-sm font-semibold text-white mt-1'>Sub-total: {formatMoney(request.total_amount)}</p>
                <p className='text-[11px] text-slate-400 mt-1'>Tax: {formatMoney(request.tax_amount)}</p>
                <p className='text-[11px] text-emerald-300 mt-1'>Grand: {formatMoney(request.grand_total ?? request.total_amount)}</p>
              </div>
            </div>

            {/* Budget Information - Only show if set by accountant */}
            {(request.budget_max_price || request.budget_delivery_days || request.budget_payment_terms || request.accountant_notes) && (
              <div className='sales-surface bg-gradient-to-r from-emerald-900/30 to-blue-900/30 border border-emerald-500/30 rounded-2xl p-4'>
                <div className='flex items-center gap-2 mb-3'>
                  <div className='w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center'>
                    <CheckCircle size={16} className='text-emerald-400' />
                  </div>
                  <h3 className='text-sm font-semibold text-emerald-300'>Budget Information (Set by Accountant)</h3>
                </div>
                <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
                  {request.budget_max_price && (
                    <div>
                      <p className='text-xs text-slate-400'>Max Budget Approved</p>
                      <p className='text-lg font-bold text-emerald-300 mt-1'>{formatMoney(request.budget_max_price)}</p>
                    </div>
                  )}
                  {request.budget_delivery_days && (
                    <div>
                      <p className='text-xs text-slate-400'>Delivery Days</p>
                      <p className='text-lg font-bold text-white mt-1'>{request.budget_delivery_days} days</p>
                    </div>
                  )}
                  {request.budget_payment_terms && (
                    <div>
                      <p className='text-xs text-slate-400'>Payment Terms</p>
                      <p className='text-lg font-bold text-white mt-1'>{request.budget_payment_terms}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Manager Discussion Notes - shown when manager requested discussion */}
            {request.manager_notes && (
              <div className='sales-surface bg-gradient-to-r from-amber-900/30 to-orange-900/30 border border-amber-500/30 rounded-2xl p-4'>
                <div className='flex items-center gap-2 mb-3'>
                  <div className='w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center'>
                    <MessageCircle size={16} className='text-amber-400' />
                  </div>
                  <h3 className='text-sm font-semibold text-amber-300'>Manager Discussion</h3>
                </div>
                <p className='text-sm text-slate-200'>{request.manager_notes}</p>
                {request.manager_reviewed_at && (
                  <p className='text-xs text-slate-500 mt-2'>
                    Manager reviewed on: {new Date(request.manager_reviewed_at).toLocaleString()}
                  </p>
                )}
              </div>
            )}

            <div className='sales-surface bg-slate-800/30 border border-slate-700/50 rounded-2xl overflow-hidden'>
              <div className='p-4 border-b border-slate-700/50 flex items-center justify-between'>
                <h3 className='text-sm font-semibold text-slate-300'>Product Lines</h3>
                {detailLoading && <span className='text-xs text-blue-300'>Refreshing details...</span>}
              </div>
              <div className='overflow-x-auto'>
                <table className='w-full min-w-[980px]'>
                  <thead className='bg-slate-800/50'>
                    <tr>
                      <th className='text-left text-xs font-semibold text-slate-400 px-4 py-3 w-16'>Image</th>
                      <th className='text-left text-xs font-semibold text-slate-400 px-4 py-3'>Product</th>
                      <th className='text-left text-xs font-semibold text-slate-400 px-4 py-3'>Variant</th>
                      <th className='text-left text-xs font-semibold text-slate-400 px-4 py-3'>Details</th>
                      <th className='text-right text-xs font-semibold text-slate-400 px-4 py-3'>Qty</th>
                      <th className='text-right text-xs font-semibold text-slate-400 px-4 py-3'>Unit Cost</th>
                      <th className='text-right text-xs font-semibold text-slate-400 px-4 py-3'>Line Total</th>
                    </tr>
                  </thead>
                  <tbody className='divide-y divide-slate-700/30'>
                    {request.items?.map((item, idx) => (
                      <tr key={idx} className='hover:bg-slate-800/30 transition-colors align-top'>
                        <td className='px-4 py-3'>
                          <div className='w-12 h-12 rounded-lg bg-slate-800/50 overflow-hidden border border-slate-700/50'>
                            {(item as any).product_image || (item as any).variant_image ? (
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
                                <Package size={16} className='text-slate-600' />
                              </div>
                            )}
                          </div>
                        </td>
                        <td className='px-4 py-3 text-sm text-white'>
                          <div className='font-medium'>{item.product_name}</div>
                          {item.product_description && <div className='text-xs text-slate-400 mt-1 line-clamp-2'>{item.product_description}</div>}
                        </td>
                        <td className='px-4 py-3 text-sm text-slate-200'>
                          <div className='font-medium'>{readItemVariantLabel(item)}</div>
                          <div className='text-xs text-slate-400 mt-1'>SKU: {item.variant_sku || '-'} | Barcode: {item.variant_barcode || '-'}</div>
                        </td>
                        <td className='px-4 py-3 text-xs text-slate-300'>
                          <div>Category: {item.category_name || '-'}</div>
                          <div className='mt-1'>Supplier: {item.product_supplier_name || request.supplier_name || '-'}</div>
                          <div className='mt-1'>Sales Type: {item.product_sales_type || '-'}</div>
                        </td>
                        <td className='px-4 py-3 text-sm text-slate-200 text-right'>{item.requested_quantity}</td>
                        <td className='px-4 py-3 text-sm text-slate-200 text-right'>{formatMoney(item.unit_cost)}</td>
                        <td className='px-4 py-3 text-sm text-emerald-300 text-right font-semibold'>{formatMoney(item.total_cost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {request.notes && (
              <div className='sales-surface bg-slate-800/30 border border-slate-700/50 rounded-2xl p-4'>
                <h3 className='text-sm font-semibold text-slate-300 mb-2'>Notes</h3>
                <p className='text-slate-400'>{request.notes}</p>
              </div>
            )}

            <div className='sales-surface bg-slate-800/30 border border-slate-700/50 rounded-2xl p-4'>
              <h3 className='text-sm font-semibold text-slate-300 mb-3'>Activity Timeline</h3>
              {historyLoading ? (
                <p className='text-xs text-slate-400'>Loading timeline...</p>
              ) : statusHistory.length === 0 ? (
                <p className='text-xs text-slate-400'>No timeline entries yet.</p>
              ) : (
                <div className='space-y-2'>
                  {statusHistory.map((entry) => (
                    <div key={entry.history_id} className='rounded-xl border border-slate-700/40 bg-slate-900/30 px-3 py-2'>
                      <p className='text-sm text-slate-100'>
                        <span className='font-semibold'>{entry.changed_by_name || 'System'}</span>
                        {' moved '}
                        <span className='text-slate-300'>{entry.from_status || 'start'}</span>
                        {' -> '}
                        <span className='text-emerald-300'>{entry.to_status}</span>
                      </p>
                      {entry.note && <p className='text-xs text-slate-400 mt-1'>{entry.note}</p>}
                      <p className='text-[11px] text-slate-500 mt-1'>{new Date(entry.changed_at).toLocaleString()}</p>
                    </div>
                  ))}
                </div>
              )}
              {!historyLoading && auditHistory.length > 0 && (
                <p className='text-[11px] text-slate-500 mt-3'>Audit logs: {auditHistory.length}</p>
              )}
            </div>

            <div className='flex flex-wrap gap-3 pt-4'>
              {request.status === 'pending' && canVerify && (
                <>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className='flex items-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-semibold transition-colors'
                    onClick={() => void onVerify(request)}
                    disabled={actionLoadingId === request.purchase_request_id}
                  >
                    <CheckCircle size={20} />
                    Verify
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className='flex items-center gap-2 px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-semibold transition-colors'
                    onClick={() => void onDeny(request)}
                    disabled={actionLoadingId === request.purchase_request_id}
                  >
                    <XCircle size={20} />
                    Reject
                  </motion.button>
                </>
              )}
              {request.status === 'verified' && canApprove && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className='flex items-center gap-2 px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-semibold transition-colors'
                  onClick={() => void onApprove(request)}
                  disabled={actionLoadingId === request.purchase_request_id}
                >
                  <CheckCircle size={20} />
                  Approve Request
                </motion.button>
              )}
              {request.status === 'approved' && canOrder && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className='flex items-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-semibold transition-colors'
                  onClick={() => void onMarkOrdered(request)}
                  disabled={actionLoadingId === request.purchase_request_id}
                >
                  <ShoppingCart size={20} />
                  Mark As Ordered
                </motion.button>
              )}
              {request.status === 'po_created' && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className='flex items-center gap-2 px-6 py-3 bg-teal-500 hover:bg-teal-600 text-white rounded-xl font-semibold transition-colors'
                  onClick={() => void onRecordAdvance(request)}
                  disabled={actionLoadingId === request.purchase_request_id}
                >
                  <Package size={20} />
                  Record Advance Payment
                </motion.button>
              )}
              {request.status === 'purchasing' && canReadyToReceive && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className='flex items-center gap-2 px-6 py-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl font-semibold transition-colors'
                  onClick={() => void onReadyToReceive(request)}
                  disabled={actionLoadingId === request.purchase_request_id}
                >
                  <Truck size={20} />
                  Mark Ready To Receive
                </motion.button>
              )}
              {request.status === 'advance_paid' && canSetDelivery && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className='flex items-center gap-2 px-6 py-3 bg-violet-500 hover:bg-violet-600 text-white rounded-xl font-semibold transition-colors'
                  onClick={() => void onSetDeliverySchedule(request)}
                  disabled={actionLoadingId === request.purchase_request_id}
                >
                  <Truck size={20} />
                  Mark Ready To Receive
                </motion.button>
              )}
              {request.status === 'ready_to_receive' && canReceive && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className='flex items-center gap-2 px-6 py-3 bg-green-500 hover:bg-green-600 text-white rounded-xl font-semibold transition-colors'
                  onClick={() => void onReceive(request)}
                  disabled={actionLoadingId === request.purchase_request_id}
                >
                  <Package size={20} />
                  Receive Into Stock
                </motion.button>
              )}
              {request.status === 'awaiting_delivery' && canMarkDelivered && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className='flex items-center gap-2 px-6 py-3 bg-teal-500 hover:bg-teal-600 text-white rounded-xl font-semibold transition-colors'
                  onClick={() => void onMarkDelivered(request)}
                  disabled={actionLoadingId === request.purchase_request_id}
                >
                  <Package size={20} />
                  Mark Delivered
                </motion.button>
              )}
              {request.status === 'delivered' && request.supplier_delivery_message && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className='flex items-center gap-2 px-6 py-3 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 rounded-xl font-semibold transition-colors'
                  onClick={() => alert(`Supplier Message:\n${request.supplier_delivery_message}`)}
                >
                  <Truck size={20} />
                  View Supplier Message
                </motion.button>
              )}
              {request.status === 'delivered' && request.inspection_notes && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className='flex items-center gap-2 px-6 py-3 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border border-blue-500/30 rounded-xl font-semibold transition-colors'
                  onClick={() => alert(`Inspection Notes:\n${request.inspection_notes}`)}
                >
                  <Package size={20} />
                  View Inspection Notes
                </motion.button>
              )}
              {request.status === 'final_payment' && canReadyToReceive && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className='flex items-center gap-2 px-6 py-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl font-semibold transition-colors'
                  onClick={() => void onReadyToReceive(request)}
                  disabled={actionLoadingId === request.purchase_request_id}
                >
                  <Truck size={20} />
                  Mark Ready To Receive
                </motion.button>
              )}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className='flex items-center gap-2 px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-semibold transition-colors'
              >
                <Download size={20} />
                Export PDF
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className='flex items-center gap-2 px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-semibold transition-colors'
                onClick={onClose}
              >
                Close
              </motion.button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </ModalPortal>
  )
}