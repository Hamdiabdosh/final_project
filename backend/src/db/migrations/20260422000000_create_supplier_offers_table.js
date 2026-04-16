exports.up = async function(knex) {
  const exists = await knex.schema.hasTable('supplier_offers');
  if (!exists) {
    await knex.schema.createTable('supplier_offers', (table) => {
      table.increments('id').primary();
      table.integer('purchase_request_id').unsigned().notNullable();
      table.integer('supplier_id').unsigned().notNullable();
      table.decimal('offered_price', 12, 2).notNullable();
      table.integer('delivery_days').notNullable();
      table.string('payment_terms', 255).nullable();
      table.text('notes').nullable();
      table.string('status', 50).defaultTo('pending');
      table.integer('accepted_by').unsigned().nullable();
      table.timestamp('accepted_at').nullable();
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.timestamp('updated_at').defaultTo(knex.fn.now());
    });
    console.log('✅ Created supplier_offers table');
  } else {
    console.log('✅ Table already exists, skipping creation');
  }
};

exports.down = async function(knex) {
  await knex.schema.dropTableIfExists('supplier_offers');
};