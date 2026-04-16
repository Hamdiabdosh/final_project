/**
 * Migration: Fix stock_receipts status ENUM
 * Purpose: Add missing status values to the status column
 */

exports.up = async (knex) => {
  const columnInfo = await knex.schema.raw('DESCRIBE stock_receipts');
  const statusColumn = columnInfo.find(col => col.Field === 'status');
  
  if (statusColumn && statusColumn.Type.startsWith('enum')) {
    const currentEnum = statusColumn.Type.replace('enum(', '').replace(')', '').replace(/'/g, '').split(',');
    console.log('Current ENUM values:', currentEnum);
    
    const requiredValues = ['pending_inspection', 'inspected', 'accepted', 'partially_accepted', 'rejected'];
    const missingValues = requiredValues.filter(v => !currentEnum.includes(v));
    
    if (missingValues.length > 0) {
      console.log('Missing ENUM values:', missingValues);
      const newEnumValues = [...currentEnum, ...missingValues];
      const enumString = newEnumValues.map(v => `'${v}'`).join(', ');
      
      await knex.schema.raw(`ALTER TABLE stock_receipts MODIFY COLUMN status ENUM(${enumString}) DEFAULT 'pending_inspection'`);
      console.log('✅ Updated stock_receipts status ENUM');
    } else {
      console.log('ℹ️  No ENUM values need to be added');
    }
  }
};

exports.down = async (knex) => {
  // No rollback needed - this is a fix migration
};