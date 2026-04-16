const mysql = require('mysql2/promise');

async function fixSalesTables() {
  const connection = await mysql.createConnection({
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: '1234',
    database: 'sami_general_trading',
    multipleStatements: true
  });

  console.log('🔧 Fixing Sales Tables...\n');

  try {
    // ========== 1. Fix sales table - add sale_date ==========
    console.log('📋 Checking sales table...');
    const [salesCols] = await connection.execute('DESCRIBE sales');
    const salesColNames = salesCols.map(c => c.Field);
    
    if (!salesColNames.includes('sale_date')) {
      await connection.execute('ALTER TABLE sales ADD COLUMN sale_date DATE DEFAULT NULL AFTER branch_id');
      console.log('✅ Added sale_date column to sales');
    } else {
      console.log('⏭️  sale_date already exists');
    }

    // Add user_id if missing
    if (!salesColNames.includes('user_id')) {
      await connection.execute('ALTER TABLE sales ADD COLUMN user_id INT DEFAULT NULL AFTER branch_id');
      console.log('✅ Added user_id column to sales');
    } else {
      console.log('⏭️  user_id already exists');
    }

    // Show updated sales structure
    const [updatedSales] = await connection.execute('DESCRIBE sales');
    console.log('\n📊 Updated sales table:');
    updatedSales.forEach(c => console.log(`  - ${c.Field} (${c.Type})`));

    // ========== 2. Fix sale_items table ==========
    console.log('\n📋 Checking sale_items table...');
    const [itemsCols] = await connection.execute('DESCRIBE sale_items');
    const itemsColNames = itemsCols.map(c => c.Field);

    // Add variant_id
    if (!itemsColNames.includes('variant_id')) {
      await connection.execute('ALTER TABLE sale_items ADD COLUMN variant_id INT DEFAULT NULL AFTER sale_id');
      console.log('✅ Added variant_id column to sale_items');
    } else {
      console.log('⏭️  variant_id already exists');
    }

    // Add unit_price (rename from unit_price if exists, or add new)
    if (!itemsColNames.includes('unit_price')) {
      // Check if there's old unit_price
      if (itemsColNames.includes('price')) {
        await connection.execute('ALTER TABLE sale_items CHANGE price unit_price DECIMAL(10,2) NOT NULL');
        console.log('✅ Renamed price to unit_price');
      } else {
        await connection.execute('ALTER TABLE sale_items ADD COLUMN unit_price DECIMAL(10,2) NOT NULL AFTER quantity');
        console.log('✅ Added unit_price column');
      }
    }

    // Add subtotal
    if (!itemsColNames.includes('subtotal')) {
      await connection.execute('ALTER TABLE sale_items ADD COLUMN subtotal DECIMAL(10,2) NOT NULL AFTER unit_price');
      console.log('✅ Added subtotal column');
    } else {
      console.log('⏭️  subtotal already exists');
    }

    // Show updated sale_items structure
    const [updatedItems] = await connection.execute('DESCRIBE sale_items');
    console.log('\n📊 Updated sale_items table:');
    updatedItems.forEach(c => console.log(`  - ${c.Field} (${c.Type})`));

    // ========== 3. Add indexes for better performance ==========
    console.log('\n📋 Adding indexes...');
    
    try {
      await connection.execute('CREATE INDEX idx_sales_date ON sales(sale_date)');
      console.log('✅ Added index on sales(sale_date)');
    } catch (e) {
      if (e.code === 'ER_DUP_KEYNAME') console.log('⏭️  idx_sales_date already exists');
    }

    try {
      await connection.execute('CREATE INDEX idx_sale_items_variant ON sale_items(variant_id)');
      console.log('✅ Added index on sale_items(variant_id)');
    } catch (e) {
      if (e.code === 'ER_DUP_KEYNAME') console.log('⏭️  idx_sale_items_variant already exists');
    }

    console.log('\n✅ All fixes complete!');
    console.log('\n📝 Summary:');
    console.log('  - sales now has: sale_date, user_id');
    console.log('  - sale_items now has: variant_id, unit_price, subtotal');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await connection.end();
  }
}

fixSalesTables();
