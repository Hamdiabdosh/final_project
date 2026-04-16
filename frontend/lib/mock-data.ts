// Mock data for inventory receive pages

// Purchase Requests - with different statuses for role testing
export const mockPurchaseRequests = [
  // Pending - for Accountant to verify
  {
    purchase_request_id: 1,
    request_number: "PR-2024-001",
    supplier_name: "Tech Supplies Inc",
    branch_name: "Main Warehouse",
    status: "pending",
    priority: "high",
    total_amount: 2450.00,
    requested_by_name: "John Smith",
    verified_by_name: null,
    approved_by_name: null,
    notes: "Urgent restocking needed",
    items: [
      { product_name: "Wireless Mouse", requested_quantity: 50, unit_cost: 25.00, total_cost: 1250.00 },
      { product_name: "USB-C Cable", requested_quantity: 100, unit_cost: 12.00, total_cost: 1200.00 },
    ],
    created_at: "2024-01-14T10:30:00Z",
    updated_at: "2024-01-14T10:30:00Z",
  },
  {
    purchase_request_id: 2,
    request_number: "PR-2024-002",
    supplier_name: "Office Depot",
    branch_name: "Downtown Branch",
    status: "pending",
    priority: "medium",
    total_amount: 890.50,
    requested_by_name: "Jane Doe",
    verified_by_name: null,
    approved_by_name: null,
    notes: "",
    items: [
      { product_name: "A4 Paper (Box)", requested_quantity: 20, unit_cost: 35.00, total_cost: 700.00 },
      { product_name: "Pens (Pack)", requested_quantity: 10, unit_cost: 19.05, total_cost: 190.50 },
    ],
    created_at: "2024-01-13T14:15:00Z",
    updated_at: "2024-01-13T14:15:00Z",
  },
  {
    purchase_request_id: 3,
    request_number: "PR-2024-003",
    supplier_name: "Industrial Co",
    branch_name: "Main Warehouse",
    status: "pending",
    priority: "urgent",
    total_amount: 3200.00,
    requested_by_name: "Mike Johnson",
    verified_by_name: null,
    approved_by_name: null,
    notes: "Critical stock levels - safety equipment",
    items: [
      { product_name: "Safety Gloves (Box)", requested_quantity: 30, unit_cost: 45.00, total_cost: 1350.00 },
      { product_name: "Hard Hats", requested_quantity: 20, unit_cost: 55.00, total_cost: 1100.00 },
      { product_name: "Safety Goggles", requested_quantity: 50, unit_cost: 15.00, total_cost: 750.00 },
    ],
    created_at: "2024-01-12T09:00:00Z",
    updated_at: "2024-01-12T09:00:00Z",
  },
  // Pending Manager Approval - for Manager to approve/reject (verified by accountant with budget)
  {
    purchase_request_id: 4,
    request_number: "PR-2024-004",
    supplier_name: "Tech Supplies Inc",
    branch_name: "Main Warehouse",
    status: "pending_manager_approval",
    priority: "high",
    total_amount: 5000.00,
    requested_by_name: "Sarah Johnson",
    verified_by_name: "Accountant User",
    approved_by_name: null,
    notes: "Computer equipment order",
    accountant_notes: "Budget approved up to ETB 5500",
    budget_max_price: 5500,
    budget_delivery_days: 14,
    budget_payment_terms: "30% advance",
    items: [
      { product_name: "Laptop Stand", requested_quantity: 20, unit_cost: 150.00, total_cost: 3000.00 },
      { product_name: "USB Hub", requested_quantity: 30, unit_cost: 45.00, total_cost: 1350.00 },
    ],
    created_at: "2024-01-11T08:00:00Z",
    updated_at: "2024-01-12T11:00:00Z",
  },
  {
    purchase_request_id: 5,
    request_number: "PR-2024-005",
    supplier_name: "Office Depot",
    branch_name: "Downtown Branch",
    status: "pending_manager_approval",
    priority: "normal",
    total_amount: 1500.00,
    requested_by_name: "Tom Wilson",
    verified_by_name: "Accountant User",
    approved_by_name: null,
    notes: "Office supplies restock",
    accountant_notes: "Within budget",
    budget_max_price: 1600,
    budget_delivery_days: 7,
    budget_payment_terms: "Net 30",
    items: [
      { product_name: "Stapler", requested_quantity: 10, unit_cost: 45.00, total_cost: 450.00 },
      { product_name: "File Folders", requested_quantity: 50, unit_cost: 12.00, total_cost: 600.00 },
    ],
    created_at: "2024-01-10T10:00:00Z",
    updated_at: "2024-01-11T14:00:00Z",
  },
  // Already verified - for reference
  {
    purchase_request_id: 6,
    request_number: "PR-2024-006",
    supplier_name: "Industrial Co",
    branch_name: "Main Warehouse",
    status: "verified",
    priority: "urgent",
    total_amount: 3200.00,
    requested_by_name: "Mike Johnson",
    verified_by_name: "Sarah Wilson",
    approved_by_name: null,
    notes: "Critical stock levels - safety equipment",
    items: [
      { product_name: "Safety Gloves (Box)", requested_quantity: 30, unit_cost: 45.00, total_cost: 1350.00 },
      { product_name: "Hard Hats", requested_quantity: 20, unit_cost: 55.00, total_cost: 1100.00 },
    ],
    created_at: "2024-01-09T09:00:00Z",
    updated_at: "2024-01-10T11:30:00Z",
  },
]

// Approved/Ready to Receive Requests
export const mockApprovedRequests = [
  {
    purchase_request_id: 4,
    request_number: "PR-2024-004",
    supplier_name: "Tech Supplies Inc",
    branch_name: "Main Warehouse",
    status: "approved",
    priority: "high",
    total_amount: 2450.00,
    requested_by_name: "John Smith",
    supplier_invoice_number: "INV-2024-001",
    supplier_invoice_date: "2024-01-15",
    notes: "Invoice attached - awaiting delivery",
    items: [
      { product_name: "Wireless Mouse", requested_quantity: 50, unit_cost: 25.00, total_cost: 1250.00 },
      { product_name: "USB-C Cable", requested_quantity: 100, unit_cost: 12.00, total_cost: 1200.00 },
    ],
    created_at: "2024-01-14T10:30:00Z",
    approved_at: "2024-01-15T09:00:00Z",
  },
  {
    purchase_request_id: 5,
    request_number: "PR-2024-005",
    supplier_name: "Office Depot",
    branch_name: "Downtown Branch",
    status: "ready_to_receive",
    priority: "medium",
    total_amount: 890.50,
    requested_by_name: "Jane Doe",
    supplier_invoice_number: "INV-2024-002",
    supplier_invoice_date: "2024-01-14",
    notes: "",
    items: [
      { product_name: "A4 Paper (Box)", requested_quantity: 20, unit_cost: 35.00, total_cost: 700.00 },
      { product_name: "Pens (Pack)", requested_quantity: 10, unit_cost: 19.05, total_cost: 190.50 },
    ],
    created_at: "2024-01-13T14:15:00Z",
    approved_at: "2024-01-14T10:00:00Z",
  },
  {
    purchase_request_id: 6,
    request_number: "PR-2024-006",
    supplier_name: "Industrial Co",
    branch_name: "Main Warehouse",
    status: "approved",
    priority: "urgent",
    total_amount: 3200.00,
    requested_by_name: "Mike Johnson",
    supplier_invoice_number: null,
    supplier_invoice_date: null,
    notes: "Invoice not yet received",
    items: [
      { product_name: "Safety Gloves (Box)", requested_quantity: 30, unit_cost: 45.00, total_cost: 1350.00 },
      { product_name: "Hard Hats", requested_quantity: 20, unit_cost: 55.00, total_cost: 1100.00 },
      { product_name: "Safety Goggles", requested_quantity: 50, unit_cost: 15.00, total_cost: 750.00 },
    ],
    created_at: "2024-01-12T09:00:00Z",
    approved_at: "2024-01-13T14:30:00Z",
  },
]

// Stock Receipts (History)
export const mockStockReceipts = [
  {
    stock_receipt_id: 1,
    receipt_number: "SR-2024-001",
    purchase_request_id: 4,
    request_number: "PR-2024-004",
    supplier_name: "Tech Supplies Inc",
    branch_name: "Main Warehouse",
    status: "completed",
    received_by: "John Smith",
    total_items_received: 150,
    total_value: 2450.00,
    damaged_items: 2,
    missing_items: 0,
    notes: "All items received in good condition",
    created_at: "2024-01-16T10:00:00Z",
    completed_at: "2024-01-16T11:30:00Z",
  },
  {
    stock_receipt_id: 2,
    receipt_number: "SR-2024-002",
    purchase_request_id: 5,
    request_number: "PR-2024-005",
    supplier_name: "Office Depot",
    branch_name: "Downtown Branch",
    status: "completed",
    received_by: "Jane Doe",
    total_items_received: 30,
    total_value: 890.50,
    damaged_items: 0,
    missing_items: 0,
    notes: "Complete delivery",
    created_at: "2024-01-15T09:00:00Z",
    completed_at: "2024-01-15T10:15:00Z",
  },
]

// Products for autocomplete
export const mockProducts = [
  { id: 1, sku: "WM-001", name: "Wireless Mouse", category: "Electronics", costPrice: 25.00, retailPrice: 49.99 },
  { id: 2, sku: "USB-002", name: "USB-C Cable", category: "Accessories", costPrice: 12.00, retailPrice: 24.99 },
  { id: 3, sku: "KB-001", name: "Mechanical Keyboard", category: "Electronics", costPrice: 79.99, retailPrice: 149.99 },
  { id: 4, sku: "PAP-001", name: "A4 Paper (Box)", category: "Office Supplies", costPrice: 35.00, retailPrice: 59.99 },
  { id: 5, sku: "PEN-001", name: "Pens (Pack)", category: "Office Supplies", costPrice: 19.05, retailPrice: 34.99 },
  { id: 6, sku: "GLV-001", name: "Safety Gloves (Box)", category: "Safety", costPrice: 45.00, retailPrice: 79.99 },
  { id: 7, sku: "HAT-001", name: "Hard Hats", category: "Safety", costPrice: 55.00, retailPrice: 99.99 },
  { id: 8, sku: "GOG-001", name: "Safety Goggles", category: "Safety", costPrice: 15.00, retailPrice: 29.99 },
  { id: 9, sku: "MON-001", name: "Monitor Stand", category: "Furniture", costPrice: 42.00, retailPrice: 79.99 },
  { id: 10, sku: "CHA-001", name: "Ergonomic Chair", category: "Furniture", costPrice: 189.00, retailPrice: 349.99 },
]

// Categories
export const mockCategories = [
  "Electronics",
  "Accessories",
  "Office Supplies",
  "Safety",
  "Hardware",
  "Furniture",
  "Software",
]

// Suppliers
export const mockSuppliers = [
  { id: 1, name: "Tech Supplies Inc", contact: "sales@techsupplies.com", phone: "+1-555-0100" },
  { id: 2, name: "Office Depot", contact: "orders@officedepot.com", phone: "+1-555-0200" },
  { id: 3, name: "Industrial Co", contact: "sales@industrialco.com", phone: "+1-555-0300" },
]

// Bulk paste template
export const bulkPasteTemplate = `SKU	Product Name	Quantity	Unit Price	Category
WM-001	Wireless Mouse	50	25.00	Electronics
USB-002	USB-C Cable	100	12.00	Accessories
KB-001	Mechanical Keyboard	25	79.99	Electronics
PAP-001	A4 Paper (Box)	20	35.00	Office Supplies
PEN-001	Pens (Pack)	10	19.05	Office Supplies`

// Sample data for Excel paste
export const sampleExcelData = `WM-001	Wireless Mouse	50	25.00	Electronics
USB-002	USB-C Cable	100	12.00	Accessories
KB-001	Mechanical Keyboard	25	79.99	Electronics
PAP-001	A4 Paper (Box)	20	35.00	Office Supplies
PEN-001	Pens (Pack)	10	19.05	Office Supplies`

// Sample CSV data
export const sampleCSVData = `SKU,Product Name,Quantity,Unit Price,Category
WM-001,Wireless Mouse,50,25.00,Electronics
USB-002,USB-C Cable,100,12.00,Accessories
KB-001,Mechanical Keyboard,25,79.99,Electronics
PAP-001,A4 Paper (Box),20,35.00,Office Supplies
PEN-001,Pens (Pack),10,19.05,Office Supplies`
