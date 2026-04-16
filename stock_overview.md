# Stock Overview (Inventory) Page Documentation

This document provides comprehensive documentation about the Stock Overview (Inventory) page in BizHub, including UI components, forms, modals, database tables, and how everything works.

---

## Table of Contents

1. [Page Overview](#page-overview)
2. [UI Components & Layout](#ui-components--layout)
3. [Database Tables](#database-tables)
4. [How It Works](#how-it-works)
5. [Forms & Modals](#forms--modals)
6. [Data Structures](#data-structures)

---

## Page Overview

**Location:** [`Inventory.tsx`](frontend/src/pages/dashboard/Inventory.tsx)

**Route:** `/dashboard/inventory`

**Parent Component:** The inventory page serves as the main hub for all inventory-related functionality. It uses components from [`modern-inventory.tsx`](frontend/components/modern-inventory.tsx) which includes:
- InventoryGrid
- StockDetailModal
- SmartPurchaseRequestForm
- LowStockBanner

**Purpose:** Track stock levels, manage products, view inventory by branch, create purchase requests, and identify low-stock items.

---

## UI Components & Layout

### 1. Header Section

```
┌─────────────────────────────────────────────────────────────┐
│  Inventory Management                                        │
│  Track stock levels, manage products, and create purchase   │
│  requests                                                   │
│                                                              │
│  [+ Create Purchase Request]                                │
└─────────────────────────────────────────────────────────────┘
```

**Elements:**
- **Title:** "Inventory Management"
- **Subtitle:** "Track stock levels, manage products, and create purchase requests"
- **Primary Action Button:** "Create Purchase Request" (with Plus icon)

---

### 2. Low Stock Banner

**Purpose:** Alert users about items that need restocking

```
┌─────────────────────────────────────────────────────────────┐
│  ⚠️ Low Stock Warning                                      │
│  5 items need attention                                    │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ ● Electronics   Product A    5/10  [=====-----]    │   │
│  │ ● Furniture     Product B    3/10  [===-------]    │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

**Features:**
- Shows items where `current_quantity <= low_threshold`
- Two alert levels:
  - **Critical (Red):** `current_quantity <= low_threshold * 0.5`
  - **Warning (Amber):** `current_quantity > low_threshold * 0.5` but `<= low_threshold`
- Click on item to view details
- Progress bar showing stock level

---

### 3. Statistics Cards (KPI)

| Card | Icon | Description |
|------|------|-------------|
| **Total Products** | Package | Count of all products |
| **Total Value** | DollarSign | Total inventory value (cost × quantity) |
| **Low Stock** | AlertTriangle | Items below threshold |
| **Out of Stock** | XCircle | Items with zero stock |

**Card Design:**
- Rounded corners (border-radius: 24px)
- Gradient backgrounds
- Hover effect: scale 1.02, translateY -5px
- Trend indicator (e.g., "+8%")

---

### 4. Tab Navigation

Two tabs for switching views:

| Tab | Icon | Description |
|-----|------|-------------|
| **Product Grid** | BarChart3 | Grid view of all products |
| **Stock Levels** | Building2 | Stock levels by branch |

---

### 5. Product Grid View

**Purpose:** Display all products in card format

**Product Card Elements:**
```
┌─────────────────────────────────────┐
│  🖼️                                │
│                                     │
│  [Electronics]                     │
│  Product Name                       │
│  #123                              │
│                                     │
│  Cost    │ Retail  │ Wholesale     │
│  $25.00  │ $49.99  │ $39.99        │
│           │                  │       │
│  [+Add] [View]                    │
└─────────────────────────────────────┘
```

**Features:**
- Product image placeholder
- Category badge (colored by category)
- Product name and ID
- Three price columns: Cost, Retail, Wholesale
- Two action buttons: Add to Request (+), View Details (Eye icon)
- Category-specific colors:
  - Electronics: Blue
  - Furniture: Emerald
  - Lighting: Violet
  - Accessories: Cyan
  - Default: Gray

---

### 6. Stock Levels View

**Purpose:** Show stock by product and branch

**Stock Card Elements:**
```
┌─────────────────────────────────────┐
│  [📦] Product Name                  │
│     Electronics • Main Branch        │
│                                      │
│  Stock Level                        │
│  15/30  [===========---------]      │
│                                      │
│  Cost: $25.00  Value: $375.00       │
│                                      │
│  ⚠️ Low Stock Warning               │
└─────────────────────────────────────┘
```

**Features:**
- Product icon with category color
- Branch name display
- Progress bar (stock_quantity / low_threshold)
- Visual indicator for low stock (blinking red dot)
- Stock value calculation (cost × quantity)

---

## Database Tables

### 1. product_stock Table

**Migration:** [`20260226000000_create_product_stock_table.js`](backend/src/db/migrations/20260226000000_create_product_stock_table.js)

**Purpose:** Stores current stock levels for products at each branch

**Columns:**

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `stock_id` | INT | PRIMARY KEY, AUTO_INCREMENT | Unique identifier |
| `product_id` | INT | UNSIGNED, NOT NULL | Foreign key to products |
| `branch_id` | INT | UNSIGNED, NOT NULL | Foreign key to branches |
| `stock_quantity` | INT | NOT NULL, DEFAULT 0 | Current quantity |
| `low_threshold` | INT | NOT NULL, DEFAULT 10 | Minimum stock level |
| `retail_max_quantity` | INT | NOT NULL, DEFAULT 0 | Max quantity for retail |
| `created_at` | TIMESTAMP | DEFAULT NOW() | Creation timestamp |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | Update timestamp |

**Indexes:**
- Product-Branch unique constraint

---

### 2. products Table

**Migration:** [`20251129150444_create_products_table.js`](backend/src/db/migrations/20251129150444_create_products_table.js)

**Purpose:** Stores product information

**Columns:**

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `product_id` | INT | PRIMARY KEY, AUTO_INCREMENT | Unique identifier |
| `name` | VARCHAR(255) | NOT NULL | Product name |
| `sku` | VARCHAR(100) | UNIQUE | Stock keeping unit |
| `barcode` | VARCHAR(100) | NULLABLE | Barcode |
| `category_id` | INT | UNSIGNED, NULLABLE | Foreign key to categories |
| `supplier_id` | INT | UNSIGNED, NULLABLE | Foreign key to suppliers |
| `cost_price` | DECIMAL(10,2) | NULLABLE | Purchase cost |
| `retail_price` | DECIMAL(10,2) | NULLABLE | Retail selling price |
| `wholesale_price` | DECIMAL(10,2) | NULLABLE | Wholesale price |
| `wholesale_quantity` | INT | NULLABLE | Min qty for wholesale |
| `image` | LONGTEXT | NULLABLE | Product image URL |
| `description` | TEXT | NULLABLE | Product description |
| `is_active` | BOOLEAN | DEFAULT TRUE | Active status |
| `created_at` | TIMESTAMP | DEFAULT NOW() | Creation timestamp |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | Update timestamp |

---

### 3. product_variants Table

**Migration:** [`20260303000002_create_product_variants_table.js`](backend/src/db/migrations/20260303000002_create_product_variants_table.js)

**Purpose:** Stores product variants (sizes, colors, etc.)

**Columns:**

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `variant_id` | INT | PRIMARY KEY, AUTO_INCREMENT | Unique identifier |
| `product_id` | INT | UNSIGNED, NOT NULL | Foreign key to products |
| `sku` | VARCHAR(100) | NULLABLE | Variant SKU |
| `name` | VARCHAR(255) | NULLABLE | Variant name |
| `price_adjustment` | DECIMAL(10,2) | DEFAULT 0 | Price change from base |
| `is_active` | BOOLEAN | DEFAULT TRUE | Active status |
| `created_at` | TIMESTAMP | DEFAULT NOW() | Creation timestamp |

---

### 4. variant_stock Table

**Migration:** [`20260304000001_create_variant_stock_table.js`](backend/src/db/migrations/20260304000001_create_variant_stock_table.js)

**Purpose:** Stores stock levels for product variants

**Columns:**

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `variant_stock_id` | INT | PRIMARY KEY, AUTO_INCREMENT | Unique identifier |
| `variant_id` | INT | UNSIGNED, NOT NULL | Foreign key to product_variants |
| `branch_id` | INT | UNSIGNED, NOT NULL | Foreign key to branches |
| `stock_quantity` | INT | NOT NULL, DEFAULT 0 | Current quantity |
| `low_threshold` | INT | NOT NULL, DEFAULT 5 | Minimum threshold |
| `created_at` | TIMESTAMP | DEFAULT NOW() | Creation timestamp |
| `updated_at` | TIMESTAMP | DEFAULT NOW() | Update timestamp |

---

### 5. inventory_movements Table

**Migration:** [`20260304000000_create_inventory_movements_table.js`](backend/src/db/migrations/20260304000000_create_inventory_movements_table.js)

**Purpose:** Ledger of all inventory changes

**Columns:**

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `movement_id` | INT | PRIMARY KEY, AUTO_INCREMENT | Unique identifier |
| `product_id` | INT | UNSIGNED, NULLABLE | Foreign key to products |
| `variant_id` | INT | UNSIGNED, NULLABLE | Foreign key to variants |
| `branch_id` | INT | UNSIGNED, NOT NULL | Foreign key to branches |
| `movement_type` | VARCHAR(50) | NOT NULL | Type: purchase, sale, adjustment, return, transfer |
| `quantity` | INT | NOT NULL | Quantity change (+/-) |
| `reference_type` | VARCHAR(50) | NULLABLE | Related entity type |
| `reference_id` | INT | UNSIGNED, NULLABLE | Related entity ID |
| `notes` | TEXT | NULLABLE | Additional notes |
| `created_at` | TIMESTAMP | DEFAULT NOW() | Creation timestamp |

**Indexes:**
- `idx_movements_product` - product_id
- `idx_movements_variant` - variant_id
- `idx_movements_reference` - reference_type, reference_id
- `idx_movements_created` - created_at

---

### 6. categories Table

**Migration:** [`20260226000002_create_categories_table.js`](backend/src/db/migrations/20260226000002_create_categories_table.js)

**Purpose:** Product categorization

**Columns:**

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `category_id` | INT | PRIMARY KEY, AUTO_INCREMENT | Unique identifier |
| `name` | VARCHAR(255) | NOT NULL | Category name |
| `parent_id` | INT | UNSIGNED, NULLABLE | Parent category (hierarchical) |
| `created_at` | TIMESTAMP | DEFAULT NOW() | Creation timestamp |

---

## How It Works

### 1. View Inventory Flow

```
User opens Inventory Page
         │
         ▼
┌─────────────────────┐
│  Load Products     │ ← Fetch from /api/products
│  Load Stock Items  │ ← Fetch from product_stock table
│  Load Categories   │ ← Fetch from categories table
└─────────────────────┘
         │
         ▼
┌─────────────────────┐
│  Calculate Stats   │ ← Total products, value, low stock
│  Display Grid/Stock│ ← Based on selected tab
└─────────────────────┘
```

### 2. Create Purchase Request Flow

```
User clicks "Create Purchase Request"
         │
         ▼
┌─────────────────────┐
│  SmartPurchase     │ ← Opens modal
│  RequestForm       │
└─────────────────────┘
         │
         ▼
┌─────────────────────┐
│  User searches     │ ← Filter products
│  products          │
└─────────────────────┘
         │
         ▼
┌─────────────────────┐
│  User clicks       │ ← Add to cart
│  + on product      │
└─────────────────────┘
         │
         ▼
┌─────────────────────┐
│  User sets         │ ← Quantity, variant (if needed)
│  quantities        │
└─────────────────────┘
         │
         ▼
┌─────────────────────┐
│  User clicks        │ ← Submit to API
│  Submit            │ ← POST /api/purchase-requests
└─────────────────────┘
```

### 3. Low Stock Alert Flow

```
System loads stock items
         │
         ▼
┌─────────────────────┐
│  For each item:   │
│  if qty <= threshold│
│  → Add to banner  │
└─────────────────────┘
         │
         ▼
┌─────────────────────┐
│  Display banner    │ ← Red for critical, amber for warning
│  with items        │
└─────────────────────┘
```

---

## Forms & Modals

### 1. SmartPurchaseRequestForm

**Location:** [`modern-inventory.tsx:1094`](frontend/components/modern-inventory.tsx:1094)

**Purpose:** Create purchase requests by selecting products

**Modal Layout:**
```
┌─────────────────────────────────────────────────────────────────────┐
│  [🛒] Purchase Request                              [X]            │
│       Select products to restock                                   │
│                                                                      │
│  Items: 3  |  Total Units: 150                                     │
├───────────────────────────────────────┬───────────────────────────┤
│  Products                              │  Selected Items           │
│  ┌─────────────────────────────────┐  │  ┌─────────────────────┐  │
│  │ [🔍 Search products...]          │  │  │ Product A    [X]    │  │
│  └─────────────────────────────────┘  │  │ Qty: [  10  ]       │  │
│                                       │  │ Variant: [Select]    │  │
│  ┌─────────────────────────────────┐  │  ├─────────────────────┤  │
│  │ Product A      [+]              │  │  │ Product B    [X]    │  │
│  │ $25.00                         │  │  │ Qty: [  20  ]       │  │
│  └─────────────────────────────────┘  │  │ Variant: [Select]    │  │
│  ┌─────────────────────────────────┐  │  └─────────────────────┘  │
│  │ Product B      [+]              │  │                            │
│  │ $35.00                         │  │                            │
│  └─────────────────────────────────┘  │                            │
├───────────────────────────────────────┴───────────────────────────┤
│                                              [Cancel] [Submit (3)] │
└─────────────────────────────────────────────────────────────────────┘
```

**Features:**
- Two-column layout (products | selected items)
- Real-time search filtering
- Add/remove products
- Set quantities per product
- Select variants (if product has variants)
- Shows total items and units
- Validation: requires variant selection if product has variants

---

### 2. StockDetailModal

**Location:** [`modern-inventory.tsx:696`](frontend/components/modern-inventory.tsx:696)

**Purpose:** View detailed stock information for a product

**Modal Layout:**
```
┌─────────────────────────────────────────────────────────────────────┐
│  Product Details                                        [X]         │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  📦 Product Name                                                   │
│     Category: Electronics                                           │
│     SKU: PROD-001                                                  │
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  Stock Level                                               │   │
│  │  15 / 30                                                   │   │
│  │  [==================-----------]  50%                     │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                      │
│  Branch: Main Warehouse                                             │
│  Low Threshold: 10                                                  │
│                                                                      │
│  Pricing:                                                          │
│  ├── Cost Price:    $25.00                                        │
│  ├── Retail Price:  $49.99                                        │
│  └── Wholesale:    $39.99 (min 12 units)                          │
│                                                                      │
│  Stock Value: $375.00                                              │
│                                                                      │
├─────────────────────────────────────────────────────────────────────┤
│                                             [Close] [Request Stock] │
└─────────────────────────────────────────────────────────────────────┘
```

**Features:**
- Shows current stock vs threshold with progress bar
- Displays all pricing tiers
- Calculates stock value
- "Request Stock" button to create purchase request

---

### 3. NewCategoryModal

**Location:** [`modern-inventory.tsx:93`](frontend/components/modern-inventory.tsx:93)

**Purpose:** Add new product category

**Modal Layout:**
```
┌─────────────────────────────────────┐
│  Add New Category          [X]      │
├─────────────────────────────────────┤
│                                      │
│  Category Name                       │
│  ┌─────────────────────────────────┐│
│  │ Enter category name             ││
│  └─────────────────────────────────┘│
│                                      │
│  [Cancel] [Add Category]            │
└─────────────────────────────────────┘
```

---

### 4. NewProductModal

**Location:** [`modern-inventory.tsx:181`](frontend/components/modern-inventory.tsx:181)

**Purpose:** Request addition of new product

**Modal Layout:**
```
┌─────────────────────────────────────────────────────────────────────┐
│  Add New Product                                        [X]         │
│  Request a new product to be added based on customer demand         │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  Product Name *                                                    │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │ Enter product name                                          │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                      │
│  Category *    │  Supplier *                                        │
│  [Select ▼]    │  [Select ▼]                                       │
│                                                                      │
│  Cost Price    │  Retail Price                                      │
│  [0.00]       │  [0.00]                                            │
│                                                                      │
│  Wholesale Price                                                     │
│  [0.00]                                                             │
│                                                                      │
│  Description / Reason for Request                                    │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │ Explain why this product should be added...                 │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                      │
│  [Cancel] [Add Product]                                             │
└─────────────────────────────────────────────────────────────────────┘
```

**Fields:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| Product Name | Text | Yes | Name of new product |
| Category | Select | Yes | Product category |
| Supplier | Select | Yes | Preferred supplier |
| Cost Price | Number | No | Purchase cost |
| Retail Price | Number | No | Selling price |
| Wholesale Price | Number | No | Wholesale price |
| Description | Textarea | No | Reason for request |

---

## Data Structures

### InventoryProduct Interface

```typescript
interface InventoryProduct {
  product_id: number
  name: string
  supplier_id: number
  supplier_name?: string
  category_id: number
  category_name?: string
  cost_price: number
  retail_price: number
  wholesale_price: number
  image_url?: string
  variants?: InventoryVariant[]
}
```

### StockItem Interface

```typescript
interface StockItem {
  stock_id: number
  product_id: number
  branch_id: number
  branch_name?: string
  stock_quantity: number
  low_threshold: number
  category_id: number
  category_name?: string
  name: string
  description?: string
  image_url?: string
}
```

### PurchaseRequestItem Interface

```typescript
interface PurchaseRequestItem {
  product_id: number
  variant_id?: number
  variant_name?: string
  variant_options?: InventoryVariant[]
  product_name: string
  category_name?: string
  current_quantity: number
  low_threshold: number
  requested_quantity: number
  supplier_id?: number
  supplier_name?: string
  description?: string
  image_url?: string
}
```

### NewProductForm Interface

```typescript
interface NewProductForm {
  name: string
  category_id: number | null
  category_name?: string
  supplier_id: number | null
  cost_price: number
  retail_price: number
  wholesale_price: number
  description: string
}
```

---

## Related Files

### Frontend Files
- [`Inventory.tsx`](frontend/src/pages/dashboard/Inventory.tsx) - Main inventory page
- [`modern-inventory.tsx`](frontend/components/modern-inventory.tsx) - Reusable components
- [`dashboard-nav.tsx`](frontend/components/dashboard-nav.tsx) - Navigation

### Backend Files
- [`inventoryController.js`](backend/src/controllers/inventoryController.js) - Inventory operations
- [`productController.js`](backend/src/controllers/productController.js) - Product operations

### Database Migrations
- [`20260226000000_create_product_stock_table.js`](backend/src/db/migrations/20260226000000_create_product_stock_table.js)
- [`20251129150444_create_products_table.js`](backend/src/db/migrations/20251129150444_create_products_table.js)
- [`20260303000002_create_product_variants_table.js`](backend/src/db/migrations/20260303000002_create_product_variants_table.js)
- [`20260304000001_create_variant_stock_table.js`](backend/src/db/migrations/20260304000001_create_variant_stock_table.js)
- [`20260304000000_create_inventory_movements_table.js`](backend/src/db/migrations/20260304000000_create_inventory_movements_table.js)
- [`20260226000002_create_categories_table.js`](backend/src/db/migrations/20260226000002_create_categories_table.js)

---

## Summary

The Stock Overview (Inventory) page is a comprehensive inventory management system with:

| Feature | Description |
|---------|-------------|
| **Product Grid** | View all products with pricing |
| **Stock Levels** | Track stock by branch |
| **Low Stock Alerts** | Automatic warnings |
| **Purchase Requests** | Quick restock creation |
| **Product Details** | Modal with full info |
| **New Products** | Request new products |
| **Categories** | Add new categories |

The page integrates with multiple database tables to provide complete inventory visibility and management capabilities.