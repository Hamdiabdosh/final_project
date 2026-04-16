const mysql = require('mysql2/promise');

async function addIndexes() {
  const connection = await mysql.createConnection({
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: '1234',
    database: 'sami_general_trading',
    multipleStatements: true
  });

  const indexes = [
    // Products table indexes
    { table: 'products', name: 'idx_products_category', cols: 'category_id' },
    { table: 'products', name: 'idx_products_supplier', cols: 'supplier_id' },
    { table: 'products', name: 'idx_products_barcode', cols: 'barcode' },
    { table: 'products', name: 'idx_products_status', cols: 'is_active' },
    
    // Product variants indexes
    { table: 'product_variants', name: 'idx_variants_product', cols: 'product_id' },
    { table: 'product_variants', name: 'idx_variants_sku', cols: 'sku', unique: true },
    
    // Stock indexes
    { table: 'product_stock', name: 'idx_stock_product', cols: 'product_id' },
    { table: 'product_stock', name: 'idx_stock_branch', cols: 'branch_id' },
    
    // Sales indexes
    { table: 'sales', name: 'idx_sales_branch', cols: 'branch_id' },
    { table: 'sales', name: 'idx_sales_date', cols: 'sale_date' },
    { table: 'sales', name: 'idx_sales_customer', cols: 'customer_id' },
    
    // Sales items indexes
    { table: 'sales_items', name: 'idx_sales_items_sale', cols: 'sale_id' },
    { table: 'sales_items', name: 'idx_sales_items_product', cols: 'product_id' },

    // Purchase request items
    { table: 'purchase_request_items', name: 'idx_purchase_request_items_variant_id', cols: 'variant_id' },
    
    // Stock receipt items
    { table: 'stock_receipt_items', name: 'idx_stock_receipt_items_variant_id', cols: 'variant_id' },
    
    // Inventory movements indexes
    { table: 'inventory_movements', name: 'idx_movements_product', cols: 'product_id' },
    { table: 'inventory_movements', name: 'idx_movements_variant', cols: 'variant_id' },
    { table: 'inventory_movements', name: 'idx_movements_branch', cols: 'branch_id' },
    { table: 'inventory_movements', name: 'idx_movements_date', cols: 'created_at' },
    { table: 'inventory_movements', name: 'idx_movements_type', cols: 'movement_type' },
    { table: 'inventory_movements', name: 'idx_movements_reference', cols: 'reference_type, reference_id' },
    { table: 'inventory_movements', name: 'idx_movements_created', cols: 'created_at' },
    
    // Purchase requests
    { table: 'purchase_requests', name: 'idx_purchase_status', cols: 'status' },
    { table: 'purchase_requests', name: 'idx_purchase_date', cols: 'request_date' },
    
    // Stock receipts
    { table: 'stock_receipts', name: 'idx_receipt_date', cols: 'receipt_date' },
    { table: 'stock_receipts', name: 'idx_receipt_supplier', cols: 'supplier_id' },
    
    // Users & Branches
    { table: 'users', name: 'idx_users_branch', cols: 'branch_id' },
    { table: 'users', name: 'idx_users_role', cols: 'role' },
    
    // Expenses
    { table: 'expenses', name: 'idx_expenses_branch', cols: 'branch_id' },
    { table: 'expenses', name: 'idx_expenses_date', cols: 'expense_date' },
    { table: 'expenses', name: 'idx_expenses_category', cols: 'category' },
  ];

  console.log('🚀 Adding database indexes for performance...\n');
  
  let successCount = 0;
  let skipCount = 0;
  let errorCount = 0;

  for (const idx of indexes) {
    try {
      // Check if index already exists
      const [existing] = await connection.execute(
        `SHOW INDEX FROM ${idx.table} WHERE Key_name = ?`,
        [idx.name]
      );

      if (existing.length > 0) {
        console.log(`⏭️  ${idx.name} (already exists)`);
        skipCount++;
        continue;
      }

      // Create index
      const sql = idx.unique
        ? `CREATE UNIQUE INDEX ${idx.name} ON ${idx.table} (${idx.cols})`
        : `CREATE INDEX ${idx.name} ON ${idx.table} (${idx.cols})`;
      
      await connection.execute(sql);
      console.log(`✅ ${idx.name} on ${idx.table}(${idx.cols})`);
      successCount++;
    } catch (error) {
      if (error.code === 'ER_DUP_KEYNAME') {
        console.log(`⏭️  ${idx.name} (already exists)`);
        skipCount++;
      } else {
        console.log(`❌ ${idx.name}: ${error.message}`);
        errorCount++;
      }
    }
  }

  console.log('\n' + '='.repeat(50));
  console.log(`📊 Index Creation Summary:`);
  console.log(`   ✅ Created: ${successCount}`);
  console.log(`   ⏭️  Skipped: ${skipCount}`);
  console.log(`   ❌ Errors: ${errorCount}`);
  console.log('='.repeat(50));

  await connection.end();
}

addIndexes().catch(console.error);
