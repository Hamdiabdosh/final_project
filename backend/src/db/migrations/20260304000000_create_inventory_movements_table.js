/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.hasTable('inventory_movements').then(function(exists) {
    if (exists) return null;

    return knex.schema.createTable('inventory_movements', (table) => {
      table.increments('movement_id').primary();
      table.integer('product_id').unsigned().nullable();
      table.integer('variant_id').unsigned().nullable();
      table.integer('branch_id').unsigned().notNullable();
      table.enum('movement_type', [
        'purchase',
        'sale',
        'adjustment_in',
        'adjustment_out',
        'transfer_in',
        'transfer_out',
        'return',
        'damage',
        'expired'
      ]).notNullable();
      table.integer('quantity').notNullable();
      table.string('reference_type', 50).nullable();
      table.integer('reference_id').unsigned().nullable();
      table.text('notes').nullable();
      table.integer('created_by').unsigned().nullable();
      table.timestamp('created_at').defaultTo(knex.fn.now());

      table.foreign('product_id').references('product_id').inTable('products').onDelete('SET NULL');
      table.foreign('variant_id').references('variant_id').inTable('product_variants').onDelete('SET NULL');
      table.foreign('branch_id').references('branch_id').inTable('branches').onDelete('CASCADE');
      table.foreign('created_by').references('user_id').inTable('users').onDelete('SET NULL');

      table.index('product_id');
      table.index('variant_id');
      table.index('branch_id');
      table.index('movement_type');
      table.index('created_at');
    });
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema.dropTableIfExists('inventory_movements');
};
