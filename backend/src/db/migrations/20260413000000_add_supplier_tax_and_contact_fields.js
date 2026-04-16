/**
 * Migration: Add Supplier Contact & Tax Fields
 * Purpose: Add communication channels and tax identification
 */

exports.up = async function(knex) {
  const hasTable = await knex.schema.hasTable('suppliers');
  if (!hasTable) return;

  // Add tax fields to suppliers
  const hasTaxType = await knex.schema.hasColumn('suppliers', 'tax_type');
  if (!hasTaxType) {
    await knex.schema.alterTable('suppliers', (table) => {
      table.enu('tax_type', ['VAT', 'TOT', 'EXEMPT', 'NONE']).defaultTo('NONE').after('email');
      table.string('tin_number', 50).nullable().after('tax_type');
      table.string('vat_number', 50).nullable().after('tin_number');
      table.decimal('tot_rate', 5, 2).defaultTo(2).after('vat_number');
    });
  }

  // Add communication fields
  const hasTelegramChatId = await knex.schema.hasColumn('suppliers', 'telegram_chat_id');
  if (!hasTelegramChatId) {
    await knex.schema.alterTable('suppliers', (table) => {
      table.string('telegram_chat_id', 50).nullable();
      table.string('preferred_channel', 20).defaultTo('email').after('telegram_chat_id');
      table.string('contact_person', 255).nullable();
      table.text('notes').nullable();
      table.timestamp('last_contact_at').nullable();
    });
  }

  // Add indexes
  await knex.raw('CREATE INDEX idx_suppliers_tax_type ON suppliers(tax_type)').catch(() => null);
};

exports.down = async function(knex) {
  // Safe migration - preserve data
};
