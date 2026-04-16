const knex = require('./src/config/database');

async function fixEnum() {
  try {
    const result = await knex.schema.raw('DESCRIBE stock_receipts');
    const statusCol = result[0].find(c => c.Field === 'status');
    console.log('Current status column type:', statusCol.Type);
    
    await knex.schema.raw(`ALTER TABLE stock_receipts MODIFY COLUMN status ENUM('pending_inspection', 'inspected', 'accepted', 'partially_accepted', 'rejected') DEFAULT 'pending_inspection'`);
    console.log('✅ ENUM fixed successfully');
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    process.exit();
  }
}

fixEnum();