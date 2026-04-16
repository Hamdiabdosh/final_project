// Purchase Request Types
export interface PurchaseRequest {
  purchase_request_id: number;
  request_number: string;
  supplier_id: number;
  branch_id: number;
  status: PurchaseRequestStatus;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  total_amount: number;
  notes?: string;
  deny_reason?: string;
  requested_by: number;
  verified_by?: number;
  approved_by?: number;
  supplier_name?: string;
  branch_name?: string;
  requested_by_name?: string;
  verified_by_name?: string;
  approved_by_name?: string;
  items?: PurchaseRequestItem[];
  created_at: string;
  updated_at: string;
}

export type PurchaseRequestStatus = 
  | 'pending' 
  | 'verified' 
  | 'approved' 
  | 'purchasing' 
  | 'ready_to_receive' 
  | 'received' 
  | 'denied' 
  | 'cancelled';

export interface PurchaseRequestItem {
  purchase_request_item_id: number;
  purchase_request_id: number;
  product_id?: number;
  variant_id?: number;
  variant_name?: string;
  product_name: string;
  requested_quantity: number;
  unit_cost?: number;
  total_cost?: number;
  notes?: string;
}

// Stock Receipt Types
export interface StockReceipt {
  stock_receipt_id: number;
  receipt_number: string;
  purchase_request_id: number;
  branch_id: number;
  status: StockReceiptStatus;
  received_by: number;
  supplier_invoice_number?: string;
  supplier_invoice_date?: string;
  total_amount?: number;
  notes?: string;
  purchase_request_number?: string;
  supplier_name?: string;
  branch_name?: string;
  received_by_name?: string;
  items?: StockReceiptItem[];
  summary?: StockReceiptSummary;
  received_at: string;
  inspected_at?: string;
  completed_at?: string;
}

export type StockReceiptStatus = 
  | 'pending_inspection' 
  | 'inspected' 
  | 'accepted' 
  | 'partially_accepted' 
  | 'rejected';

export interface StockReceiptItem {
  stock_receipt_item_id: number;
  stock_receipt_id: number;
  purchase_request_item_id: number;
  product_id?: number;
  variant_id?: number;
  variant_name?: string;
  product_name: string;
  expected_quantity: number;
  received_quantity: number;
  damaged_quantity: number;
  missing_quantity: number;
  condition_status: 'good' | 'damaged' | 'missing' | 'partial';
  unit_cost?: number;
  total_cost?: number;
  notes?: string;
}

export interface StockReceiptSummary {
  totalExpected: number;
  totalReceived: number;
  totalDamaged: number;
  totalMissing: number;
  goodItems: number;
  damagedItems: number;
  partialItems: number;
}

// Supplier Types
export interface Supplier {
  supplier_id: number;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  status: 'active' | 'inactive';
  created_at: string;
}

// Notification Types
export interface Notification {
  notification_id: number;
  user_id: number;
  type: string;
  title: string;
  message: string;
  entity_type?: string;
  entity_id?: number;
  is_read: boolean;
  read_at?: string;
  created_at: string;
}

// Status Badge Configuration
export const statusConfig: Record<PurchaseRequestStatus, { color: string; label: string }> = {
  pending: { color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400', label: 'Pending' },
  verified: { color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400', label: 'Verified' },
  approved: { color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400', label: 'Approved' },
  purchasing: { color: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400', label: 'Purchasing' },
  ready_to_receive: { color: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400', label: 'Ready to Receive' },
  received: { color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400', label: 'Received' },
  denied: { color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400', label: 'Denied' },
  cancelled: { color: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400', label: 'Cancelled' },
};

export const receiptStatusConfig: Record<StockReceiptStatus, { color: string; label: string }> = {
  pending_inspection: { color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400', label: 'Pending Inspection' },
  inspected: { color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400', label: 'Inspected' },
  accepted: { color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400', label: 'Accepted' },
  partially_accepted: { color: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400', label: 'Partially Accepted' },
  rejected: { color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400', label: 'Rejected' },
};

export const priorityConfig = {
  low: { color: 'bg-gray-100 text-gray-600', label: 'Low' },
  normal: { color: 'bg-blue-100 text-blue-600', label: 'Normal' },
  high: { color: 'bg-orange-100 text-orange-600', label: 'High' },
  urgent: { color: 'bg-red-100 text-red-600', label: 'Urgent' },
};
