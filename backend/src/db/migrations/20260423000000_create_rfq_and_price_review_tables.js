exports.up = async function(knex) {
  // RFQ table - without foreign keys to avoid compatibility issues
  const hasRFQ = await knex.schema.hasTable('request_for_quotes');
  if (!hasRFQ) {
    await knex.schema.createTable('request_for_quotes', (table) => {
      table.increments('id').primary();
      table.integer('purchase_request_id').unsigned().notNullable();
      table.string('rfq_number', 50).nullable().unique();
      table.text('product_list').nullable();
      table.string('delivery_location', 255).nullable();
      table.date('required_date').nullable();
      table.string('payment_terms', 255).nullable();
      table.text('additional_notes').nullable();
      table.string('status', 50).defaultTo('draft');
      table.string('sent_via', 50).nullable();
      table.integer('created_by').unsigned().nullable();
      table.timestamp('sent_at').nullable();
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.timestamp('updated_at').defaultTo(knex.fn.now());
    });
    console.log('✅ Created request_for_quotes table');
  } else {
    console.log('✅ RFQ table already exists');
  }

  // Check and add columns to supplier_offers
  const offerCols = await knex.raw("SHOW COLUMNS FROM supplier_offers");
  const offerColNames = offerCols[0].map(c => c.Field);
  
  if (!offerColNames.includes('tiered_pricing')) {
    await knex.raw("ALTER TABLE supplier_offers ADD COLUMN tiered_pricing JSON NULL");
  }
  if (!offerColNames.includes('fixed_total_price')) {
    await knex.raw("ALTER TABLE supplier_offers ADD COLUMN fixed_total_price DECIMAL(12,2) NULL");
  }
  if (!offerColNames.includes('discount_rules')) {
    await knex.raw("ALTER TABLE supplier_offers ADD COLUMN discount_rules TEXT NULL");
  }
  if (!offerColNames.includes('delivery_conditions')) {
    await knex.raw("ALTER TABLE supplier_offers ADD COLUMN delivery_conditions TEXT NULL");
  }

  // Price Review table
  const hasPR = await knex.schema.hasTable('price_review_requests');
  if (!hasPR) {
    await knex.schema.createTable('price_review_requests', (table) => {
      table.increments('id').primary();
      table.integer('purchase_request_id').unsigned().notNullable();
      table.integer('requested_by').unsigned().notNullable();
      table.integer('reviewed_by').unsigned().nullable();
      table.integer('approved_by').unsigned().nullable();
      table.decimal('proposed_price', 12, 2).nullable();
      table.integer('proposed_quantity').nullable();
      table.decimal('approved_price', 12, 2).nullable();
      table.integer('approved_quantity').nullable();
      table.string('status', 50).defaultTo('pending');
      table.text('procurement_notes').nullable();
      table.text('accountant_notes').nullable();
      table.text('manager_notes').nullable();
      table.boolean('is_price_locked').defaultTo(false);
      table.timestamp('accountant_reviewed_at').nullable();
      table.timestamp('manager_approved_at').nullable();
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.timestamp('updated_at').defaultTo(knex.fn.now());
    });
    console.log('✅ Created price_review_requests table');
  } else {
    console.log('✅ Price review table already exists');
  }

  // Add is_price_locked columns to purchase_requests
  const prCols = await knex.raw("SHOW COLUMNS FROM purchase_requests");
  const prColNames = prCols[0].map(c => c.Field);
  
  if (!prColNames.includes('is_price_locked')) {
    await knex.raw("ALTER TABLE purchase_requests ADD COLUMN is_price_locked TINYINT(1) DEFAULT 0");
  }
  if (!prColNames.includes('locked_price')) {
    await knex.raw("ALTER TABLE purchase_requests ADD COLUMN locked_price DECIMAL(12,2) NULL");
  }
  if (!prColNames.includes('locked_quantity')) {
    await knex.raw("ALTER TABLE purchase_requests ADD COLUMN locked_quantity INT NULL");
  }
  if (!prColNames.includes('price_locked_by')) {
    await knex.raw("ALTER TABLE purchase_requests ADD COLUMN price_locked_by INT UNSIGNED NULL");
  }
  if (!prColNames.includes('price_locked_at')) {
    await knex.raw("ALTER TABLE purchase_requests ADD COLUMN price_locked_at TIMESTAMP NULL");
  }
};

exports.down = async function(knex) {
  // Only drop tables, don't alter purchase_requests
  await knex.schema.dropTableIfExists('price_review_requests');
  await knex.schema.dropTableIfExists('request_for_quotes');
};