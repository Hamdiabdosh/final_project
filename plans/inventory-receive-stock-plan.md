# Inventory Receive Stock Module Implementation Plan

## Overview

This document outlines the implementation plan for the Inventory Receive Stock module with multi-level dropdowns and a complete workflow for managing stock receipts from request to inventory integration.

## Database Schema (User-Provided)

Based on the provided database design, I'll add the following new tables to support the inventory receive workflow:

### New Tables Required

#### 1. `purchase_requests` - Purchase request header table
```sql
CREATE TABLE purchase_requests (
    purchase_request_id INT PRIMARY KEY AUTO_INCREMENT,
    request_number VARCHAR(50) UNIQUE NOT NULL,
    supplier_id INT NOT NULL,
    branch_id INT NOT NULL,
    status ENUM('pending','verified','approved','purchasing','ready_to_receive','received','denied','cancelled') DEFAULT 'pending',
    priority ENUM('low','normal','high','urgent') DEFAULT 'normal',
    total_amount DECIMAL(15, 2) DEFAULT 0,
    notes TEXT,
    deny_reason TEXT,
    requested_by INT NOT NULL,
    verified_by INT NULL,
    approved_by INT NULL,
    created_at DATETIME,
    updated_at DATETIME,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id),
    FOREIGN KEY (branch_id) REFERENCES branches(branch_id),
    FOREIGN KEY (requested_by) REFERENCES users(users_id),
    FOREIGN KEY (verified_by) REFERENCES users(users_id),
    FOREIGN KEY (approved_by) REFERENCES users(users_id)
);
```

#### 2. `purchase_request_items` - Items in each purchase request
```sql
CREATE TABLE purchase_request_items (
    purchase_request_item_id INT PRIMARY KEY AUTO_INCREMENT,
    purchase_request_id INT NOT NULL,
    product_id INT,
    product_name VARCHAR(255) NOT NULL,
    requested_quantity INT NOT NULL,
    unit_cost DECIMAL(15, 2),
    total_cost DECIMAL(15, 2),
    notes TEXT,
    created_at DATETIME,
    FOREIGN KEY (purchase_request_id) REFERENCES purchase_requests(purchase_request_id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(product_id)
);
```

#### 3. `stock_receipts` - Stock receipt header table
```sql
CREATE TABLE stock_receipts (
    stock_receipt_id INT PRIMARY KEY AUTO_INCREMENT,
    receipt_number VARCHAR(50) UNIQUE NOT NULL,
    purchase_request_id INT NOT NULL,
    branch_id INT NOT NULL,
    status ENUM('pending_inspection','inspected','accepted','partially_accepted','rejected') DEFAULT 'pending_inspection',
    received_by INT NOT NULL,
    supplier_invoice_number VARCHAR(100),
    supplier_invoice_date DATE,
    total_amount DECIMAL(15, 2),
    notes TEXT,
    received_at DATETIME,
    inspected_at DATETIME,
    completed_at DATETIME,
    created_at DATETIME,
    updated_at DATETIME,
    FOREIGN KEY (purchase_request_id) REFERENCES purchase_requests(purchase_request_id),
    FOREIGN KEY (branch_id) REFERENCES branches(branch_id),
    FOREIGN KEY (received_by) REFERENCES users(users_id)
);
```

#### 4. `stock_receipt_items` - Items received with condition tracking
```sql
CREATE TABLE stock_receipt_items (
    stock_receipt_item_id INT PRIMARY KEY AUTO_INCREMENT,
    stock_receipt_id INT NOT NULL,
    purchase_request_item_id INT NOT NULL,
    product_id INT,
    product_name VARCHAR(255) NOT NULL,
    expected_quantity INT NOT NULL,
    received_quantity INT NOT NULL,
    damaged_quantity INT DEFAULT 0,
    missing_quantity INT DEFAULT 0,
    condition_status ENUM('good','damaged','missing','partial') DEFAULT 'good',
    unit_cost DECIMAL(15, 2),
    total_cost DECIMAL(15, 2),
    notes TEXT,
    created_at DATETIME,
    FOREIGN KEY (stock_receipt_id) REFERENCES stock_receipts(stock_receipt_id) ON DELETE CASCADE,
    FOREIGN KEY (purchase_request_item_id) REFERENCES purchase_request_items(purchase_request_item_id),
    FOREIGN KEY (product_id) REFERENCES products(product_id)
);
```

## Workflow State Machine

```
┌─────────────────────────────────────────────────────────────────┐
│                    PURCHASE REQUEST WORKFLOW                    │
└─────────────────────────────────────────────────────────────────┘

[INVENTORY STAFF]                          [ACCOUNTANT]                          [MANAGER]
     │                                          │                                      │
     │  1. Create Purchase Request               │                                      │
     │ ──────────────────────────────────────────▶                                      │
     │                                          │                                      │
     │                                          │  2. Verify & Add Cost                 │
     │                                          │ ─────────────────────────────────────▶
     │                                          │                                      │
     │                                          │                                      │  3. Approve
     │                                          │                                      │◀─────────────────────────────────────
     │                                          │                                      │
     │                                          │◀───────────────────────────────────────
     │                                          │                                      │  Deny (with reason)
     │                                          │                                      │
     │◀─────────────────────────────────────────│                                      │
     │       Deny Notification                  │                                      │
     │                                          │                                      │
     │                                          │  4. Purchase Complete                 │
     │                                          │     Add Invoice Details              │
     │                                          │                                      │
     │                                          │                                      │
     │  5. Ready to Receive                     │                                      │
     │◀─────────────────────────────────────────│                                      │
     │                                          │                                      │
     │  6. Receive & Inspect                    │                                      │
     │     Check for damaged items              │                                      │
     │     Verify quantities                    │                                      │
     │                                          │                                      │
     │  ┌────────────────────────────────────────┐                                      │
     │  │  7a. Accept Receipt                    │                                      │
     │  │     - Add to inventory                │                                      │
     │  │     - Update stock quantities          │                                      │
     │  │     - Create audit trail              │                                      │
     │  └────────────────────────────────────────┘                                      │
     │                                          │                                      │
     │  ┌────────────────────────────────────────┐                                      │
     │  │  7b. Deny Receipt                      │                                      │
     │  │     - Enter deny reason                │                                      │
     │  │     - Notify accountant                │                                      │
     │  │     - Back to purchasing stage         │                                      │
     │  └────────────────────────────────────────┘                                      │
     │                                          │                                      │
     ▼                                          ▼                                      ▼
```

### Request Status Flow
```
DRAFT → PENDING → VERIFIED → APPROVED → PURCHASING → READY_TO_RECEIVE → RECEIVED
                ↓              ↓
             DENIED         DENIED
                              ↑
                              │
                        REJECTED (at receive stage)
```

## User Roles (from provided schema)
- `super_admin` - Full access
- `admin` - Administrative access
- `cashier` - Sales and basic operations
- `inventory_staff` - Create requests, receive stock
- `accountant` - Verify requests, add costs, purchase completion
- (All roles above Manager level can approve)

## Frontend Architecture

### Multi-Level Menu Structure
```
📦 Inventory
├── 📊 Dashboard           → /dashboard/inventory
├── 📦 Products            → /dashboard/inventory/products
├── 📦 Receive Stock       → /dashboard/inventory/receive
│   ├── ⏳ Pending Approval    → /dashboard/inventory/receive/pending
│   │   └── Status: verified (awaiting manager approval)
│   ├── ✅ Approved           → /dashboard/inventory/receive/approved
│   │   └── Status: ready_to_receive (purchased, awaiting receipt)
│   └── 📋 Received History   → /dashboard/inventory/receive/history
│       └── Status: received (completed)
├── 📦 Suppliers          → /dashboard/inventory/suppliers
└── ⚙️ Stock Adjustments  → /dashboard/inventory/adjustments
```

### Route Structure
```
frontend/app/dashboard/inventory/
├── page.tsx                           # Main inventory dashboard
├── products/
│   └── page.tsx                      # Product management
├── suppliers/
│   └── page.tsx                      # Supplier management
├── receive/
│   ├── page.tsx                      # Receive Stock landing
│   ├── pending/
│   │   └── page.tsx                  # Pending Approval
│   ├── approved/
│   │   └── page.tsx                  # Ready to Receive
│   └── history/
│       └── page.tsx                  # Received History
└── adjustments/
    └── page.tsx                      # Stock adjustments
```

## API Endpoints Design

### Purchase Requests API
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| GET | `/api/purchase-requests` | List all requests | inventory_staff, accountant, admin |
| POST | `/api/purchase-requests` | Create new request | inventory_staff |
| GET | `/api/purchase-requests/:id` | Get request details | inventory_staff, accountant, admin |
| PUT | `/api/purchase-requests/:id` | Update request (draft) | inventory_staff |
| PUT | `/api/purchase-requests/:id/verify` | Accountant verify | accountant |
| PUT | `/api/purchase-requests/:id/approve` | Manager approve | admin, super_admin |
| PUT | `/api/purchase-requests/:id/deny` | Deny request | accountant, admin, super_admin |
| PUT | `/api/purchase-requests/:id/purchase-complete` | Mark purchased | accountant |
| PUT | `/api/purchase-requests/:id/ready-to-receive` | Ready for receipt | accountant |
| PUT | `/api/purchase-requests/:id/cancel` | Cancel request | inventory_staff, admin |

### Stock Receipts API
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| GET | `/api/stock-receipts` | List all receipts | inventory_staff, accountant, admin |
| POST | `/api/stock-receipts` | Create receipt (from request) | inventory_staff |
| GET | `/api/stock-receipts/:id` | Get receipt details | inventory_staff, accountant, admin |
| PUT | `/api/stock-receipts/:id/inspect` | Update inspection | inventory_staff |
| PUT | `/api/stock-receipts/:id/accept` | Accept receipt | inventory_staff |
| PUT | `/api/stock-receipts/:id/reject` | Reject receipt | inventory_staff |

### Notifications API
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| GET | `/api/notifications` | Get user notifications | all |
| PUT | `/api/notifications/:id/read` | Mark as read | all |
| PUT | `/api/notifications/read-all` | Mark all as read | all |

### Suppliers API
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| GET | `/api/suppliers` | List suppliers | all |
| POST | `/api/suppliers` | Create supplier | admin |
| PUT | `/api/suppliers/:id` | Update supplier | admin |
| DELETE | `/api/suppliers/:id` | Delete supplier | admin |

## Frontend Components

### 1. Purchase Request Modal
- Product selection dropdown
- Quantity input
- Notes field
- Priority selection

### 2. Receive Stock Modal
- List of expected items
- Received quantity input per item
- Damaged/missing quantity tracking
- Condition notes per item
- Stock level correction before accepting

### 3. Deny Reason Modal
- Reason textarea
- Required validation
- Submit button

### 4. Status Badge Component
```typescript
const statusConfig = {
  pending: { color: 'bg-yellow-100 text-yellow-800', label: 'Pending' },
  verified: { color: 'bg-blue-100 text-blue-800', label: 'Verified' },
  approved: { color: 'bg-green-100 text-green-800', label: 'Approved' },
  purchasing: { color: 'bg-indigo-100 text-indigo-800', label: 'Purchasing' },
  ready_to_receive: { color: 'bg-purple-100 text-purple-800', label: 'Ready to Receive' },
  received: { color: 'bg-emerald-100 text-emerald-800', label: 'Received' },
  denied: { color: 'bg-red-100 text-red-800', label: 'Denied' },
  cancelled: { color: 'bg-gray-100 text-gray-800', label: 'Cancelled' },
};
```

## Audit Trail Events

| Event | Description | Entity |
|-------|-------------|--------|
| `purchase_request.created` | New purchase request created | purchase_request |
| `purchase_request.updated` | Request details updated | purchase_request |
| `purchase_request.verified` | Accountant verified request | purchase_request |
| `purchase_request.approved` | Manager approved request | purchase_request |
| `purchase_request.denied` | Request was denied | purchase_request |
| `purchase_request.purchase_complete` | Items purchased | purchase_request |
| `purchase_request.cancelled` | Request cancelled | purchase_request |
| `stock_receipt.created` | Receipt created | stock_receipt |
| `stock_receipt.inspected` | Items inspected | stock_receipt |
| `stock_receipt.accepted` | Receipt accepted | stock_receipt |
| `stock_receipt.rejected` | Receipt rejected | stock_receipt |
| `inventory.updated` | Stock levels updated | product_stock |

## Implementation Order

### Phase 1: Backend Foundation
1. Create database migrations
2. Implement purchase requests controller
3. Implement stock receipts controller
4. Create API routes
5. Add notification system

### Phase 2: Frontend Foundation
1. Update navigation with multi-level dropdown
2. Create shared types and interfaces
3. Implement supplier management
4. Create purchase request modal

### Phase 3: Receive Workflow
1. Implement Pending Approval page
2. Implement Approved (Ready to Receive) page
3. Create Receive Stock modal
4. Add damaged goods handling
5. Implement stock level correction

### Phase 4: Completion & Audit
1. Implement Received History page
2. Add accept/deny workflow
3. Create audit trail display
4. Add notifications integration
5. Testing and polish

## Key Files to Create/Modify

### Backend
- `backend/src/db/migrations/` - New migration files
- `backend/src/controllers/purchaseRequestController.js`
- `backend/src/controllers/stockReceiptController.js`
- `backend/src/controllers/notificationController.js`
- `backend/src/controllers/supplierController.js`
- `backend/src/routes/purchaseRequests.js`
- `backend/src/routes/stockReceipts.js`
- `backend/src/routes/notifications.js`
- `backend/src/routes/suppliers.js`
- `backend/server.js` - Add new routes

### Frontend
- `frontend/app/dashboard/inventory/receive/pending/page.tsx`
- `frontend/app/dashboard/inventory/receive/approved/page.tsx`
- `frontend/app/dashboard/inventory/receive/history/page.tsx`
- `frontend/components/inventory/purchase-request-modal.tsx`
- `frontend/components/inventory/receive-stock-modal.tsx`
- `frontend/components/inventory/deny-reason-modal.tsx`
- `frontend/components/inventory/status-badge.tsx`
- `frontend/lib/types.ts` - Add interfaces
