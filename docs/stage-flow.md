# Purchase Request Stage Flow Documentation

## Overview

This document details what happens at each stage of the purchase request workflow - what information is shown, what actions can be taken, and what the frontend displays.

---

## Stage Flow Diagram

```
pending → verified → approved → negotiating → po_created → advance_paid → 
awaiting_delivery → delivered → inspected → reconciled → final_payment → 
ready_to_receive → received → closed
```

---

## Stage 1: PENDING

### Description
Initial state when inventory staff creates a purchase request.

### Frontend Display (PurchaseRequests.tsx)
- **Status Badge**: Amber "Pending" badge
- **Card Shows**: Request number, supplier, branch, items, total amount
- **Actions Available**: 
  - Verify (for accountant)
  - Approve / Deny (for manager)

### Backend Actions
- Record created in `purchase_requests` table
- Status set to `pending`
- Items added to `purchase_request_items`

### Required Fields
- supplier_id
- branch_id
- items (product, quantity, unit_cost)
- requested_by (user_id)

---

## Stage 2: VERIFIED

### Description
Accountant verifies the request is budget-compliant.

### Frontend Display
- **Status Badge**: Blue "Verified" badge
- **Additional Info**: Verified by username shown
- **Actions Available**: Approve / Deny (for manager)

### Backend Actions
- Update `purchase_requests` set `status = 'verified'`
- Set `verified_by` = user_id
- Add entry to `purchase_request_status_history`

### API Endpoint
```
PUT /api/purchase-requests/:id/verify
Body: { items: [...] }
```

---

## Stage 3: APPROVED

### Description
Manager approves the request for procurement.

### Frontend Display
- **Status Badge**: Green "Approved" badge
- **Additional Info**: Approved by username shown
- **Actions Available**: 
  - Mark As Ordered (for procurement)

### Backend Actions
- Update `purchase_requests` set `status = 'approved'`
- Set `approved_by` = user_id

### API Endpoint
```
PUT /api/purchase-requests/:id/approve
```

---

## Stage 4: NEGOTIATING

### Description
Price negotiation with supplier - optional stage.

### Frontend Display (ProcurementOrders.tsx)
- **Status Badge**: Amber "Negotiating" badge
- **Workflow Stepper**: Highlighted at Negotiating step
- **Actions Available**: 
  - Send email to supplier
  - Create PO (ends negotiation)

### Backend Actions
- Update `purchase_requests` set `status = 'negotiating'`
- Add note to `purchase_request_status_history`

### Frontend Features
- Email composer modal with supplier email
- Target price input field

---

## Stage 5: PO_CREATED

### Description
Purchase Order created and sent to supplier.

### Frontend Display
- **Status Badge**: Violet "PO Created" badge
- **Shows**: PO number, supplier details
- **Actions Available**: 
  - Record Advance Payment (for accountant)
  - Email supplier with PO

### Backend Actions
- Generate PO number (format: PO-YYYYMMDD-XXXX)
- Update `purchase_requests` set `status = 'po_created'`, `po_number = generated`
- Add entry to `purchase_request_status_history`

### New Fields Added
```javascript
{
  po_number: "PO-20260403-0001",
  po_created_at: timestamp
}
```

### API Endpoint
```
PUT /api/purchase-requests/:id/create-po
Body: { po_number?, notes? }
```

---

## Stage 6: ADVANCE_PAID

### Description
Advance payment (30-50%) made to supplier.

### Frontend Display (AccountantPayments.tsx)
- **Status Badge**: Blue "Advance Paid" badge
- **Financial Stepper**: Shows at "Advance Paid" step
- **Shows**: 
  - Advance amount paid
  - Payment reference
  - Remaining balance
  - Proforma invoice number/date

### Frontend Form Fields
```
- advance_amount: number (required)
- payment_reference: string (required)
- proforma_invoice_number: string
- proforma_invoice_date: date
```

### Backend Actions
- Update `purchase_requests`:
  - status = 'advance_paid'
  - advance_amount = amount
  - remaining_balance = grand_total - advance_amount
  - payment_reference_1 = reference
  - proforma_invoice_number = number
  - proforma_invoice_date = date

### Database Updates
```sql
UPDATE purchase_requests SET
  status = 'advance_paid',
  advance_amount = 5000.00,
  remaining_balance = 5000.00,
  payment_reference_1 = 'REF-001'
WHERE purchase_request_id = 1;
```

### API Endpoint
```
PUT /api/purchase-requests/:id/record-advance
Body: { advance_amount, payment_reference, proforma_invoice_number, proforma_invoice_date }
```

---

## Stage 7: AWAITING_DELIVERY

### Description
Supplier confirmed delivery date, waiting for products.

### Frontend Display
- **Status Badge**: Orange "Awaiting Delivery" badge
- **Shows**: 
  - Delivery date
  - Supplier message (when products will arrive)
- **Actions Available**: 
  - Mark as Delivered (for procurement/inventory)

### New Fields Added
```javascript
{
  delivery_date: "2024-04-15",
  delivery_note: "Delivery notes...",
  supplier_delivery_message: "Expected arrival: April 15, 2024"
}
```

### API Endpoint
```
PUT /api/purchase-requests/:id/set-delivery-schedule
Body: { delivery_date, delivery_note, supplier_message }
```

---

## Stage 8: DELIVERED

### Description
Products delivered by supplier, pending inspection.

### Frontend Display
- **Status Badge**: Teal "Delivered" badge
- **Shows**: 
  - Delivery date/time
  - Supplier delivery message (if any)
- **Actions Available**: 
  - Mark Delivered (with inspection notes)
  - View Supplier Message button
  - Ready To Receive (for accountant)

### Backend Actions
- Update `purchase_requests` set `status = 'delivered'`
- Add `inspection_notes` from inventory/procurement staff

### API Endpoint
```
PUT /api/purchase-requests/:id/mark-delivered
Body: { note?, inspection_notes? }
```

---

## Stage 9: INSPECTED

### Description
Inventory staff has inspected received products.

### Frontend Display (ProcurementOrders.tsx)
- **Status Badge**: Cyan "Inspected" badge
- **Shows Inspection Report**:
  - Expected quantity
  - Received quantity
  - Good quantity
  - Damaged quantity
  - Missing quantity
  - Inspected amount

### Inspection Data Structure
```javascript
{
  receipt: {
    receipt_number: "RC-20260403-0001",
    status: "inspected",
    received_by_name: "John Doe",
    summary: {
      totalExpected: 100,
      totalReceived: 95,
      totalGoodQuantity: 90,
      totalDamaged: 3,
      totalMissing: 2,
      inspectedAmount: 9000.00,
      hasDiscrepancies: true
    },
    items: [
      {
        product_name: "Product A",
        expected_quantity: 50,
        received_quantity: 48,
        damaged_quantity: 2,
        missing_quantity: 0,
        condition_status: "good"
      }
    ]
  }
}
```

### Actions Available
- View detailed inspection report
- Proceed to reconciliation (accountant)

---

## Stage 10: RECONCILED

### Description
Financial reconciliation - confirmed amounts match inspection.

### Frontend Display (AccountantPayments.tsx)
- **Status Badge**: Amber "Reconciled" badge
- **Shows**: 
  - Inspection summary
  - Confirmed amounts
  - Any discrepancies noted
- **Actions Available**: 
  - Post Final Payment

### Backend Actions
- Update `purchase_requests` set `status = 'reconciled'`
- Store inspected amounts for final payment calculation

### API Endpoint
```
PUT /api/purchase-requests/:id/reconcile
Body: { inspected_amount, notes? }
```

---

## Stage 11: FINAL_PAYMENT

### Description
Remaining balance payment made to supplier.

### Frontend Display
- **Status Badge**: Fuchsia "Final Payment" badge
- **Financial Stepper**: Shows at "Final Payment" step
- **Shows**:
  - Total amount
  - Advance already paid
  - Final payment amount
  - Final invoice number/date

### Frontend Form Fields
```
- final_invoice_number: string
- final_invoice_date: date
- payment_reference: string
- tax_type: enum (VAT, TOT, EXEMPT, NONE)
- tax_rate: number
- withholding_tax: number
- transport_cost: number
- loading_cost: number
- other_cost: number
```

### Backend Actions
- Update `purchase_requests`:
  - status = 'final_payment'
  - remaining_balance = 0
  - final_invoice_number = number
  - final_invoice_date = date
  - payment_reference_2 = reference

### API Endpoint
```
PUT /api/purchase-requests/:id/final-payment
Body: { final_invoice_number, final_invoice_date, payment_reference, 
        tax_type, tax_rate, transport_cost, loading_cost, other_cost }
```

---

## Stage 12: READY_TO_RECEIVE

### Description
Payment complete, ready for inventory to receive into stock.

### Frontend Display
- **Status Badge**: Emerald "Ready To Receive" badge
- **Financial Stepper**: Shows at "Ready to Receive" step
- **Shows**: 
  - All payment details
  - Grand total paid
- **Actions Available**: 
  - Receive Into Stock (creates stock receipt)

### Backend Actions
- Update `purchase_requests` set `status = 'ready_to_receive'`

### API Endpoint
```
PUT /api/purchase-requests/:id/ready-to-receive
Body: { supplier_invoice_number, supplier_invoice_date, items, notes }
```

---

## Stage 13: RECEIVED

### Description
Products received into inventory/stock.

### Frontend Display
- **Status Badge**: Emerald "Received" badge
- **Shows**: 
  - Stock receipt number
  - Received items list

### Backend Actions
- Create entry in `stock_receipts` table
- Create entries in `stock_receipt_items` table
- Update `purchase_requests` set `status = 'received'`

### Database Tables Affected
```sql
-- stock_receipts
INSERT INTO stock_receipts (receipt_number, purchase_request_id, branch_id, 
  status, received_by, created_at)
VALUES ('RC-20260403-0001', 1, 1, 'pending_inspection', 1, NOW());

-- stock_receipt_items
INSERT INTO stock_receipt_items (stock_receipt_id, purchase_request_item_id, 
  product_id, product_name, quantity_received, unit_cost, total_cost)
SELECT 1, purchase_request_item_id, product_id, product_name, 
  requested_quantity, unit_cost, total_cost
FROM purchase_request_items 
WHERE purchase_request_id = 1;
```

---

## Stage 14: CLOSED

### Description
Order complete, all done.

### Frontend Display
- **Status Badge**: Gray "Closed" badge

### Backend Actions
- Update `purchase_requests` set `status = 'closed'`, `closed_at = NOW()`

---

## Summary Table

| Stage | Frontend Shows | Actions Available | Backend Updates | API |
|-------|---------------|-------------------|-----------------|-----|
| pending | PR details | Verify | status=pending | - |
| verified | + verified_by | Approve/Deny | status=verified | /verify |
| approved | + approved_by | Mark Ordered | status=approved | /approve |
| negotiating | Negotiation notes | Create PO | status=negotiating | /create-po |
| po_created | PO number | Record Advance | status=po_created | /record-advance |
| advance_paid | Payment details | Set Delivery | status=advance_paid | /set-delivery-schedule |
| awaiting_delivery | Delivery date, message | Mark Delivered | status=awaiting_delivery | /mark-delivered |
| delivered | + inspection notes | Ready To Receive | status=delivered | /ready-to-receive |
| inspected | Inspection report | Reconcile | status=inspected | /reconcile |
| reconciled | Confirmed amounts | Post Final | status=reconciled | /final-payment |
| final_payment | Payment summary | Ready To Receive | status=final_payment | - |
| ready_to_receive | Payment complete | Receive Into Stock | status=ready_to_receive | POST /stock-receipts |
| received | Stock receipt | Close | status=received | - |
| closed | Closed | - | status=closed | /close |