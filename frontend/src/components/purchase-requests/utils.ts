export type PurchaseRequestStatus =
  | 'pending'
  | 'pending_manager_approval'
  | 'verified'
  | 'approved'
  | 'negotiating'
  | 'po_created'
  | 'advance_paid'
  | 'awaiting_delivery'
  | 'delivered'
  | 'inspected'
  | 'damage_resolution'
  | 'reconciled'
  | 'final_payment'
  | 'purchasing'
  | 'selling_price_pending'
  | 'ready_to_receive'
  | 'received'
  | 'closed'
  | 'denied'
  | 'cancelled'
  | 'rejected'
  | 'completed'

export type Priority = 'low' | 'normal' | 'high' | 'urgent'

export interface PurchaseRequestItem {
  purchase_request_item_id?: number
  product_id?: number | null
  variant_id?: number | null
  notes?: string
  product_name: string
  variant_name?: string
  variant_sku?: string | null
  variant_barcode?: string | null
  variant_attributes_label?: string | null
  variant_attributes?: Array<{
    attribute_id?: number
    attribute_name?: string | null
    attribute_value?: string | null
    custom_value?: string | null
  }>
  category_name?: string | null
  product_supplier_name?: string | null
  product_sales_type?: string | null
  product_status?: string | null
  product_description?: string | null
  requested_quantity: number
  unit_cost: number
  total_cost: number
}

export interface PurchaseRequest {
  purchase_request_id: number
  request_number: string
  supplier_name: string
  supplier_tax_type?: string | null
  branch_name: string
  branch_id?: number
  status: PurchaseRequestStatus
  priority: Priority
  total_amount: number
  tax_type?: string | null
  tax_amount?: number | null
  grand_total?: number | null
  requested_by_name: string
  verified_by_name: string | null
  approved_by_name: string | null
  denied_by_name?: string | null
  denied_reason?: string | null
  verified_at?: string | null
  approved_at?: string | null
  notes: string
  items: PurchaseRequestItem[]
  created_at: string
  updated_at: string
  delivery_date?: string | null
  delivery_note?: string | null
  supplier_delivery_message?: string | null
  inspection_notes?: string | null
  accountant_notes?: string | null
  budget_max_price?: number | null
  budget_delivery_days?: number | null
  budget_payment_terms?: string | null
  budget_approved?: boolean | null
  budget_set_by?: string | null
  manager_notes?: string | null
  manager_reviewed_at?: string | null
}

export interface StatusHistoryEntry {
  history_id: number
  from_status: string | null
  to_status: string
  note: string | null
  changed_at: string
  changed_by_name?: string | null
}

export interface AuditLogEntry {
  audit_log_id: number
  action: string
  previous_value?: string | null
  new_value?: string | null
  created_at: string
  performed_by_name?: string | null
}

export interface PurchaseRequestStats {
  total: number
  pending: number
  pendingManagerApproval: number
  verified: number
  approved: number
  totalValue: number
  pendingValue: number
}

export type StatusColor = { bg: string; text: string; border: string }
export type PriorityColor = { bg: string; text: string }

export const statusColors: Record<PurchaseRequestStatus, StatusColor> = {
  pending: { bg: 'bg-amber-500/20', text: 'text-amber-400', border: 'border-amber-500/30' },
  pending_manager_approval: { bg: 'bg-violet-500/20', text: 'text-violet-400', border: 'border-violet-500/30' },
  verified: { bg: 'bg-blue-500/20', text: 'text-blue-400', border: 'border-blue-500/30' },
  approved: { bg: 'bg-emerald-500/20', text: 'text-emerald-400', border: 'border-emerald-500/30' },
  negotiating: { bg: 'bg-sky-500/20', text: 'text-sky-400', border: 'border-sky-500/30' },
  po_created: { bg: 'bg-blue-500/20', text: 'text-blue-400', border: 'border-blue-500/30' },
  advance_paid: { bg: 'bg-teal-500/20', text: 'text-teal-400', border: 'border-teal-500/30' },
  awaiting_delivery: { bg: 'bg-violet-500/20', text: 'text-violet-400', border: 'border-violet-500/30' },
  delivered: { bg: 'bg-indigo-500/20', text: 'text-indigo-400', border: 'border-indigo-500/30' },
  inspected: { bg: 'bg-cyan-500/20', text: 'text-cyan-400', border: 'border-cyan-500/30' },
  reconciled: { bg: 'bg-lime-500/20', text: 'text-lime-400', border: 'border-lime-500/30' },
  final_payment: { bg: 'bg-fuchsia-500/20', text: 'text-fuchsia-400', border: 'border-fuchsia-500/30' },
  purchasing: { bg: 'bg-cyan-500/20', text: 'text-cyan-400', border: 'border-cyan-500/30' },
  ready_to_receive: { bg: 'bg-indigo-500/20', text: 'text-indigo-400', border: 'border-indigo-500/30' },
  received: { bg: 'bg-green-500/20', text: 'text-green-400', border: 'border-green-500/30' },
  closed: { bg: 'bg-emerald-500/20', text: 'text-emerald-300', border: 'border-emerald-500/30' },
  denied: { bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/30' },
  cancelled: { bg: 'bg-slate-500/20', text: 'text-slate-400', border: 'border-slate-500/30' },
  rejected: { bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/30' },
  completed: { bg: 'bg-slate-500/20', text: 'text-slate-400', border: 'border-slate-500/30' }
}

export const priorityColors: Record<Priority, PriorityColor> = {
  low: { bg: 'bg-slate-500/20', text: 'text-slate-400' },
  normal: { bg: 'bg-blue-500/20', text: 'text-blue-400' },
  high: { bg: 'bg-orange-500/20', text: 'text-orange-400' },
  urgent: { bg: 'bg-red-500/20', text: 'text-red-400' }
}

export const fallbackStatusColors: StatusColor = { bg: 'bg-slate-500/20', text: 'text-slate-400', border: 'border-slate-500/30' }
export const fallbackPriorityColors: PriorityColor = { bg: 'bg-slate-500/20', text: 'text-slate-400' }

export const getStatusColors = (status: string): StatusColor => {
  return statusColors[status as PurchaseRequestStatus] || fallbackStatusColors
}

export const getPriorityColors = (priority: string): PriorityColor => {
  return priorityColors[priority as Priority] || fallbackPriorityColors
}

export const statusLabels: Record<PurchaseRequestStatus, string> = {
  pending: 'Pending',
  pending_manager_approval: 'Waiting Manager Approval',
  verified: 'Verified',
  approved: 'Approved',
  negotiating: 'Negotiating',
  po_created: 'PO Created',
  advance_paid: 'Advance Paid',
  awaiting_delivery: 'Awaiting Delivery',
  delivered: 'Delivered',
  inspected: 'Inspected',
  reconciled: 'Reconciled',
  final_payment: 'Final Payment',
  purchasing: 'Purchasing',
  ready_to_receive: 'Ready To Receive',
  received: 'Received',
  closed: 'Closed',
  denied: 'Denied',
  cancelled: 'Cancelled',
  rejected: 'Rejected',
  completed: 'Completed'
}

export const formatMoney = (amount: number | null | undefined): string => {
  const safeAmount = Number(amount || 0)
  return `$${safeAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

export const formatDateTime = (dateString: string): string => {
  return new Date(dateString).toLocaleString()
}

export const readItemVariantLabel = (item: PurchaseRequestItem): string => {
  if (item.variant_attributes_label) return item.variant_attributes_label
  if (item.variant_name) return item.variant_name
  if (item.variant_sku) return item.variant_sku
  return 'Simple'
}

export const calculateStats = (requests: PurchaseRequest[]): PurchaseRequestStats => {
  const total = requests.length
  const pending = requests.filter(pr => pr.status === 'pending').length
  const pendingManagerApproval = requests.filter(pr => pr.status === 'pending_manager_approval').length
  const verified = requests.filter(pr => pr.status === 'verified').length
  const approved = requests.filter(pr => pr.status === 'approved').length
  const totalValue = requests.reduce((sum, pr) => sum + pr.total_amount, 0)
  const pendingValue = requests.filter(pr => 
    pr.status === 'pending' || pr.status === 'pending_manager_approval' || pr.status === 'verified'
  ).reduce((sum, pr) => sum + pr.total_amount, 0)

  return { total, pending, pendingManagerApproval, verified, approved, totalValue, pendingValue }
}

// Role-based filtering for purchase requests
export const filterRequests = (
  requests: PurchaseRequest[],
  searchTerm: string,
  selectedStatus: string,
  startDate: string,
  endDate: string,
  isAccountant: boolean,
  isManager: boolean
): PurchaseRequest[] => {
  let filtered = requests.filter(pr => {
    const matchesSearch = 
      pr.request_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pr.supplier_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pr.branch_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pr.requested_by_name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = selectedStatus === "all" || pr.status === selectedStatus
    
    const requestDate = new Date(pr.created_at)
    const matchesDate = (!startDate || requestDate >= new Date(startDate)) && 
                       (!endDate || requestDate <= new Date(endDate))
    
    // Show all requests regardless of role - role-based filtering can be added later if needed
    const matchesRole = true
    
    return matchesSearch && matchesStatus && matchesDate && matchesRole
  })

  filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  return filtered
}
