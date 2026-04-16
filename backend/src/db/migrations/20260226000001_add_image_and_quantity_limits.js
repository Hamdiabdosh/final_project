/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function(knex) {
  const hasProducts = await knex.schema.hasTable('products');
  const hasProductStock = await knex.schema.hasTable('product_stock');

  if (hasProducts) {
    const hasImage = await knex.schema.hasColumn('products', 'image');
    if (!hasImage) {
      await knex.schema.table('products', (table) => {
        table.string('image', 500).nullable().after('wholesale_price');
      });
    }
  }

  if (hasProductStock) {
    const hasRetailMaxQuantity = await knex.schema.hasColumn('product_stock', 'retail_max_quantity');
    const hasWholesaleMaxQuantity = await knex.schema.hasColumn('product_stock', 'wholesale_max_quantity');

    await knex.schema.table('product_stock', (table) => {
      if (!hasRetailMaxQuantity) {
        table.integer('retail_max_quantity').notNullable().defaultTo(0).after('low_threshold');
      }
      if (!hasWholesaleMaxQuantity) {
        table.integer('wholesale_max_quantity').notNullable().defaultTo(0).after('retail_max_quantity');
      }
    });
  }
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema
    .table('products', (table) => {
      table.dropColumn('image');
    })
    .table('product_stock', (table) => {
      table.dropColumn('retail_max_quantity');
      table.dropColumn('wholesale_max_quantity');
    });
};
