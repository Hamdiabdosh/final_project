/**
 * Add Payment Enhancement Fields
 * Adds fields for proforma details, tax setup, payment method, and advance percentage
 */

exports.up = async function(knex) {
  // Get existing columns
  const columns = await knex.raw("SHOW COLUMNS FROM purchase_requests");
  const existingCols = columns[0].map(c => c.Field);
  
  // Helper to add column if not exists
  const addColumn = async (colName, definition) => {
    if (!existingCols.includes(colName)) {
      await knex.raw(`ALTER TABLE purchase_requests ${definition}`);
    }
  };
  
  // Proforma/Document fields
  await addColumn('proforma_number', "ADD COLUMN proforma_number VARCHAR(100) NULL");
  await addColumn('proforma_date', "ADD COLUMN proforma_date DATE NULL");
  await addColumn('supplier_tin', "ADD COLUMN supplier_tin VARCHAR(50) NULL");
  
  // Tax setup
  await addColumn('payment_tax_type', "ADD COLUMN payment_tax_type VARCHAR(20) NULL");
  await addColumn('withholding_percent', "ADD COLUMN withholding_percent DECIMAL(5,2) NULL");
  
  // Payment method & details
  await addColumn('payment_method', "ADD COLUMN payment_method VARCHAR(50) NULL");
  await addColumn('payment_reference', "ADD COLUMN payment_reference VARCHAR(100) NULL");
  await addColumn('payment_date', "ADD COLUMN payment_date DATE NULL");
  
  // Advance payment tracking
  await addColumn('advance_percentage', "ADD COLUMN advance_percentage DECIMAL(5,2) NULL");
  await addColumn('advance_amount', "ADD COLUMN advance_amount DECIMAL(15,2) NULL");
  await addColumn('advance_payment_reference', "ADD COLUMN advance_payment_reference VARCHAR(100) NULL");
  await addColumn('advance_payment_date', "ADD COLUMN advance_payment_date DATE NULL");
  
  // Final payment tracking
  await addColumn('final_payment_amount', "ADD COLUMN final_payment_amount DECIMAL(15,2) NULL");
  await addColumn('withholding_amount', "ADD COLUMN withholding_amount DECIMAL(15,2) NULL");
  await addColumn('final_payment_calculation', "ADD COLUMN final_payment_calculation TEXT NULL");
  
  // Proforma/attachment
  await addColumn('proforma_attachment_url', "ADD COLUMN proforma_attachment_url VARCHAR(500) NULL");
  await addColumn('bank_slip_attachment_url', "ADD COLUMN bank_slip_attachment_url VARCHAR(500) NULL");

  // Create payment_evidence table if not exists
  const hasPaymentEvidence = await knex.schema.hasTable('payment_evidence');
  if (!hasPaymentEvidence) {
    await knex.schema.createTable('payment_evidence', (table) => {
      table.increments('payment_evidence_id').primary();
      table.integer('purchase_request_id').unsigned().notNullable();
      table.string('payment_type', 50).notNullable();
      table.string('evidence_url', 500).nullable();
      table.text('description').nullable();
      table.string('file_name', 255).nullable();
      table.integer('uploaded_by').unsigned().nullable();
      table.timestamp('created_at').defaultTo(knex.fn.now());
    });
  }

  console.log('✅ Payment enhancement fields added successfully');
};

exports.down = async function(knex) {
  console.log('⚠️ Downgrade not implemented - payment data will be preserved');
};