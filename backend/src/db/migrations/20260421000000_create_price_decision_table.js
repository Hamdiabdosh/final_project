exports.up = async function(knex) {
  const exists = await knex.schema.hasTable('purchase_request_price_decisions');
  if (!exists) {
    await knex.schema.createTable('purchase_request_price_decisions', (table) => {
      table.increments('id').primary();
      table.integer('purchase_request_id').unsigned().notNullable();
      table.decimal('old_cost', 12, 2).nullable();
      table.decimal('new_cost', 12, 2).nullable();
      table.decimal('old_retail', 12, 2).nullable();
      table.decimal('suggested_retail', 12, 2).nullable();
      table.decimal('final_retail', 12, 2).nullable();
      table.integer('margin_percent').nullable();
      table.string('decision_status', 50).defaultTo('pending');
      table.integer('decided_by').unsigned().nullable();
      table.string('decision_notes', 500).nullable();
      table.timestamp('decided_at').nullable();
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.timestamp('updated_at').defaultTo(knex.fn.now());
    });
    console.log('✅ Created purchase_request_price_decisions table');
  } else {
    console.log('✅ Table already exists, skipping creation');
  }
};

exports.down = async function(knex) {
  await knex.schema.dropTableIfExists('purchase_request_price_decisions');
};