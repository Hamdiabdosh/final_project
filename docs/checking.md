# ProcurementOrders & AccountantPayments Pages Documentation

## Overview

These two pages handle the procurement workflow after a purchase request is approved. They provide different views for different roles:
- **ProcurementOrders** - For procurement staff to manage supplier communication and delivery
- **AccountantPayments** - For accountants to handle payment processing

---

## ProcurementOrders Page

### Purpose
Manages the flow from approved purchase request through to delivery and inspection.

### Frontend Flow

```
Workflow Stages:
approved → negotiating → po_created → advance_paid → awaiting_delivery → delivered → inspected → reconciled
```

### Stage Details

| Stage | Description | Who Sees It | Actions Available |
|-------|-------------|-------------|-------------------|
| `approved` | PR approved by manager | Procurement | Create PO, Start Negotiation |
| `negotiating` | Price negotiation with supplier | Procurement | Create PO, Send to Supplier |
| `po_created` | PO sent to supplier | Procurement | Record Advance Payment |
| `advance_paid` | Advance payment made | Procurement | Set Delivery Schedule |
| `awaiting_delivery` | Waiting for delivery | Procurement | Mark as Delivered |
| `delivered` | Products received | Procurement | View supplier message, inspection notes |
| `inspected` | Inventory staff inspected | Procurement | View inspection report |
| `reconciled` | Financial reconciliation done | Procurement | Finalize order |

### Frontend Features

1. **Order Cards** - Shows request number, supplier, branch, status, total
2. **Workflow Stepper** - Visual progress through stages
3. **Supplier Email** - Send emails to suppliers with PO details
4. **Inspection Data** - View inspection report from inventory staff
5. **Payment Evidence** - View uploaded payment proof images
6. **Items Table** - Shows products, quantities, prices

### Key UI Components

```tsx
// Status badges
statusColors: {
  approved: "bg-blue-100 text-blue-700",
  negotiating: "bg-amber-100 text-amber-700",
  po_created: "bg-violet-100 text-violet-700",
  advance_paid: "bg-emerald-100 text-emerald-700",
  awaiting_delivery: "bg-orange-100 text-orange-700",
  delivered: "bg-teal-100 text-teal-700",
  inspected: "bg-cyan-100 text-cyan-700",
  reconciled: "bg-emerald-100 text-emerald-700",
}
```

### Backend API Endpoints

```
GET    /api/purchase-requests              - List all PRs
GET    /api/purchase-requests/:id          - Get PR details
PUT    /api/purchase-requests/:id/verify   - Verify PR
PUT    /api/purchase-requests/:id/approve - Approve PR
PUT    /api/purchase-requests/:id/deny    - Deny PR
PUT    /api/purchase-requests/:id/create-po - Create PO
PUT    /api/purchase-requests/:id/record-advance - Record advance payment
PUT    /api/purchase-requests/:id/set-delivery-schedule - Set delivery schedule
PUT    /api/purchase-requests/:id/mark-delivered - Mark as delivered
PUT    /api/purchase-requests/:id/reconcile - Reconcile request
PUT    /api/purchase-requests/:id/final-payment - Post final payment
PUT    /api/purchase-requests/:id/purchase-complete - Mark purchasing complete
PUT    /api/purchase-requests/:id/ready-to-receive - Mark ready to receive
```

---

## AccountantPayments Page

### Purpose
Manages payment processing for purchase orders - advance payment, final payment, and reconciliation.

### Frontend Flow

```
Financial Stages:
po_created → advance_paid → reconciled → final_payment → ready_to_receive
```

### Stage Details

| Stage | Description | Who Sees It | Actions Available |
|-------|-------------|-------------|-------------------|
| `po_created` | PO created, awaiting payment | Accountant | Record Advance Payment |
| `advance_paid` | Advance payment recorded | Accountant | Proceed to reconciliation |
| `reconciled` | Inspection verified, amount confirmed | Accountant | Post Final Payment |
| `final_payment` | Full payment made | Accountant | Mark Ready to Receive |
| `ready_to_receive` | Payment complete, ready for inventory | Accountant | View only |

### Frontend Features

1. **Payment Form** - Enter payment reference, invoice details
2. **Amount Calculator** - Shows remaining balance after payment
3. **Payment Evidence Upload** - Upload images of payment proof
4. **Inspection Summary** - Shows inspected quantities and amounts
5. **Tax & Cost Breakdown** - Shows tax, transport, loading, other costs

### Key UI Components

```tsx
// Financial workflow steps
financeSteps: [
  { key: "po_created", label: "PO Created", icon: FileText },
  { key: "advance_paid", label: "Advance Paid", icon: Wallet },
  { key: "reconciled", label: "Reconciled", icon: Check },
  { key: "final_payment", label: "Final Payment", icon: CreditCard },
  { key: "ready_to_receive", label: "Ready to Receive", icon: PackageCheck },
]
```

### Backend API Endpoints

```
POST   /api/purchase-requests/:id/payment-evidence  - Upload payment evidence
PUT    /api/purchase-requests/:id/record-advance    - Record advance payment
PUT    /api/purchase-requests/:id/reconcile         - Reconcile request
PUT    /api/purchase-requests/:id/final-payment     - Post final payment
```

---

## Database Tables

### purchase_requests

| Column | Type | Description |
|--------|------|-------------|
| purchase_request_id | INT | Primary key |
| request_number | VARCHAR(50) | Unique request number |
| supplier_id | INT | Foreign key to suppliers |
| branch_id | INT | Foreign key to branches |
| status | ENUM | Current workflow status |
| priority | ENUM | low, normal, high, urgent |
| total_amount | DECIMAL(15,2) | Sum of items |
| tax_type | ENUM | VAT, TOT, EXEMPT, NONE |
| tax_amount | DECIMAL(15,2) | Calculated tax |
| grand_total | DECIMAL(15,2) | Total with all costs |
| advance_amount | DECIMAL(15,2) | Advance paid |
| remaining_balance | DECIMAL(15,2) | Balance to pay |
| po_number | VARCHAR(60) | Purchase Order number |
| pay_number | VARCHAR(60) | Payment reference |
| grn_number | VARCHAR(60) | Goods Received Note |
| payment_reference_1 | VARCHAR(100) | Advance payment ref |
| payment_reference_2 | VARCHAR(100) | Final payment ref |
| proforma_invoice_number | VARCHAR(100) | Proforma invoice |
| proforma_invoice_date | DATE | Proforma date |
| final_invoice_number | VARCHAR(100) | Final invoice |
| final_invoice_date | DATE | Final invoice date |
| delivery_date | DATETIME | Expected delivery |
| delivery_note | TEXT | Delivery notes |
| supplier_delivery_message | TEXT | Supplier's delivery message |
| inspection_notes | TEXT | Inventory staff inspection notes |
| transport_cost | DECIMAL(15,2) | Shipping cost |
| loading_cost | DECIMAL(15,2) | Loading cost |
| other_cost | DECIMAL(15,2) | Miscellaneous costs |
| withholding_tax | DECIMAL(15,2) | Withholding tax |
| requested_by | INT | User who created |
| verified_by | INT | User who verified |
| approved_by | INT | User who approved |
| created_at | DATETIME | Creation timestamp |
| updated_at | DATETIME | Last update |

### purchase_request_items

| Column | Type | Description |
|--------|------|-------------|
| purchase_request_item_id | INT | Primary key |
| purchase_request_id | INT | Foreign key |
| product_id | INT | Foreign key to products |
| variant_id | INT | Product variant (nullable) |
| product_name | VARCHAR(255) | Product name |
| requested_quantity | INT | Quantity requested |
| unit_cost | DECIMAL(15,2) | Unit price |
| total_cost | DECIMAL(15,2) | Total (qty × unit) |
| notes | TEXT | Item notes |
| created_at | DATETIME | Creation timestamp |

### purchase_request_status_history

| Column | Type | Description |
|--------|------|-------------|
| history_id | INT UNSIGNED | Primary key |
| purchase_request_id | INT UNSIGNED | Foreign key |
| from_status | VARCHAR(50) | Previous status |
| to_status | VARCHAR(50) | New status |
| changed_by | INT UNSIGNED | User who changed |
| note | TEXT | Change note |
| changed_at | TIMESTAMP | When changed |

### stock_receipts

| Column | Type | Description |
|--------|------|-------------|
| stock_receipt_id | INT | Primary key |
| receipt_number | VARCHAR(50) | Unique receipt number |
| purchase_request_id | INT | Link to PR |
| supplier_id | INT | Foreign key to suppliers |
| branch_id | INT | Foreign key to branches |
| status | ENUM | pending_inspection, inspected, accepted, partially_accepted, rejected |
| total_amount | DECIMAL(15,2) | Receipt total |
| tax_type | ENUM | VAT, TOT, NONE |
| tax_amount | DECIMAL(15,2) | Tax amount |
| grand_total | DECIMAL(15,2) | Grand total |
| notes | TEXT | Receipt notes |
| received_by | INT | User who received |
| inspected_at | TIMESTAMP | Inspection timestamp |
| completed_at | TIMESTAMP | Completion timestamp |
| created_at | DATETIME | Creation timestamp |
| updated_at | DATETIME | Last update |
| received_at | TIMESTAMP | When received |

### stock_receipt_items

| Column | Type | Description |
|--------|------|-------------|
| stock_receipt_item_id | INT | Primary key |
| stock_receipt_id | INT | Foreign key |
| purchase_request_item_id | INT | Link to PR item |
| product_id | INT | Foreign key to products |
| variant_id | INT | Product variant |
| product_name | VARCHAR(255) | Product name |
| quantity_received | INT UNSIGNED | Quantity received |
| unit_cost | DECIMAL(15,2) | Unit cost |
| total_cost | DECIMAL(15,2) | Total cost |
| condition_status | VARCHAR(50) | good, damaged |
| expected_quantity | INT | Expected qty |
| received_quantity | INT | Actually received |
| damaged_quantity | INT | Damaged count |
| missing_quantity | INT | Missing count |
| expiry_date | DATE | Expiry date |
| batch_number | VARCHAR(100) | Batch number |
| notes | TEXT | Item notes |
| created_at | DATETIME | Creation timestamp |

---

## Workflow Summary

### Purchase Request Flow

```
1. Inventory creates PR → pending
2. Accountant verifies → verified
3. Manager approves → approved
4. Procurement creates PO → po_created
5. Procurement sends to supplier
6. Accountant records advance → advance_paid
7. Procurement sets delivery schedule → awaiting_delivery
8. Products delivered → delivered
9. Inventory inspects → inspected
10. Accountant reconciles → reconciled
11. Accountant posts final payment → final_payment
12. Ready for receipt → ready_to_receive
13. Inventory receives into stock → received
14. Complete → closed
```

### Payment Flow

```
PO Created → Record Advance (30-50%) → Advance Paid
                              ↓
                     Set Delivery Schedule
                              ↓
                     Awaiting Delivery
                              ↓
                        Mark Delivered
                              ↓
                   Inspection by Inventory
                              ↓
                        Reconciled
                              ↓
                    Post Final Payment
                              ↓
                      Final Payment
                              ↓
                    Ready to Receive
                              ↓
                   Receive Into Stock
```

---

## Roles & Permissions

| Role | ProcurementOrders | AccountantPayments |
|------|-------------------|-------------------|
| admin | Full access | Full access |
| manager | Full access | Full access |
| procurement | Create PO, email supplier, set delivery | View only |
| accountant | View only | Record payments, reconcile |
| inventory_staff | View only | View only |

---

## Status Enum Values

```
purchase_requests.status:
- pending, verified, approved, negotiating, po_created
- advance_paid, awaiting_delivery, delivered, inspected
- reconciled, final_payment, purchasing, ready_to_receive
- received, closed, denied, cancelled

stock_receipts.status:
- pending_inspection, inspected, accepted, partially_accepted, rejected
```