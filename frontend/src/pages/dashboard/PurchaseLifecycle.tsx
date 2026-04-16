import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  ArrowLeft, Clock, Check, PackageCheck, Truck, ClipboardCheck, 
  FileText, HandCoins, DollarSign, AlertTriangle, CreditCard, 
  Store, MessageSquare, History, FileDown, User, Calendar
} from 'lucide-react'
import { getAuthToken } from "@/lib/auth"

interface PurchaseRequest {
  purchase_request_id: number
  request_number: string
  status: string
  created_at: string
  total_amount: number
  approved_budget: number
  negotiated_price: number
  grand_total: number
  advance_amount: number
  remaining_balance: number
  supplier_name: string
  branch_name: string
  po_number: string
  pay_number: string
  delivery_date: string
  is_price_locked: boolean
  retail_price: number
  wholesale_price: number
  margin_percent: number
  selling_price_status: string
  damage_resolution_status: string
  damage_fault: string
  resolution_type: string
  damage_deduction_amount: number
}

interface StatusHistory {
  id: number
  from_status: string
  to_status: string
  changed_by: number
  changed_by_name: string
  notes: string
  created_at: string
}

interface Message {
  message_id: number
  message: string
  message_type: string
  is_system_message: boolean
  stage: string
  user_id: number
  username: string
  role: string
  created_at: string
}

interface PaymentEvidence {
  id: number
  description: string
  file_url: string
  uploaded_by: string
  uploaded_at: string
}

interface InspectionData {
  receipt: any
  items: any[]
  summary: {
    totalExpected: number
    totalReceived: number
    totalGoodQuantity: number
    totalDamaged: number
    totalMissing: number
    inspectedAmount: number
  }
}

const flowSteps = [
  { key: 'pending', label: 'Request Created', icon: FileText },
  { key: 'pending_manager_approval', label: 'Manager Approval', icon: User },
  { key: 'verified', label: 'Verified', icon: Check },
  { key: 'approved', label: 'Approved', icon: Check },
  { key: 'negotiating', label: 'Negotiation', icon: HandCoins },
  { key: 'po_created', label: 'PO Created', icon: FileText },
  { key: 'advance_paid', label: 'Advance Paid', icon: CreditCard },
  { key: 'awaiting_delivery', label: 'Awaiting Delivery', icon: Truck },
  { key: 'delivered', label: 'Delivered', icon: PackageCheck },
  { key: 'inspected', label: 'Inspected', icon: ClipboardCheck },
  { key: 'damage_resolution', label: 'Damage Resolution', icon: AlertTriangle },
  { key: 'reconciled', label: 'Reconciled', icon: Check },
  { key: 'final_payment', label: 'Final Payment', icon: CreditCard },
  { key: 'selling_price_pending', label: 'Price Decision', icon: DollarSign },
  { key: 'ready_to_receive', label: 'Ready to Receive', icon: Store },
  { key: 'received', label: 'Stock Received', icon: PackageCheck },
]

const statusLabels: Record<string, string> = {
  pending: 'Pending',
  pending_manager_approval: 'Pending Approval',
  verified: 'Verified',
  approved: 'Approved',
  negotiating: 'Negotiating',
  po_created: 'PO Created',
  advance_paid: 'Advance Paid',
  awaiting_delivery: 'Awaiting Delivery',
  delivered: 'Delivered',
  inspected: 'Inspected',
  damage_resolution: 'Damage Resolution',
  reconciled: 'Reconciled',
  final_payment: 'Final Payment',
  selling_price_pending: 'Price Pending',
  ready_to_receive: 'Ready to Receive',
  received: 'Received',
  closed: 'Closed',
}

const statusColors: Record<string, string> = {
  pending: 'bg-gray-100 text-gray-700',
  pending_manager_approval: 'bg-yellow-100 text-yellow-700',
  verified: 'bg-blue-100 text-blue-700',
  approved: 'bg-emerald-100 text-emerald-700',
  negotiating: 'bg-amber-100 text-amber-700',
  po_created: 'bg-violet-100 text-violet-700',
  advance_paid: 'bg-teal-100 text-teal-700',
  awaiting_delivery: 'bg-orange-100 text-orange-700',
  delivered: 'bg-cyan-100 text-cyan-700',
  inspected: 'bg-purple-100 text-purple-700',
  damage_resolution: 'bg-red-100 text-red-700',
  reconciled: 'bg-emerald-100 text-emerald-700',
  final_payment: 'bg-pink-100 text-pink-700',
  selling_price_pending: 'bg-amber-100 text-amber-700',
  ready_to_receive: 'bg-indigo-100 text-indigo-700',
  received: 'bg-emerald-100 text-emerald-700',
  closed: 'bg-gray-100 text-gray-700',
}

const moneyETB = (v: number | null | undefined) => `ETB ${Number(v || 0).toLocaleString()}`

export default function PurchaseLifecyclePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [request, setRequest] = useState<PurchaseRequest | null>(null)
  const [history, setHistory] = useState<StatusHistory[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [inspectionData, setInspectionData] = useState<InspectionData | null>(null)
  const [paymentEvidence, setPaymentEvidence] = useState<PaymentEvidence[]>([])
  const [activeTab, setActiveTab] = useState<'timeline' | 'details' | 'chat' | 'activity'>('timeline')

  useEffect(() => {
    if (id) fetchData()
  }, [id])

  const fetchData = async () => {
    const token = getAuthToken()
    if (!token) return
    
    try {
      setLoading(true)
      
      // Fetch request details
      const reqRes = await fetch(`/api/purchase-requests/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const reqData = await reqRes.json()
      setRequest(reqData)
      
      // Fetch history
      const histRes = await fetch(`/api/purchase-requests/${id}/history`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const histData = await histRes.json()
      setHistory(Array.isArray(histData) ? histData : (histData?.data || []))
      
      // Fetch messages/chat
      const msgRes = await fetch(`/api/purchase-requests/${id}/messages`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const msgData = await msgRes.json()
      setMessages(Array.isArray(msgData) ? msgData : (msgData?.data || []))
      
      // Fetch inspection data
      try {
        const inspRes = await fetch(`/api/purchase-requests/${id}/inspection`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        const inspData = await inspRes.json()
        if (inspData?.success) setInspectionData(inspData.data)
      } catch (e) { console.error('No inspection data') }
      
    } catch (error) {
      console.error('Failed to load lifecycle data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getCurrentStageIndex = () => {
    if (!request) return 0
    const idx = flowSteps.findIndex(s => s.key === request.status)
    return idx >= 0 ? idx : 0
  }

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-'
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-violet-600 mx-auto mb-4"></div>
          <p className="text-gray-500 dark:text-gray-400">Loading lifecycle data...</p>
        </div>
      </div>
    )
  }

  if (!request) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 dark:text-gray-400">Purchase request not found</p>
          <button onClick={() => navigate(-1)} className="mt-4 text-violet-600 hover:underline">
            Go Back
          </button>
        </div>
      </div>
    )
  }

  const activeStageIdx = getCurrentStageIndex()

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => navigate(-1)} 
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
              >
                <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-300" />
              </button>
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                  Purchase Lifecycle
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {request.request_number} • {request.supplier_name || 'No supplier'}
                </p>
              </div>
            </div>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusColors[request.status]} ${request.status === 'received' ? 'ring-2 ring-emerald-500' : ''}`}>
              {statusLabels[request.status] || request.status}
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Tab Navigation */}
        <div className="flex gap-2 mb-6 overflow-x-auto">
          {[
            { key: 'timeline', label: 'Timeline', icon: Clock },
            { key: 'details', label: 'Details', icon: FileText },
            { key: 'chat', label: 'Chat History', icon: MessageSquare },
            { key: 'activity', label: 'Activity Log', icon: History },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === tab.key 
                  ? 'bg-violet-600 text-white' 
                  : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Timeline View */}
        {activeTab === 'timeline' && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6"
          >
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-6">Workflow Timeline</h2>
            
            <div className="relative">
              {/* Progress Line */}
              <div className="absolute top-6 left-0 right-0 h-1 bg-gray-200 dark:bg-gray-700 rounded">
                <div 
                  className="h-full bg-violet-600 rounded transition-all duration-500"
                  style={{ width: `${(activeStageIdx / (flowSteps.length - 1)) * 100}%` }}
                />
              </div>
              
              {/* Steps */}
              <div className="relative flex justify-between pt-2">
                {flowSteps.map((step, idx) => {
                  const StepIcon = step.icon
                  const isCompleted = idx < activeStageIdx
                  const isCurrent = idx === activeStageIdx
                  const isFuture = idx > activeStageIdx
                  
                  return (
                    <div key={step.key} className="flex flex-col items-center">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                        isCurrent 
                          ? 'bg-violet-600 text-white ring-4 ring-violet-100 dark:ring-violet-900' 
                          : isCompleted 
                            ? 'bg-emerald-500 text-white' 
                            : 'bg-gray-200 dark:bg-gray-700 text-gray-400'
                      }`}>
                        <StepIcon className="w-5 h-5" />
                      </div>
                      <p className={`mt-2 text-xs text-center max-w-[80px] ${
                        isCurrent ? 'font-semibold text-violet-600 dark:text-violet-400' :
                        isCompleted ? 'text-emerald-600 dark:text-emerald-400' :
                        'text-gray-400 dark:text-gray-500'
                      }`}>
                        {step.label}
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Current Status Details */}
            <div className="mt-8 p-4 bg-violet-50 dark:bg-violet-500/10 rounded-lg border border-violet-200 dark:border-violet-800">
              <h3 className="font-semibold text-violet-900 dark:text-violet-300 mb-2">Current Status</h3>
              <p className="text-sm text-violet-700 dark:text-violet-400">
                This purchase is currently at <strong>{statusLabels[request.status]}</strong> stage.
                {request.status === 'negotiating' && ' Negotiation in progress with suppliers.'}
                {request.status === 'damage_resolution' && ` Resolution: ${request.damage_fault} fault - ${request.resolution_type || 'pending'}`}
                {request.status === 'selling_price_pending' && ' Selling price awaiting approval.'}
                {request.status === 'ready_to_receive' && request.is_price_locked && ' Price locked - ready for stock entry.'}
                {request.status === 'received' && ' Stock has been received into inventory.'}
              </p>
            </div>
          </motion.div>
        )}

        {/* Details View */}
        {activeTab === 'details' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Basic Info */}
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
              <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-violet-600" />
                Request Information
              </h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Request Number</span>
                  <span className="font-medium text-gray-900 dark:text-gray-100">{request.request_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Branch</span>
                  <span className="font-medium text-gray-900 dark:text-gray-100">{request.branch_name || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Created</span>
                  <span className="font-medium text-gray-900 dark:text-gray-100">{formatDate(request.created_at)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">PO Number</span>
                  <span className="font-medium text-gray-900 dark:text-gray-100">{request.po_number || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Payment Number</span>
                  <span className="font-medium text-gray-900 dark:text-gray-100">{request.pay_number || '-'}</span>
                </div>
              </div>
            </div>

            {/* Financial Details */}
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
              <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-emerald-600" />
                Financial Details
              </h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Total Amount</span>
                  <span className="font-medium text-gray-900 dark:text-gray-100">{moneyETB(request.total_amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Approved Budget</span>
                  <span className="font-medium text-gray-900 dark:text-gray-100">{moneyETB(request.approved_budget)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Negotiated Price</span>
                  <span className="font-medium text-gray-900 dark:text-gray-100">{moneyETB(request.negotiated_price)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Grand Total</span>
                  <span className="font-medium text-gray-900 dark:text-gray-100">{moneyETB(request.grand_total)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Advance Paid</span>
                  <span className="font-medium text-emerald-600 dark:text-emerald-400">{moneyETB(request.advance_amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Remaining Balance</span>
                  <span className="font-medium text-gray-900 dark:text-gray-100">{moneyETB(request.remaining_balance)}</span>
                </div>
              </div>
            </div>

            {/* Pricing Details */}
            {(request.retail_price || request.selling_price_status) && (
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 md:col-span-2">
                <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                  <Store className="w-5 h-5 text-amber-600" />
                  Selling Price Decision
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <p className="text-gray-500 dark:text-gray-400 text-xs">Wholesale Price</p>
                    <p className="font-semibold text-gray-900 dark:text-gray-100">{moneyETB(request.wholesale_price)}</p>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <p className="text-gray-500 dark:text-gray-400 text-xs">Retail Price</p>
                    <p className="font-semibold text-gray-900 dark:text-gray-100">{moneyETB(request.retail_price)}</p>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <p className="text-gray-500 dark:text-gray-400 text-xs">Margin</p>
                    <p className="font-semibold text-gray-900 dark:text-gray-100">{request.margin_percent}%</p>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <p className="text-gray-500 dark:text-gray-400 text-xs">Status</p>
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                      request.selling_price_status === 'approved' ? 'bg-emerald-100 text-emerald-700' :
                      request.selling_price_status === 'proposed' ? 'bg-amber-100 text-amber-700' :
                      request.selling_price_status === 'rejected' ? 'bg-red-100 text-red-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {request.selling_price_status || 'Not set'}
                    </span>
                  </div>
                </div>
                {request.is_price_locked && (
                  <div className="mt-4 p-3 bg-emerald-50 dark:bg-emerald-500/10 rounded-lg border border-emerald-200 dark:border-emerald-700">
                    <p className="text-sm text-emerald-700 dark:text-emerald-300 font-medium">
                      Price is locked - Stock entry permitted
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Inspection Summary */}
            {inspectionData && (
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 md:col-span-2">
                <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                  <PackageCheck className="w-5 h-5 text-cyan-600" />
                  Inspection Results
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                  <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
                    <p className="text-gray-500 dark:text-gray-400 text-xs">Expected</p>
                    <p className="font-semibold text-gray-900 dark:text-gray-100">{inspectionData.summary.totalExpected}</p>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
                    <p className="text-gray-500 dark:text-gray-400 text-xs">Received</p>
                    <p className="font-semibold text-gray-900 dark:text-gray-100">{inspectionData.summary.totalReceived}</p>
                  </div>
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-500/10 rounded-lg text-center">
                    <p className="text-emerald-600 dark:text-emerald-400 text-xs">Good</p>
                    <p className="font-semibold text-emerald-700 dark:text-emerald-300">{inspectionData.summary.totalGoodQuantity}</p>
                  </div>
                  <div className="p-3 bg-red-50 dark:bg-red-500/10 rounded-lg text-center">
                    <p className="text-red-600 dark:text-red-400 text-xs">Damaged</p>
                    <p className="font-semibold text-red-700 dark:text-red-300">{inspectionData.summary.totalDamaged}</p>
                  </div>
                  <div className="p-3 bg-amber-50 dark:bg-amber-500/10 rounded-lg text-center">
                    <p className="text-amber-600 dark:text-amber-400 text-xs">Missing</p>
                    <p className="font-semibold text-amber-700 dark:text-amber-300">{inspectionData.summary.totalMissing}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Chat History View */}
        {activeTab === 'chat' && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6"
          >
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-6 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-violet-600" />
              Communication History
            </h2>
            
            {messages.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">No messages yet</p>
            ) : (
              <div className="space-y-4 max-h-[500px] overflow-y-auto">
                {messages.map((msg, idx) => (
                  <div 
                    key={msg.message_id || idx}
                    className={`p-4 rounded-lg ${
                      msg.is_system_message 
                        ? 'bg-violet-50 dark:bg-violet-500/10 border border-violet-200 dark:border-violet-800' 
                        : 'bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm text-gray-900 dark:text-gray-100">
                          {msg.is_system_message ? 'System' : msg.username}
                        </span>
                        {!msg.is_system_message && (
                          <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                            msg.role === 'accountant' ? 'bg-green-100 text-green-700' :
                            msg.role === 'manager' ? 'bg-purple-100 text-purple-700' :
                            msg.role === 'procurement' ? 'bg-cyan-100 text-cyan-700' :
                            'bg-gray-100 text-gray-700'
                          }`}>
                            {msg.role}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-gray-400">{formatDate(msg.created_at)}</span>
                    </div>
                    <p className="text-sm text-gray-700 dark:text-gray-300">{msg.message}</p>
                    {msg.stage && (
                      <p className="text-[10px] text-gray-400 mt-1">Stage: {statusLabels[msg.stage] || msg.stage}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* Activity Log View */}
        {activeTab === 'activity' && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6"
          >
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-6 flex items-center gap-2">
              <History className="w-5 h-5 text-violet-600" />
              Status History
            </h2>
            
            {history.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">No history records</p>
            ) : (
              <div className="relative">
                {/* Timeline line */}
                <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200 dark:bg-gray-700" />
                
                <div className="space-y-6">
                  {history.map((item, idx) => (
                    <div key={item.id || idx} className="relative flex gap-4 pl-8">
                      {/* Timeline dot */}
                      <div className="absolute left-2 w-4 h-4 rounded-full bg-violet-500 border-2 border-white dark:border-gray-800" />
                      
                      <div className="flex-1 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {statusLabels[item.to_status] || item.to_status}
                          </span>
                          <span className="text-xs text-gray-400">{formatDate(item.created_at)}</span>
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          Changed by: <span className="font-medium">{item.changed_by_name || 'System'}</span>
                        </div>
                        {item.notes && (
                          <p className="mt-2 text-sm text-gray-600 dark:text-gray-300 italic">
                            "{item.notes}"
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  )
}